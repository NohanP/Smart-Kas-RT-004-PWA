"use client";

import React from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Coins,
  Users,
  Ticket,
  AlertTriangle,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { formatDateId, formatPeriodLabel, formatRupiah } from "@/lib/format";
import { CATEGORY_META, ROLE_META } from "@/types/models";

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

  const roleMeta = activeRole ? ROLE_META[activeRole] : null;
  const periodLabel = formatPeriodLabel(selectedMonth, selectedYear, periodMode);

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

  const activeCitizens = citizens.filter((c) => c.isActive).length;
  const pendingTickets = tickets.filter((t) => t.status === "PENDING").length;

  const recentTx = [...periodOperational, ...periodPetty]
    .sort((a, b) => b.dateMillis - a.dateMillis)
    .slice(0, 6);

  return (
    <div className="space-y-5">
      {/* Main Balance Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#266E54] to-[#134B70] p-6 text-white shadow-lg">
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
            <p className="text-base font-bold mt-1">{formatRupiah(totalIncome)}</p>
          </div>
          <div className="bg-white/10 rounded-2xl p-3">
            <div className="flex items-center gap-1.5 text-xs text-rose-200">
              <ArrowUpRight className="w-4 h-4" />
              <span>Pengeluaran</span>
            </div>
            <p className="text-base font-bold mt-1">{formatRupiah(totalExpense)}</p>
          </div>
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
            {activeCitizens} KK / Unit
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

      {/* Recent Transactions */}
      <div className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-900 dark:text-white">
            Mutasi Terbaru ({periodLabel})
          </h3>
          <button
            onClick={() => onNavigate("transactions")}
            className="text-xs font-semibold text-[#134B70] dark:text-[#86D3B6] hover:underline cursor-pointer"
          >
            Lihat Semua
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
              return (
                <div
                  key={tx.id}
                  className="py-3 flex items-center justify-between gap-3"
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
                        {tx.isPettyCash ? " • Kas Kecil" : ""} • {formatDateId(tx.dateMillis)}
                      </p>
                    </div>
                  </div>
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
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
