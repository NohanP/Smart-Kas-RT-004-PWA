"use client";

import React, { useState } from "react";
import {
  Plus,
  Coins,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  Receipt,
  Pencil,
  Trash2,
  Ticket,
  Image as ImageIcon,
  User,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  CATEGORY_META,
  ROLE_META,
  Transaction,
  TransactionCategory,
  TransactionType,
} from "@/types/models";
import {
  formatDateId,
  formatPeriodLabel,
  formatRupiah,
  getDefaultDateForPeriod,
  getEffectiveRecordingMonth,
} from "@/lib/format";
import {
  buildPettyCashSheet,
  computePeriodBalances,
} from "@/lib/reportUtils";
import {
  formatPhotoDisplayUrl,
  resolveTransactionPhoto,
  uploadPhotoToFotoKas,
} from "@/lib/photoUtils";
import { ExportMenuButton } from "../ExportMenuButton";
import { ReceiptVoucherModal } from "../ReceiptVoucherModal";
import { DeletionTicketModal } from "../DeletionTicketModal";
import { PhotoViewerModal } from "../PhotoViewerModal";

const QUICK_TOPUP = [250000, 500000, 750000, 1000000, 1500000, 2000000];
const QUICK_EXPENSE = [15000, 25000, 50000, 75000, 100000, 200000];

export function PettyCashView() {
  const {
    activeRole,
    activeProfile,
    transactions,
    selectedMonth,
    selectedYear,
    periodMode,
    addTransaction,
    updateTransaction,
    deleteTransactionDirect,
    submitDeletionTicket,
  } = useApp();

  const roleMeta = activeRole ? ROLE_META[activeRole] : null;

  // Search & Filter State (matching Android PettyCashScreen)
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | TransactionType>("ALL");

  // Modals State
  const [modalMode, setModalMode] = useState<"TOPUP" | "EXPENSE" | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [voucherTx, setVoucherTx] = useState<Transaction | null>(null);
  const [ticketTarget, setTicketTarget] = useState<Transaction | null>(null);
  const [photoPreview, setPhotoPreview] = useState<{
    url: string;
    fallbackUrl?: string | null;
    externalUrl?: string | null;
    title: string;
    desc?: string | null;
  } | null>(null);

  // Form Fields
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] =
    useState<TransactionCategory>("OPERASIONAL_ATK");
  const [recipient, setRecipient] = useState("");
  const [notes, setNotes] = useState("");
  const [proofPhotoDataUrl, setProofPhotoDataUrl] = useState<string | null>(
    null
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);

  const periodLabel = formatPeriodLabel(
    selectedMonth,
    selectedYear,
    periodMode
  );
  const periodSlug =
    periodMode === "YEARLY"
      ? `Tahun_${selectedYear}`
      : `${selectedYear}_${String(selectedMonth).padStart(2, "0")}`;

  const {
    startingBalance,
    totalIn,
    totalOut,
    inCount,
    outCount,
    endingBalance,
  } = computePeriodBalances(
    transactions,
    true,
    selectedMonth,
    selectedYear,
    periodMode
  );

  const periodPettyList = transactions
    .filter(
      (t) =>
        t.isPettyCash &&
        t.year === selectedYear &&
        (periodMode === "YEARLY" || t.month === selectedMonth)
    )
    .sort((a, b) => b.dateMillis - a.dateMillis);

  // Category Breakdown for Petty Cash Expenses (matching Android Distribusi Beban Kas Kecil)
  const categoryTotals: Record<string, number> = {};
  periodPettyList
    .filter((t) => t.type === "PENGELUARAN")
    .forEach((tx) => {
      const catTitle = CATEGORY_META[tx.category]?.title ?? tx.category;
      categoryTotals[catTitle] = (categoryTotals[catTitle] ?? 0) + tx.amount;
    });

  const categoryBreakdowns = Object.entries(categoryTotals)
    .map(([catTitle, totalAmount]) => ({
      catTitle,
      totalAmount,
      percentage: totalOut > 0 ? (totalAmount / totalOut) * 100 : 0,
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  // Search & Type Filtered List
  const q = search.trim().toLowerCase();
  const filtered = periodPettyList.filter(
    (t) =>
      (filterType === "ALL" || t.type === filterType) &&
      (!q ||
        t.title.toLowerCase().includes(q) ||
        (t.bpkkNumber ?? "").toLowerCase().includes(q) ||
        (t.recipientPerson ?? "").toLowerCase().includes(q) ||
        (CATEGORY_META[t.category]?.title ?? "").toLowerCase().includes(q) ||
        (t.notes ?? "").toLowerCase().includes(q))
  );

  const openNewModal = (mode: "TOPUP" | "EXPENSE") => {
    setEditingTx(null);
    setModalMode(mode);
    setTitle("");
    setAmount(mode === "TOPUP" ? "500000" : "50000");
    setCategory("OPERASIONAL_ATK");
    setRecipient("");
    setNotes("");
    setProofPhotoDataUrl(null);
    setPhotoUploadError(null);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setModalMode(tx.type === "PEMASUKAN" ? "TOPUP" : "EXPENSE");
    setTitle(tx.title);
    setAmount(String(tx.amount));
    setCategory(
      tx.type === "PENGELUARAN" ? tx.category : "OPERASIONAL_ATK"
    );
    setRecipient(tx.recipientPerson ?? "");
    setNotes(tx.notes ?? "");
    setProofPhotoDataUrl(
      tx.proofPhotoCloudUrl ?? tx.proofPhotoDataUrl ?? tx.proofPhotoUri ?? null
    );
    setPhotoUploadError(null);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setPhotoUploadError(null);
    try {
      const { storageRef } = await uploadPhotoToFotoKas(file, "bpkk");
      setProofPhotoDataUrl(storageRef);
    } catch (err) {
      setPhotoUploadError(
        err instanceof Error
          ? err.message
          : "Gagal mengunggah foto ke bucket foto-kas."
      );
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount.replace(/\D/g, ""));
    if (!num) return;

    const isTopUp = modalMode === "TOPUP";
    const effectiveTitle = isTopUp
      ? title.trim() || "Pengisian Kas Kecil (Top Up)"
      : title.trim() || CATEGORY_META[category]?.title || "Pengeluaran BPKK";

    if (editingTx) {
      updateTransaction({
        ...editingTx,
        title: effectiveTitle,
        amount: num,
        type: isTopUp ? "PEMASUKAN" : "PENGELUARAN",
        category: isTopUp ? "PENGISIAN_KAS_KECIL" : category,
        recipientPerson: isTopUp ? null : recipient.trim() || null,
        notes: notes.trim(),
        proofPhotoDataUrl,
        proofPhotoCloudUrl: proofPhotoDataUrl,
        proofPhotoDescription: proofPhotoDataUrl
          ? "Bukti Nota Kas Kecil (BPKK)"
          : null,
      });
    } else {
      const recMonth = getEffectiveRecordingMonth(
        selectedMonth,
        selectedYear,
        periodMode
      );
      addTransaction({
        title: effectiveTitle,
        amount: num,
        type: isTopUp ? "PEMASUKAN" : "PENGELUARAN",
        category: isTopUp ? "PENGISIAN_KAS_KECIL" : category,
        month: recMonth,
        year: selectedYear,
        dateMillis: getDefaultDateForPeriod(recMonth, selectedYear),
        recordedBy: activeProfile?.name ?? "Bendahara RT",
        paymentMethod: "TUNAI",
        isApprovedByKetua: true,
        notes: notes.trim(),
        isPettyCash: true,
        recipientPerson: isTopUp ? null : recipient.trim() || null,
        proofPhotoDataUrl,
        proofPhotoCloudUrl: proofPhotoDataUrl,
        proofPhotoDescription: proofPhotoDataUrl
          ? "Bukti Nota Kas Kecil (BPKK)"
          : null,
      });
    }

    setEditingTx(null);
    setModalMode(null);
  };

  const handleDeleteClick = (tx: Transaction) => {
    if (roleMeta?.canDirectlyDelete) {
      if (confirm(`Hapus mutasi kas kecil "${tx.title}" secara permanen?`)) {
        deleteTransactionDirect(tx.id);
      }
    } else if (roleMeta?.canSubmitDeletionTicket) {
      setTicketTarget(tx);
    }
  };

  return (
    <div className="space-y-4">
      {/* Main Petty Cash Balance Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#266E54] to-[#134B70] p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-100">
              Saldo Kas Kecil (BPKK) • {periodLabel}
            </p>
            <h2 className="text-3xl font-bold mt-1">
              {formatRupiah(endingBalance)}
            </h2>
            {startingBalance !== 0 && (
              <p className="text-[11px] text-emerald-100/80 mt-0.5">
                Saldo Awal Periode: {formatRupiah(startingBalance)}
              </p>
            )}
          </div>
          <Coins className="w-8 h-8 text-[#86D3B6]" />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/15 text-xs">
          <div>
            <span className="text-emerald-200">Total Top Up ({inCount})</span>
            <p className="text-sm font-bold mt-0.5">{formatRupiah(totalIn)}</p>
          </div>
          <div>
            <span className="text-rose-200">
              Total Pengeluaran ({outCount})
            </span>
            <p className="text-sm font-bold mt-0.5">{formatRupiah(totalOut)}</p>
          </div>
        </div>
      </div>

      {/* Action Buttons & Export */}
      <div className="flex flex-wrap items-center gap-2.5">
        {roleMeta?.canRecordTransaction && (
          <>
            <button
              onClick={() => openNewModal("EXPENSE")}
              className="flex-1 min-w-[150px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4 shrink-0" />
              <span>Catat Pengeluaran</span>
            </button>
            <button
              onClick={() => openNewModal("TOPUP")}
              className="flex-1 min-w-[150px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#266E54] hover:bg-[#1e5843] text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Top Up Kas Kecil</span>
            </button>
          </>
        )}
        <ExportMenuButton
          label="Ekspor Kas Kecil"
          filenameBase={`Kas_Kecil_RT004_${periodSlug}`}
          getSheet={() => buildPettyCashSheet(filtered)}
        />
      </div>

      {/* Distribusi Beban Kas Kecil (Matching Android PettyCashScreen) */}
      {categoryBreakdowns.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Distribusi Beban Kas Kecil
            </h3>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {categoryBreakdowns.length} Pos Beban
            </span>
          </div>
          <div className="space-y-2.5">
            {categoryBreakdowns.map((item) => (
              <div key={item.catTitle} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {item.catTitle}
                  </span>
                  <span className="font-bold text-red-600 dark:text-red-400 tabular-nums">
                    {formatRupiah(item.totalAmount)} (
                    {item.percentage.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-red-100 dark:bg-red-950/50 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-red-500"
                    style={{
                      width: `${Math.min(100, Math.max(2, item.percentage))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Chips (Matching Android PettyCashScreen) */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor bukti BPKK, penerima, atau uraian..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0D10] text-sm focus:outline-none focus:ring-2 focus:ring-[#266E54]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              title="Hapus pencarian"
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(
            [
              { id: "ALL", label: `Semua (${periodPettyList.length})` },
              { id: "PENGELUARAN", label: `Pengeluaran (${outCount})` },
              { id: "PEMASUKAN", label: `Top Up Kas (${inCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterType(f.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                filterType === f.id
                  ? "bg-[#266E54] text-white border-[#266E54]"
                  : "bg-white dark:bg-[#0A0D10] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section Header: Daftar Mutasi Kas Kecil */}
      <div className="flex items-center justify-between pt-1">
        <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
          Daftar Mutasi Kas Kecil
        </h3>
        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          {filtered.length} Mutasi
        </span>
      </div>

      {/* Mutation List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
            Belum ada mutasi kas kecil ditemukan pada periode ini.
          </div>
        ) : (
          filtered.map((tx) => {
            const isIn = tx.type === "PEMASUKAN";
            const photo = resolveTransactionPhoto(tx);
            const photoSrc = photo.displayUrl;

            return (
              <div
                key={tx.id}
                onClick={() => setVoucherTx(tx)}
                className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 hover:border-[#266E54]/60 transition-colors overflow-hidden cursor-pointer"
              >
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`p-2.5 rounded-xl shrink-0 ${
                        isIn
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                          : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400"
                      }`}
                    >
                      {isIn ? (
                        <ArrowDownLeft className="w-5 h-5" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                            isIn
                              ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300"
                              : "bg-red-50 border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-800 dark:text-red-300"
                          }`}
                        >
                          {tx.bpkkNumber || "BPKK"}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {CATEGORY_META[tx.category]?.title}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {tx.title}
                      </p>
                      {tx.recipientPerson && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>Penerima: {tx.recipientPerson}</span>
                        </p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDateId(tx.dateMillis)} • {tx.recordedBy}
                      </p>
                    </div>
                  </div>

                  {/* Nominal & Actions: Lihat, Edit, Hapus (Ketua RT) / Tiket (Bendahara) */}
                  <div
                    className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-2 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span
                      className={`text-base font-extrabold tabular-nums whitespace-nowrap ${
                        isIn
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {isIn ? "+ " : "- "}
                      {formatRupiah(tx.amount)}
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {photoSrc && (
                        <button
                          type="button"
                          onClick={() =>
                            setPhotoPreview({
                              url: photoSrc,
                              fallbackUrl: photo.fallbackUrl,
                              externalUrl: photo.externalUrl,
                              title: `${tx.bpkkNumber || "BPKK"} • ${tx.title}`,
                              desc: tx.proofPhotoDescription,
                            })
                          }
                          title="Lihat Foto Bukti BPKK"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 text-[#134B70] dark:text-sky-300 hover:bg-sky-100 cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Foto</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setVoucherTx(tx)}
                        title="Lihat Detail & Voucher BPKK"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5 text-[#266E54] dark:text-[#86D3B6]" />
                        <span>Detail</span>
                      </button>

                      {roleMeta?.canRecordTransaction && (
                        <button
                          type="button"
                          onClick={() => openEditModal(tx)}
                          title="Edit Mutasi Kas Kecil"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-emerald-200 dark:border-emerald-800/70 text-[#266E54] dark:text-[#86D3B6] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}

                      {roleMeta?.canDirectlyDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(tx)}
                          title="Hapus Mutasi (Hak Ketua RT)"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}

                      {!roleMeta?.canDirectlyDelete &&
                        roleMeta?.canSubmitDeletionTicket && (
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(tx)}
                            title="Ajukan Tiket Hapus ke Ketua RT"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                          >
                            <Ticket className="w-3.5 h-3.5" />
                            <span>Tiket Hapus</span>
                          </button>
                        )}
                    </div>
                  </div>
                </div>

                {photoSrc && (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setPhotoPreview({
                        url: photoSrc,
                        fallbackUrl: photo.fallbackUrl,
                        externalUrl: photo.externalUrl,
                        title: `${tx.bpkkNumber || "BPKK"} • ${tx.title}`,
                        desc: tx.proofPhotoDescription,
                      });
                    }}
                    className="px-4 py-2 bg-slate-50 dark:bg-slate-900/70 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 hover:bg-slate-100 dark:hover:bg-slate-900"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={photoSrc}
                        alt="Thumbnail Nota BPKK"
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-lg object-cover border border-emerald-500/40 shrink-0 bg-white"
                      />
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                        Lampiran Bukti Nota BPKK
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#266E54] dark:text-[#86D3B6] shrink-0">
                      <ImageIcon className="w-3.5 h-3.5" />
                      Lihat Foto
                    </span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Petty Cash Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">
                {editingTx
                  ? modalMode === "TOPUP"
                    ? "Edit Top Up Kas Kecil"
                    : "Edit Pengeluaran Kas Kecil (BPKK)"
                  : modalMode === "TOPUP"
                  ? "Pengisian / Top Up Kas Kecil"
                  : "Catat Pengeluaran Kas Kecil (BPKK)"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setModalMode(null);
                  setEditingTx(null);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nominal (Rp)
                </label>
                <input
                  required
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                  placeholder="100000"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold"
                />
                <div className="flex gap-1.5 overflow-x-auto pt-2 pb-0.5">
                  {(modalMode === "TOPUP" ? QUICK_TOPUP : QUICK_EXPENSE).map(
                    (amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setAmount(String(amt))}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border whitespace-nowrap cursor-pointer ${
                          amount === String(amt)
                            ? "bg-[#266E54] text-white border-[#266E54]"
                            : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {formatRupiah(amt)}
                      </button>
                    )
                  )}
                </div>
              </div>

              {modalMode === "EXPENSE" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Pos Beban / Kategori
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as TransactionCategory)
                      }
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    >
                      {(Object.keys(CATEGORY_META) as TransactionCategory[])
                        .filter((k) => CATEGORY_META[k].type === "PENGELUARAN")
                        .map((k) => (
                          <option key={k} value={k}>
                            {CATEGORY_META[k].title}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Dibayarkan Kepada / Toko
                    </label>
                    <input
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      placeholder="Nama penerima dana / toko"
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Uraian / Keterangan
                </label>
                <input
                  required={modalMode === "EXPENSE"}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    modalMode === "TOPUP"
                      ? "Pengisian Kas Kecil (Top Up)"
                      : "Contoh: Pembelian ATK / Fotokopi Undangan"
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Foto Bukti Nota / Struk (Opsional)
                </label>
                {proofPhotoDataUrl ? (
                  <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <img
                      src={formatPhotoDisplayUrl(proofPhotoDataUrl) ?? proofPhotoDataUrl}
                      alt="Nota BPKK"
                      className="w-full max-h-36 object-contain rounded-lg bg-slate-50 dark:bg-slate-900"
                    />
                    <div className="flex justify-between text-xs">
                      <label className="font-semibold text-[#266E54] hover:underline cursor-pointer">
                        {uploadingPhoto ? "Mengunggah ke foto-kas..." : "Ganti Foto"}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingPhoto}
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        disabled={uploadingPhoto}
                        onClick={() => {
                          setProofPhotoDataUrl(null);
                          setPhotoUploadError(null);
                        }}
                        className="font-semibold text-red-600 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        Hapus Foto
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 cursor-pointer text-xs text-slate-500">
                    <ImageIcon className="w-4 h-4" />
                    <span>
                      {uploadingPhoto
                        ? "Mengunggah foto ke bucket foto-kas..."
                        : "Pilih foto struk / kuitansi..."}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingPhoto}
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                )}
                {photoUploadError && (
                  <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                    {photoUploadError}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setModalMode(null);
                    setEditingTx(null);
                  }}
                  className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploadingPhoto}
                  className="flex-1 py-3 rounded-xl bg-[#266E54] hover:bg-[#1e5843] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
                >
                  {uploadingPhoto
                    ? "Mengunggah Foto..."
                    : editingTx
                    ? "Simpan Perubahan"
                    : "Simpan Mutasi BPKK"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Voucher BPKK & Detail Modal */}
      <ReceiptVoucherModal
        transaction={voucherTx}
        onEdit={roleMeta?.canRecordTransaction ? openEditModal : null}
        onClose={() => setVoucherTx(null)}
      />

      {/* Photo Zoom Modal */}
      <PhotoViewerModal
        photoUrl={photoPreview?.url ?? null}
        fallbackUrl={photoPreview?.fallbackUrl}
        externalUrl={photoPreview?.externalUrl}
        title={photoPreview?.title}
        description={photoPreview?.desc}
        onClose={() => setPhotoPreview(null)}
      />

      {/* Deletion Ticket Request Modal */}
      <DeletionTicketModal
        isOpen={Boolean(ticketTarget)}
        targetTitle={ticketTarget?.title ?? ""}
        targetAmount={ticketTarget?.amount ?? 0}
        targetLabel="mutasi kas kecil"
        onClose={() => setTicketTarget(null)}
        onSubmit={(reason) => {
          if (!ticketTarget) return;
          submitDeletionTicket({
            targetType: "PETTY_CASH",
            targetId: ticketTarget.id,
            targetSyncId: ticketTarget.syncId,
            targetTitle: ticketTarget.title,
            targetAmount: ticketTarget.amount,
            targetDateMillis: ticketTarget.dateMillis,
            reason,
          });
          setTicketTarget(null);
          alert("Tiket penghapusan Kas Kecil berhasil dikirim ke Ketua RT.");
        }}
      />
    </div>
  );
}
