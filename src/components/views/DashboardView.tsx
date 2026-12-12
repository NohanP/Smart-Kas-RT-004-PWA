"use client";

import React, { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Coins,
  Users,
  Ticket,
  AlertTriangle,
  ClipboardCheck,
  DatabaseBackup,
  Image as ImageIcon,
  Receipt,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  formatDateId,
  formatPeriodLabel,
  formatRupiah,
  getEffectiveRecordingMonth,
  getMonthName,
} from "@/lib/format";
import { resolveTransactionPhoto } from "@/lib/photoUtils";
import { CATEGORY_META, ROLE_META, Transaction } from "@/types/models";
import { ReceiptVoucherModal } from "../ReceiptVoucherModal";
import { BackupRestoreModal } from "../BackupRestoreModal";

interface Props {
  onNavigate: (tab: string) => void;
}

export function DashboardView({ onNavigate }: Props) {
  const {
    activeRole,
    transactions,
    citizens,
    tickets,
    selectedMonth,
    selectedYear,
    periodMode,
  } = useApp();

  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [showBackup, setShowBackup] = useState(false);

  const roleMeta = activeRole ? ROLE_META[activeRole] : null;
  const periodLabel = formatPeriodLabel(
    selectedMonth,
    selectedYear,
    periodMode
  );

  const periodOperational = transactions.filter(
    (t) =>
      !t.isPettyCash &&
      t.year === selectedYear &&
      (periodMode === "YEARLY" || t.month === selectedMonth)
  );
  const periodPetty = transactions.filter(
    (t) =>
      t.isPettyCash &&
      t.year === selectedYear &&
      (periodMode === "YEARLY" || t.month === selectedMonth)
  );

  const totalIncome = periodOperational
    .filter((t) => t.type === "PEMASUKAN")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = periodOperational
    .filter((t) => t.type === "PENGELUARAN")
    .reduce((sum, t) => sum + t.amount, 0);
  const netBalance = totalIncome - totalExpense;

  const pettyIn = periodPetty
    .filter((t) => t.type === "PEMASUKAN")
    .reduce((sum, t) => sum + t.amount, 0);
  const pettyOut = periodPetty
    .filter((t) => t.type === "PENGELUARAN")
    .reduce((sum, t) => sum + t.amount, 0);
  const pettyBalance = pettyIn - pettyOut;

  // Dues participation compliance (matching Android DashboardScreen)
  const activeCitizenList = citizens.filter((c) => c.isActive);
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
  const paidCount = activeCitizenList.filter((c) =>
    paidCitizenIds.has(c.id)
  ).length;
  const totalActiveCitizens = activeCitizenList.length;
  const complianceRate =
    totalActiveCitizens > 0
      ? Math.round((paidCount / totalActiveCitizens) * 100)
      : 0;

  const pendingTickets = tickets.filter((t) => t.status === "PENDING").length;

  const recentTx = [...periodOperational, ...periodPetty]
    .sort((a, b) => b.dateMillis - a.dateMillis)
    .slice(0, 6);

  return (
    <div className="space-y-5">
      {/* Main Balance Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#134B70] to-[#3B6790] p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-sky-100 font-medium">
              Saldo Kas Operasional • {periodLabel}
            </p>
            <h2 className="text-3xl font-bold mt-1 tracking-tight">
              {formatRupiah(netBalance)}
            </h2>
          </div>
          <div className="p-3 rounded-2xl bg-white/15">
            <Wallet className="w-7 h-7 text-[#86D3B6]" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-white/15">
          <div className="bg-white/10 rounded-2xl p-3">
            <div className="flex items-center gap-1.5 text-xs text-emerald-200">
              <ArrowDownLeft className="w-4 h-4" />
              <span>Pemasukan</span>
            </div>
            <p className="text-base font-bold mt-1">
              {formatRupiah(totalIncome)}
            </p>
          </div>
          <div className="bg-white/10 rounded-2xl p-3">
            <div className="flex items-center gap-1.5 text-xs text-rose-200">
              <ArrowUpRight className="w-4 h-4" />
              <span>Pengeluaran</span>
            </div>
            <p className="text-base font-bold mt-1">
              {formatRupiah(totalExpense)}
            </p>
          </div>
        </div>
      </div>

      {/* Dues Participation Card (Matching Android DashboardScreen) */}
      <div className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#C8ECE6] dark:bg-[#13384D] flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5 text-[#134B70] dark:text-[#86D3B6]" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                Partisipasi Iuran {checkMonthName} {selectedYear}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {paidCount} dari {totalActiveCitizens} Warga & Usaha Aktif Sudah
                Bayar
              </p>
            </div>
          </div>
          <span
            className={`text-2xl font-extrabold tabular-nums ${
              complianceRate >= 80
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-amber-500"
            }`}
          >
            {complianceRate}%
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              complianceRate >= 80 ? "bg-emerald-500" : "bg-amber-500"
            }`}
            style={{ width: `${Math.min(100, complianceRate)}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">
            Belum Bayar: {Math.max(0, totalActiveCitizens - paidCount)}{" "}
            Warga/Pelaku Usaha
          </span>
          <button
            type="button"
            onClick={() => onNavigate("citizens")}
            className="font-bold text-[#134B70] dark:text-[#86D3B6] hover:underline cursor-pointer"
          >
            Buka Daftar →
          </button>
        </div>
      </div>

      {/* Pending Tickets Alert */}
      {pendingTickets > 0 && (
        <button
          onClick={() => onNavigate("tickets")}
          className="w-full text-left p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center gap-3 hover:bg-amber-100/70 dark:hover:bg-amber-950/60 transition-colors cursor-pointer"
        >
          <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
              {pendingTickets} Tiket Penghapusan Menunggu Review
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-300/80">
              {roleMeta?.canReviewDeletionTickets
                ? "Klik untuk meninjau & menyetujui/menolak permintaan hapus."
                : "Menunggu persetujuan Ketua RT 004."}
            </p>
          </div>
        </button>
      )}

      {/* Secondary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          onClick={() => onNavigate("pettycash")}
          className="text-left p-4 rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 hover:border-[#134B70] dark:hover:border-[#86D3B6] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Saldo Kas Kecil (BPKK)</span>
            <Coins className="w-4 h-4 text-[#134B70] dark:text-[#86D3B6]" />
          </div>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-1.5">
            {formatRupiah(pettyBalance)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Keluar: {formatRupiah(pettyOut)}
          </p>
        </button>

        <button
          onClick={() => onNavigate("citizens")}
          className="text-left p-4 rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 hover:border-[#134B70] dark:hover:border-[#86D3B6] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Warga & Usaha Aktif</span>
            <Users className="w-4 h-4 text-[#134B70] dark:text-[#86D3B6]" />
          </div>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-1.5">
            {totalActiveCitizens} KK / Unit
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Total terdaftar: {citizens.length}
          </p>
        </button>

        <button
          onClick={() => onNavigate("tickets")}
          className="text-left p-4 rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 hover:border-[#134B70] dark:hover:border-[#86D3B6] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Tiket Audit Hapus</span>
            <Ticket className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-1.5">
            {pendingTickets} Pending
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Total riwayat: {tickets.length} tiket
          </p>
        </button>
      </div>

      {/* Ketua RT Exclusive Backup & Restore Card */}
      {activeRole === "KETUA_RT" && (
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0A0D10] border border-[#C8ECE6] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#134B70]/10 dark:bg-[#86D3B6]/15 flex items-center justify-center shrink-0">
              <DatabaseBackup className="w-5 h-5 text-[#134B70] dark:text-[#86D3B6]" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Backup & Restore Seluruh Data (Ketua RT)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ekspor cadangan penuh (.json / Excel) atau impor pemulihan database
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowBackup(true)}
            className="px-3.5 py-2 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] dark:bg-[#86D3B6] dark:text-[#003827] text-white text-xs font-bold cursor-pointer"
          >
            Ekspor / Impor Backup
          </button>
        </div>
      )}

      {/* Recent Transactions (Clickable to view Kwitansi / Voucher BPKK) */}
      <div className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-900 dark:text-white">
            Mutasi Terbaru ({periodLabel})
          </h3>
          <button
            onClick={() => onNavigate("transactions")}
            className="text-xs font-semibold text-[#134B70] dark:text-[#86D3B6] hover:underline cursor-pointer"
          >
            Lihat Semua →
          </button>
        </div>

        {recentTx.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
            Belum ada transaksi pada periode {periodLabel}.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {recentTx.map((tx) => {
              const isIn = tx.type === "PEMASUKAN";
              const photo = resolveTransactionPhoto(tx);
              return (
                <div
                  key={tx.id}
                  onClick={() => setSelectedTx(tx)}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-900/50 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-xl shrink-0 ${
                        isIn
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                          : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400"
                      }`}
                    >
                      {isIn ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {tx.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {CATEGORY_META[tx.category]?.title ?? tx.category}
                        {tx.isPettyCash ? " • Kas Kecil" : ""} •{" "}
                        {formatDateId(tx.dateMillis)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {photo.displayUrl && (
                      <ImageIcon className="w-3.5 h-3.5 text-[#266E54] dark:text-[#86D3B6]" />
                    )}
                    <span
                      className={`text-sm font-bold whitespace-nowrap ${
                        isIn
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {isIn ? "+" : "-"}
                      {formatRupiah(tx.amount)}
                    </span>
                    <Receipt className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Kwitansi / Voucher Preview */}
      <ReceiptVoucherModal
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />

      {/* Ketua RT Backup & Restore Modal */}
      <BackupRestoreModal
        isOpen={showBackup}
        onClose={() => setShowBackup(false)}
      />
    </div>
  );
}
