"use client";

import React, { useState } from "react";
import { Printer, Share2, Check } from "lucide-react";
import { useApp } from "@/lib/store";
import { CATEGORY_META, TransactionCategory } from "@/types/models";
import { formatPeriodLabel, formatRupiah } from "@/lib/format";

export function ReportView() {
  const { transactions, selectedMonth, selectedYear, periodMode, profiles } =
    useApp();
  const [copied, setCopied] = useState(false);

  const periodLabel =
    periodMode === "YEARLY"
      ? `Tahun ${selectedYear} (Januari – Desember)`
      : formatPeriodLabel(selectedMonth, selectedYear, periodMode);

  const periodTx = transactions.filter(
    (t) =>
      !t.isPettyCash &&
      t.year === selectedYear &&
      (periodMode === "YEARLY" || t.month === selectedMonth)
  );

  const incomeByCategory: Record<string, number> = {};
  const expenseByCategory: Record<string, number> = {};

  let totalIncome = 0;
  let totalExpense = 0;

  periodTx.forEach((tx) => {
    const label = CATEGORY_META[tx.category as TransactionCategory]?.title ?? tx.category;
    if (tx.type === "PEMASUKAN") {
      totalIncome += tx.amount;
      incomeByCategory[label] = (incomeByCategory[label] ?? 0) + tx.amount;
    } else {
      totalExpense += tx.amount;
      expenseByCategory[label] = (expenseByCategory[label] ?? 0) + tx.amount;
    }
  });

  const netBalance = totalIncome - totalExpense;
  const ketua = profiles.find((p) => p.role === "KETUA_RT");
  const bendahara = profiles.find((p) => p.role === "BENDAHARA_RT");

  const handleCopyWhatsApp = async () => {
    const lines = [
      `*LAPORAN REKAPITULASI KAS RT 004 / RW 08*`,
      `Kel. Jati, Pulogadung, Jakarta Timur`,
      `Periode: *${periodLabel}*`,
      ``,
      `*PEMASUKAN:*`,
      ...Object.entries(incomeByCategory).map(
        ([k, v]) => `• ${k}: ${formatRupiah(v)}`
      ),
      `Total Pemasukan: *${formatRupiah(totalIncome)}*`,
      ``,
      `*PENGELUARAN:*`,
      ...Object.entries(expenseByCategory).map(
        ([k, v]) => `• ${k}: ${formatRupiah(v)}`
      ),
      `Total Pengeluaran: *${formatRupiah(totalExpense)}*`,
      ``,
      `*SALDO AKHIR: ${formatRupiah(netBalance)}*`,
      ``,
      `Mengetahui,`,
      `Ketua RT: ${ketua?.name ?? "Nohan Pancono"}`,
      `Bendahara RT: ${bendahara?.name ?? "Prihatini Endah Yulia Maretiasari"}`,
    ];
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {periodMode === "YEARLY"
              ? "Laporan Rekapitulasi Tahunan"
              : "Laporan Rekapitulasi Bulanan"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Periode {periodLabel}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            {copied ? "Tersalin!" : "Salin Teks WA"}
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak / PDF
          </button>
        </div>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#0A0D10] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left border-b border-slate-200 dark:border-slate-800 pb-5">
          <img
            src="/logo-rt004.webp"
            alt="Logo RT 004"
            className="w-16 h-16 rounded-2xl object-contain bg-[#C8ECE6] p-1 border border-[#90D9CE] shrink-0"
          />
          <div>
            <p className="text-xs uppercase tracking-widest text-[#134B70] dark:text-[#86D3B6] font-semibold">
              Laporan Keuangan Resmi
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
            <span className="w-24 sm:w-36 print:w-36 text-right">Subtotal</span>
          </div>
        </div>

        {/* Income Table */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-2 px-3">
            A. Pemasukan
          </h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {Object.keys(incomeByCategory).length === 0 ? (
              <p className="py-2 px-5 text-slate-400 text-xs">Tidak ada pemasukan.</p>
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
                {formatRupiah(totalIncome)}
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
              <p className="py-2 px-5 text-slate-400 text-xs">Tidak ada pengeluaran.</p>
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
                {formatRupiah(totalExpense)}
              </span>
            </div>
          </div>
        </div>

        {/* Net Summary */}
        <div className="py-3.5 px-3 rounded-2xl bg-[#EEF8F6] dark:bg-slate-900 border border-[#C8ECE6] dark:border-slate-800 flex items-center justify-between gap-3">
          <span className="font-bold text-slate-900 dark:text-white">
            Saldo Akhir Periode
          </span>
          <span className="text-lg sm:text-xl font-bold text-[#134B70] dark:text-[#86D3B6] tabular-nums whitespace-nowrap text-right">
            {formatRupiah(netBalance)}
          </span>
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-4 pt-6 text-center text-xs">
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
    </div>
  );
}
