"use client";

import React, { useState } from "react";
import {
  Printer,
  Share2,
  Check,
  FileSpreadsheet,
  Wallet,
  Coins,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { CATEGORY_META, TransactionCategory } from "@/types/models";
import {
  formatDateId,
  formatPeriodLabel,
  formatRupiah,
  getEffectiveRecordingMonth,
  getMonthName,
} from "@/lib/format";
import {
  computePeriodBalances,
  exportOperationalCsv,
  exportPettyCashCsv,
} from "@/lib/reportUtils";

export function ReportView() {
  const {
    transactions,
    citizens,
    selectedMonth,
    selectedYear,
    periodMode,
    profiles,
  } = useApp();

  const [reportTab, setReportTab] = useState<"OPERATIONAL" | "PETTY_CASH">(
    "OPERATIONAL"
  );
  const [copied, setCopied] = useState(false);

  const periodLabel =
    periodMode === "YEARLY"
      ? `Tahun ${selectedYear} (Januari – Desember)`
      : formatPeriodLabel(selectedMonth, selectedYear, periodMode);

  const periodSlug =
    periodMode === "YEARLY"
      ? `Tahun_${selectedYear}`
      : `${selectedYear}_${String(selectedMonth).padStart(2, "0")}`;

  // Operational Transactions & Balances
  const periodOpTx = transactions.filter(
    (t) =>
      !t.isPettyCash &&
      t.year === selectedYear &&
      (periodMode === "YEARLY" || t.month === selectedMonth)
  );
  const opBalances = computePeriodBalances(
    transactions,
    false,
    selectedMonth,
    selectedYear,
    periodMode
  );

  const incomeByCategory: Record<string, number> = {};
  const expenseByCategory: Record<string, number> = {};

  periodOpTx.forEach((tx) => {
    const label =
      CATEGORY_META[tx.category as TransactionCategory]?.title ?? tx.category;
    if (tx.type === "PEMASUKAN") {
      incomeByCategory[label] = (incomeByCategory[label] ?? 0) + tx.amount;
    } else {
      expenseByCategory[label] = (expenseByCategory[label] ?? 0) + tx.amount;
    }
  });

  // Petty Cash Transactions & Balances
  const periodPettyTx = transactions
    .filter(
      (t) =>
        t.isPettyCash &&
        t.year === selectedYear &&
        (periodMode === "YEARLY" || t.month === selectedMonth)
    )
    .sort((a, b) => a.dateMillis - b.dateMillis);

  const pettyBalances = computePeriodBalances(
    transactions,
    true,
    selectedMonth,
    selectedYear,
    periodMode
  );

  const pettyExpenseByCategory: Record<string, number> = {};
  periodPettyTx
    .filter((t) => t.type === "PENGELUARAN")
    .forEach((tx) => {
      const label =
        CATEGORY_META[tx.category as TransactionCategory]?.title ?? tx.category;
      pettyExpenseByCategory[label] =
        (pettyExpenseByCategory[label] ?? 0) + tx.amount;
    });

  // Dues Compliance Stats
  const activeCitizens = citizens.filter((c) => c.isActive);
  const checkMonth = getEffectiveRecordingMonth(
    selectedMonth,
    selectedYear,
    periodMode
  );
  const checkMonthName = getMonthName(checkMonth);
  const paidCitizenIds = new Set(
    transactions
      .filter(
        (t) =>
          !t.isPettyCash &&
          t.type === "PEMASUKAN" &&
          t.citizenId != null &&
          t.month === checkMonth &&
          t.year === selectedYear
      )
      .map((t) => t.citizenId)
  );
  const paidCount = activeCitizens.filter((c) =>
    paidCitizenIds.has(c.id)
  ).length;
  const unpaidCount = Math.max(0, activeCitizens.length - paidCount);
  const compliancePct =
    activeCitizens.length > 0
      ? ((paidCount / activeCitizens.length) * 100).toFixed(1)
      : "0.0";

  const ketua = profiles.find((p) => p.role === "KETUA_RT");
  const bendahara = profiles.find((p) => p.role === "BENDAHARA_RT");
  const sekretaris = profiles.find((p) => p.role === "SEKRETARIS_RT");

  const handleCopyWhatsApp = async () => {
    const lines =
      reportTab === "OPERATIONAL"
        ? [
            `*LAPORAN REKAPITULASI KAS RT 004 / RW 08*`,
            `Kel. Jati, Pulogadung, Jakarta Timur`,
            `Periode: *${periodLabel}*`,
            `----------------------------------------`,
            ...(opBalances.startingBalance !== 0
              ? [`Saldo Awal: ${formatRupiah(opBalances.startingBalance)}`]
              : []),
            `*PEMASUKAN:*`,
            ...Object.entries(incomeByCategory).map(
              ([k, v]) => `• ${k}: ${formatRupiah(v)}`
            ),
            `Total Pemasukan: *${formatRupiah(opBalances.totalIn)}*`,
            ``,
            `*PENGELUARAN:*`,
            ...Object.entries(expenseByCategory).map(
              ([k, v]) => `• ${k}: ${formatRupiah(v)}`
            ),
            `Total Pengeluaran: *${formatRupiah(opBalances.totalOut)}*`,
            ``,
            `*SALDO KAS PERIODE: ${formatRupiah(opBalances.netChange)}*`,
            ...(opBalances.startingBalance !== 0
              ? [`*SALDO AKHIR KAS RT: ${formatRupiah(opBalances.endingBalance)}*`]
              : []),
            `Partisipasi Iuran (${checkMonthName}): ${paidCount}/${activeCitizens.length} Lunas (${compliancePct}%)`,
            ``,
            `Mengetahui,`,
            `Ketua RT: ${ketua?.name ?? "Nohan Pancono"}`,
            `Bendahara RT: ${bendahara?.name ?? "Prihatini Endah Yulia Maretiasari"}`,
          ]
        : [
            `*LAPORAN BUKU KAS KECIL (BPKK) RT 004 / RW 08*`,
            `Kel. Jati, Pulogadung, Jakarta Timur`,
            `Periode: *${periodLabel}*`,
            `----------------------------------------`,
            `Saldo Awal Kas Kecil: ${formatRupiah(pettyBalances.startingBalance)}`,
            `Total Top Up (Debet): +${formatRupiah(pettyBalances.totalIn)} (${pettyBalances.inCount} transaksi)`,
            `Total Pengeluaran (Kredit): -${formatRupiah(pettyBalances.totalOut)} (${pettyBalances.outCount} bukti BPKK)`,
            `*Saldo Akhir Kas Kecil: ${formatRupiah(pettyBalances.endingBalance)}*`,
            ...(Object.keys(pettyExpenseByCategory).length > 0
              ? [
                  ``,
                  `*Rincian Pos Beban Kas Kecil:*`,
                  ...Object.entries(pettyExpenseByCategory).map(
                    ([k, v]) => `• ${k}: ${formatRupiah(v)}`
                  ),
                ]
              : []),
            ``,
            `Mengetahui,`,
            `Ketua RT: ${ketua?.name ?? "Nohan Pancono"}`,
            `Bendahara RT: ${bendahara?.name ?? "Prihatini Endah Yulia Maretiasari"}`,
          ];

    await navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleExportCsv = () => {
    if (reportTab === "OPERATIONAL") {
      exportOperationalCsv(periodOpTx, periodSlug);
    } else {
      exportPettyCashCsv(periodPettyTx, periodSlug);
    }
  };

  return (
    <div className="space-y-4">
      {/* Report Type Selector & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {reportTab === "OPERATIONAL"
              ? periodMode === "YEARLY"
                ? "Laporan Rekapitulasi Tahunan"
                : "Laporan Rekapitulasi Bulanan"
              : "Laporan Khusus Buku Kas Kecil (BPKK)"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Periode {periodLabel}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#266E54] hover:bg-[#1e5843] text-white text-xs font-semibold cursor-pointer"
          >
            {copied ? (
              <Check className="w-4 h-4" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
            {copied ? "Tersalin!" : "Salin Teks WA"}
          </button>

          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 text-xs font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel / CSV
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {/* Mode Tabs: Kas Operasional vs Kas Kecil (Matching Android MonthlyRecapReportScreen) */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200 dark:border-slate-800 no-print">
        <button
          type="button"
          onClick={() => setReportTab("OPERATIONAL")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            reportTab === "OPERATIONAL"
              ? "bg-[#134B70] text-white dark:bg-[#86D3B6] dark:text-[#003827]"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900"
          }`}
        >
          <Wallet className="w-4 h-4 shrink-0" />
          <span>Laporan Kas Operasional</span>
        </button>
        <button
          type="button"
          onClick={() => setReportTab("PETTY_CASH")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            reportTab === "PETTY_CASH"
              ? "bg-[#266E54] text-white"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900"
          }`}
        >
          <Coins className="w-4 h-4 shrink-0" />
          <span>Laporan Kas Kecil (BPKK)</span>
        </button>
      </div>

      {/* Printable Official Document Sheet */}
      {reportTab === "OPERATIONAL" ? (
        <div className="rounded-3xl bg-white dark:bg-[#0A0D10] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-6">
          {/* Official Kop Surat RT 004 */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left border-b border-slate-200 dark:border-slate-800 pb-5">
            <img
              src="/logo-rt004.webp"
              alt="Logo RT 004"
              className="w-16 h-16 rounded-2xl object-contain bg-[#C8ECE6] p-1 border border-[#90D9CE] shrink-0"
            />
            <div>
              <p className="text-xs uppercase tracking-widest text-[#134B70] dark:text-[#86D3B6] font-semibold">
                Laporan Keuangan Resmi Kas Operasional
              </p>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                RT 004 / RW 08 Kelurahan Jati
              </h3>
              <p className="text-xs text-slate-500">
                Pulogadung, Jakarta Timur • Periode {periodLabel}
              </p>
            </div>
          </div>

          {/* Table Column Headers */}
          <div className="pb-2 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <span>Uraian Pos Kas</span>
            <div className="flex items-center">
              <span className="w-24 sm:w-36 print:w-36 text-right">Nominal</span>
              <span className="w-24 sm:w-36 print:w-36 text-right">
                Subtotal
              </span>
            </div>
          </div>

          {opBalances.startingBalance !== 0 && (
            <div className="py-2.5 px-3 flex items-baseline justify-between font-bold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 rounded-xl text-sm">
              <span>Saldo Awal Sebelum Periode</span>
              <span className="tabular-nums whitespace-nowrap text-right">
                {formatRupiah(opBalances.startingBalance)}
              </span>
            </div>
          )}

          {/* Income Table */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-2 px-3">
              A. Pemasukan
            </h4>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {Object.keys(incomeByCategory).length === 0 ? (
                <p className="py-2 px-5 text-slate-400 text-xs">
                  Tidak ada pemasukan.
                </p>
              ) : (
                Object.entries(incomeByCategory).map(([cat, amt]) => (
                  <div
                    key={cat}
                    className="py-2 px-3 flex items-baseline justify-between gap-3"
                  >
                    <span className="pl-2 min-w-0 text-slate-700 dark:text-slate-300">
                      {cat}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums whitespace-nowrap text-right pr-24 sm:pr-36 print:pr-36 text-slate-900 dark:text-slate-100">
                      {formatRupiah(amt)}
                    </span>
                  </div>
                ))
              )}
              <div className="py-2.5 px-3 flex items-baseline justify-between font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl mt-1">
                <span>Total Pemasukan</span>
                <span className="tabular-nums whitespace-nowrap text-right">
                  {formatRupiah(opBalances.totalIn)}
                </span>
              </div>
            </div>
          </div>

          {/* Expense Table */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400 mb-2 px-3">
              B. Pengeluaran Operasional
            </h4>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {Object.keys(expenseByCategory).length === 0 ? (
                <p className="py-2 px-5 text-slate-400 text-xs">
                  Tidak ada pengeluaran.
                </p>
              ) : (
                Object.entries(expenseByCategory).map(([cat, amt]) => (
                  <div
                    key={cat}
                    className="py-2 px-3 flex items-baseline justify-between gap-3"
                  >
                    <span className="pl-2 min-w-0 text-slate-700 dark:text-slate-300">
                      {cat}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums whitespace-nowrap text-right pr-24 sm:pr-36 print:pr-36 text-slate-900 dark:text-slate-100">
                      {formatRupiah(amt)}
                    </span>
                  </div>
                ))
              )}
              <div className="py-2.5 px-3 flex items-baseline justify-between font-bold text-red-700 dark:text-red-400 bg-red-50/50 dark:bg-red-950/20 rounded-xl mt-1">
                <span>Total Pengeluaran</span>
                <span className="tabular-nums whitespace-nowrap text-right">
                  {formatRupiah(opBalances.totalOut)}
                </span>
              </div>
            </div>
          </div>

          {/* Net Summary */}
          <div className="space-y-2">
            {opBalances.startingBalance !== 0 && (
              <div className="py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 flex items-center justify-between text-sm font-semibold">
                <span>
                  {opBalances.netChange >= 0
                    ? "Surplus Periode Ini"
                    : "Defisit Periode Ini"}
                </span>
                <span
                  className={`tabular-nums whitespace-nowrap ${
                    opBalances.netChange >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {formatRupiah(opBalances.netChange)}
                </span>
              </div>
            )}

            <div className="py-3.5 px-3 rounded-2xl bg-[#EEF8F6] dark:bg-slate-900 border border-[#C8ECE6] dark:border-slate-800 flex items-center justify-between gap-3">
              <span className="font-bold text-slate-900 dark:text-white">
                Saldo Akhir Periode
              </span>
              <span className="text-lg sm:text-xl font-bold text-[#134B70] dark:text-[#86D3B6] tabular-nums whitespace-nowrap text-right">
                {formatRupiah(
                  opBalances.startingBalance !== 0
                    ? opBalances.endingBalance
                    : opBalances.netChange
                )}
              </span>
            </div>
          </div>

          {/* Kepatuhan Iuran Warga & Pengesahan (Matching Android MonthlyRecapReportScreen) */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Kepatuhan Pembayaran Iuran ({checkMonthName} {selectedYear})
              </span>
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {paidCount} dari {activeCitizens.length} Lunas ({compliancePct}
                %) •{" "}
                <strong
                  className={
                    unpaidCount > 0 ? "text-red-600" : "text-emerald-600"
                  }
                >
                  Menunggak: {unpaidCount}
                </strong>
              </span>
            </div>
            {sekretaris && (
              <p className="text-[11px] text-slate-500">
                Data kepesertaan warga diverifikasi bersama Sekretaris RT 004:{" "}
                <strong>{sekretaris.name}</strong>
              </p>
            )}
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-4 pt-4 text-center text-xs">
            <div>
              <p className="text-slate-500">Mengetahui, Ketua RT 004</p>
              <div className="h-14" />
              <p className="font-bold text-slate-900 dark:text-white">
                {ketua?.name ?? "Nohan Pancono"}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Dibuat oleh, Bendahara RT 004</p>
              <div className="h-14" />
              <p className="font-bold text-slate-900 dark:text-white">
                {bendahara?.name ?? "Prihatini Endah Yulia Maretiasari"}
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* ==========================================
           DEDICATED PETTY CASH (BPKK) REPORT SHEET
           ========================================== */
        <div className="rounded-3xl bg-white dark:bg-[#0A0D10] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-6">
          {/* Official Kop Surat BPKK */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left border-b border-slate-200 dark:border-slate-800 pb-5">
            <img
              src="/logo-rt004.webp"
              alt="Logo RT 004"
              className="w-16 h-16 rounded-2xl object-contain bg-[#C8ECE6] p-1 border border-[#90D9CE] shrink-0"
            />
            <div>
              <p className="text-xs uppercase tracking-widest text-[#266E54] dark:text-[#86D3B6] font-semibold">
                Laporan Resmi Buku Kas Kecil (BPKK)
              </p>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                RT 004 / RW 08 Kelurahan Jati
              </h3>
              <p className="text-xs text-slate-500">
                Pulogadung, Jakarta Timur • Periode {periodLabel}
              </p>
            </div>
          </div>

          {/* 4-Card Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
              <span className="text-slate-500">Saldo Awal BPKK</span>
              <p className="font-bold text-sm mt-0.5 tabular-nums">
                {formatRupiah(pettyBalances.startingBalance)}
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900">
              <span className="text-emerald-700 dark:text-emerald-400">
                Top Up / Debet ({pettyBalances.inCount})
              </span>
              <p className="font-bold text-sm mt-0.5 text-emerald-700 dark:text-emerald-400 tabular-nums">
                +{formatRupiah(pettyBalances.totalIn)}
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-red-50/70 dark:bg-red-950/25 border border-red-200/70 dark:border-red-900">
              <span className="text-red-700 dark:text-red-400">
                Pemakaian / Kredit ({pettyBalances.outCount})
              </span>
              <p className="font-bold text-sm mt-0.5 text-red-700 dark:text-red-400 tabular-nums">
                -{formatRupiah(pettyBalances.totalOut)}
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-[#EEF8F6] dark:bg-[#13384D]/40 border border-[#C8ECE6] dark:border-slate-700">
              <span className="text-[#134B70] dark:text-[#86D3B6] font-semibold">
                Saldo Akhir BPKK
              </span>
              <p className="font-extrabold text-sm mt-0.5 text-[#134B70] dark:text-[#86D3B6] tabular-nums">
                {formatRupiah(pettyBalances.endingBalance)}
              </p>
            </div>
          </div>

          {/* Table Column Headers (Nominal left of Subtotal) */}
          <div className="pb-2 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <span>Rekap Pos Kas Kecil</span>
            <div className="flex items-center">
              <span className="w-24 sm:w-36 print:w-36 text-right">Nominal</span>
              <span className="w-24 sm:w-36 print:w-36 text-right">
                Subtotal
              </span>
            </div>
          </div>

          {/* A. Top Up Section */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-2 px-3">
              A. Pengisian Dana Kas Kecil (Top Up)
            </h4>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <div className="py-2 px-3 flex items-baseline justify-between gap-3">
                <span className="pl-2 min-w-0 text-slate-700 dark:text-slate-300">
                  Pencairan / Top Up Kas Kecil ({pettyBalances.inCount} transaksi)
                </span>
                <span className="shrink-0 font-semibold tabular-nums whitespace-nowrap text-right pr-24 sm:pr-36 print:pr-36 text-slate-900 dark:text-slate-100">
                  {formatRupiah(pettyBalances.totalIn)}
                </span>
              </div>
              <div className="py-2.5 px-3 flex items-baseline justify-between font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl mt-1">
                <span>Total Top Up Kas Kecil</span>
                <span className="tabular-nums whitespace-nowrap text-right">
                  {formatRupiah(pettyBalances.totalIn)}
                </span>
              </div>
            </div>
          </div>

          {/* B. Petty Cash Expense Breakdown */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400 mb-2 px-3">
              B. Pengeluaran Operasional Kas Kecil (BPKK)
            </h4>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {Object.keys(pettyExpenseByCategory).length === 0 ? (
                <p className="py-2 px-5 text-slate-400 text-xs">
                  Tidak ada pengeluaran kas kecil.
                </p>
              ) : (
                Object.entries(pettyExpenseByCategory).map(([cat, amt]) => (
                  <div
                    key={cat}
                    className="py-2 px-3 flex items-baseline justify-between gap-3"
                  >
                    <span className="pl-2 min-w-0 text-slate-700 dark:text-slate-300">
                      {cat}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums whitespace-nowrap text-right pr-24 sm:pr-36 print:pr-36 text-slate-900 dark:text-slate-100">
                      {formatRupiah(amt)}
                    </span>
                  </div>
                ))
              )}
              <div className="py-2.5 px-3 flex items-baseline justify-between font-bold text-red-700 dark:text-red-400 bg-red-50/50 dark:bg-red-950/20 rounded-xl mt-1">
                <span>Total Pengeluaran Kas Kecil</span>
                <span className="tabular-nums whitespace-nowrap text-right">
                  {formatRupiah(pettyBalances.totalOut)}
                </span>
              </div>
            </div>
          </div>

          {/* Ending Petty Cash Balance */}
          <div className="py-3.5 px-3 rounded-2xl bg-[#EEF8F6] dark:bg-slate-900 border border-[#C8ECE6] dark:border-slate-800 flex items-center justify-between gap-3">
            <span className="font-bold text-slate-900 dark:text-white">
              Saldo Akhir Kas Kecil (BPKK)
            </span>
            <span className="text-lg sm:text-xl font-bold text-[#266E54] dark:text-[#86D3B6] tabular-nums whitespace-nowrap text-right">
              {formatRupiah(pettyBalances.endingBalance)}
            </span>
          </div>

          {/* Detailed BPKK Ledger Table */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 px-1">
              C. Rincian Daftar Bukti Mutasi BPKK ({periodPettyTx.length})
            </h4>
            {periodPettyTx.length === 0 ? (
              <p className="text-xs text-slate-400 px-1">
                Belum ada transaksi kas kecil tercatat pada periode ini.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Tanggal</th>
                      <th className="py-2.5 px-3">No. BPKK</th>
                      <th className="py-2.5 px-3">Pos Beban</th>
                      <th className="py-2.5 px-3">Uraian & Penerima</th>
                      <th className="py-2.5 px-3 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {periodPettyTx.map((tx) => {
                      const isIn = tx.type === "PEMASUKAN";
                      return (
                        <tr key={tx.id}>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {formatDateId(tx.dateMillis)}
                          </td>
                          <td className="py-2 px-3 font-mono whitespace-nowrap">
                            {tx.bpkkNumber || "-"}
                          </td>
                          <td className="py-2 px-3">
                            {CATEGORY_META[tx.category]?.title ?? tx.category}
                          </td>
                          <td className="py-2 px-3">
                            <span className="font-medium text-slate-900 dark:text-white">
                              {tx.title}
                            </span>
                            {tx.recipientPerson && (
                              <span className="block text-[11px] text-slate-500">
                                Penerima: {tx.recipientPerson}
                              </span>
                            )}
                          </td>
                          <td
                            className={`py-2 px-3 text-right font-bold tabular-nums whitespace-nowrap ${
                              isIn ? "text-emerald-600" : "text-red-600"
                            }`}
                          >
                            {isIn ? "+" : "-"}
                            {formatRupiah(tx.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-4 pt-4 text-center text-xs">
            <div>
              <p className="text-slate-500">Mengetahui, Ketua RT 004</p>
              <div className="h-14" />
              <p className="font-bold text-slate-900 dark:text-white">
                {ketua?.name ?? "Nohan Pancono"}
              </p>
            </div>
            <div>
              <p className="text-slate-500">
                Pemegang Kas Kecil, Bendahara RT 004
              </p>
              <div className="h-14" />
              <p className="font-bold text-slate-900 dark:text-white">
                {bendahara?.name ?? "Prihatini Endah Yulia Maretiasari"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
