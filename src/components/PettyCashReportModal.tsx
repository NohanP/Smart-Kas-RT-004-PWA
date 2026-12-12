"use client";

import React, { useState } from "react";
import {
  Check,
  FileSpreadsheet,
  Printer,
  Share2,
  X,
} from "lucide-react";
import {
  CATEGORY_META,
  Transaction,
  TransactionCategory,
  UserProfile,
} from "@/types/models";
import { formatDateId, formatRupiah } from "@/lib/format";
import { exportPettyCashCsv } from "@/lib/reportUtils";

interface PettyCashReportModalProps {
  isOpen: boolean;
  periodLabel: string;
  periodSlug: string;
  startingBalance: number;
  totalIn: number;
  totalOut: number;
  endingBalance: number;
  transactions: Transaction[];
  profiles: UserProfile[];
  onClose: () => void;
}

export function PettyCashReportModal({
  isOpen,
  periodLabel,
  periodSlug,
  startingBalance,
  totalIn,
  totalOut,
  endingBalance,
  transactions,
  profiles,
  onClose,
}: PettyCashReportModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const sortedAsc = [...transactions].sort(
    (a, b) => a.dateMillis - b.dateMillis
  );
  const expenseCount = transactions.filter(
    (t) => t.type === "PENGELUARAN"
  ).length;

  const expenseByCategory: Record<string, number> = {};
  transactions
    .filter((t) => t.type === "PENGELUARAN")
    .forEach((tx) => {
      const label =
        CATEGORY_META[tx.category as TransactionCategory]?.title ?? tx.category;
      expenseByCategory[label] = (expenseByCategory[label] ?? 0) + tx.amount;
    });

  const ketua = profiles.find((p) => p.role === "KETUA_RT");
  const bendahara = profiles.find((p) => p.role === "BENDAHARA_RT");

  const handleCopyWa = async () => {
    const lines = [
      `*LAPORAN BUKU KAS KECIL (BPKK) RT 004 / RW 08*`,
      `Kel. Jati, Kec. Pulogadung - Jakarta Timur`,
      `Periode: *${periodLabel}*`,
      `------------------------------------------`,
      `Saldo Awal Kas Kecil: ${formatRupiah(startingBalance)}`,
      `Total Top Up (Debet): +${formatRupiah(totalIn)}`,
      `Total Pengeluaran (Kredit): -${formatRupiah(totalOut)} (${expenseCount} bukti)`,
      `*Saldo Akhir Kas Kecil: ${formatRupiah(endingBalance)}*`,
      ...(Object.keys(expenseByCategory).length > 0
        ? [
            ``,
            `*Rincian Pos Beban Kas Kecil:*`,
            ...Object.entries(expenseByCategory).map(
              ([k, v]) => `• ${k}: ${formatRupiah(v)}`
            ),
          ]
        : []),
      ``,
      `Mengetahui,`,
      `Ketua RT 004: ${ketua?.name ?? "Nohan Pancono"}`,
      `Bendahara RT 004: ${bendahara?.name ?? "Prihatini Endah Yulia Maretiasari"}`,
    ];

    await navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar (Hidden on print) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 no-print">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Laporan Buku Kas Kecil (BPKK)
            </h3>
            <p className="text-xs text-slate-500">Periode {periodLabel}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyWa}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#266E54] hover:bg-[#1e5843] text-white text-xs font-semibold cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
              {copied ? "Tersalin!" : "Salin WA"}
            </button>
            <button
              type="button"
              onClick={() => exportPettyCashCsv(transactions, periodSlug)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 text-xs font-semibold cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel / CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Official RT Letterhead */}
        <div className="flex items-center justify-center gap-3.5 pb-4 border-b border-slate-200 dark:border-slate-800">
          <img
            src="/logo-rt004.webp"
            alt="Logo RT 004"
            className="w-14 h-14 rounded-2xl object-contain bg-[#C8ECE6] p-1 border border-[#90D9CE] shrink-0"
          />
          <div>
            <p className="text-[11px] uppercase tracking-widest text-[#266E54] dark:text-[#86D3B6] font-bold">
              Laporan Resmi Buku Kas Kecil (BPKK)
            </p>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">
              RT 004 / RW 08 Kelurahan Jati
            </h4>
            <p className="text-xs text-slate-500">
              Pulogadung, Jakarta Timur • Periode {periodLabel}
            </p>
          </div>
        </div>

        {/* Summary Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
            <span className="text-slate-500">Saldo Awal</span>
            <p className="font-bold text-sm mt-0.5 tabular-nums">
              {formatRupiah(startingBalance)}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900">
            <span className="text-emerald-700 dark:text-emerald-400">
              Total Top Up (+)
            </span>
            <p className="font-bold text-sm mt-0.5 text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatRupiah(totalIn)}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-red-50/70 dark:bg-red-950/25 border border-red-200/70 dark:border-red-900">
            <span className="text-red-700 dark:text-red-400">
              Pengeluaran (-)
            </span>
            <p className="font-bold text-sm mt-0.5 text-red-700 dark:text-red-400 tabular-nums">
              {formatRupiah(totalOut)}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-[#EEF8F6] dark:bg-[#13384D]/40 border border-[#C8ECE6] dark:border-slate-700">
            <span className="text-[#134B70] dark:text-[#86D3B6] font-semibold">
              Saldo Akhir BPKK
            </span>
            <p className="font-extrabold text-sm mt-0.5 text-[#134B70] dark:text-[#86D3B6] tabular-nums">
              {formatRupiah(endingBalance)}
            </p>
          </div>
        </div>

        {/* Rincian Pos Beban (Left-indented nominal vs right subtotal) */}
        <div>
          <div className="pb-1.5 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <span>Pos Beban Kas Kecil</span>
            <div className="flex items-center">
              <span className="w-24 sm:w-32 text-right">Nominal</span>
              <span className="w-24 sm:w-32 text-right">Subtotal</span>
            </div>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
            {Object.keys(expenseByCategory).length === 0 ? (
              <p className="py-3 px-3 text-slate-400 text-xs">
                Belum ada pengeluaran kas kecil pada periode ini.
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
                  <span className="shrink-0 font-semibold tabular-nums whitespace-nowrap text-right pr-24 sm:pr-32 text-slate-900 dark:text-slate-100">
                    {formatRupiah(amt)}
                  </span>
                </div>
              ))
            )}
            <div className="py-2 px-3 flex items-baseline justify-between font-bold text-red-700 dark:text-red-400 bg-red-50/50 dark:bg-red-950/20 rounded-xl mt-1">
              <span>Total Pemakaian Kas Kecil</span>
              <span className="tabular-nums whitespace-nowrap text-right">
                {formatRupiah(totalOut)}
              </span>
            </div>
          </div>
        </div>

        {/* Rincian Mutasi BPKK */}
        {sortedAsc.length > 0 && (
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 px-1">
              Daftar Bukti Mutasi BPKK ({sortedAsc.length})
            </h5>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-semibold">
                  <tr>
                    <th className="py-2 px-3">Tanggal</th>
                    <th className="py-2 px-3">No. BPKK</th>
                    <th className="py-2 px-3">Uraian & Penerima</th>
                    <th className="py-2 px-3 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sortedAsc.map((tx) => {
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
          </div>
        )}

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-4 pt-4 text-center text-xs">
          <div>
            <p className="text-slate-500">Mengetahui, Ketua RT 004</p>
            <div className="h-12" />
            <p className="font-bold text-slate-900 dark:text-white">
              {ketua?.name ?? "Nohan Pancono"}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Pemegang Kas Kecil, Bendahara RT</p>
            <div className="h-12" />
            <p className="font-bold text-slate-900 dark:text-white">
              {bendahara?.name ?? "Prihatini Endah Yulia Maretiasari"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
