"use client";

import React, { useState } from "react";
import {
  Plus,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  Receipt,
  Pencil,
  Trash2,
  Ticket,
  Image as ImageIcon,
  X,
  Wallet,
  MapPin,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  CATEGORY_META,
  PAYMENT_METHOD_LABEL,
  PaymentMethod,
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
  formatPhotoDisplayUrl,
  resolveTransactionPhoto,
  uploadPhotoToFotoKas,
} from "@/lib/photoUtils";
import { buildOperationalTransactionsSheet } from "@/lib/reportUtils";
import { ExportMenuButton } from "../ExportMenuButton";
import { ReceiptVoucherModal } from "../ReceiptVoucherModal";
import { DeletionTicketModal } from "../DeletionTicketModal";
import { PhotoViewerModal } from "../PhotoViewerModal";

const QUICK_AMOUNTS = [
  20000, 50000, 75000, 100000, 250000, 500000, 1000000, 1500000,
];

const PHOTO_DESCRIPTIONS = [
  "Foto Nota / Kuitansi Pembelian",
  "Foto Fisik Barang yang Dibeli",
  "Bukti Struk Toko / Material",
  "Dokumentasi Kegiatan / Pekerjaan",
];

export function TransactionsView() {
  const {
    activeRole,
    activeProfile,
    transactions,
    citizens,
    selectedMonth,
    selectedYear,
    periodMode,
    addTransaction,
    updateTransaction,
    deleteTransactionDirect,
    submitDeletionTicket,
  } = useApp();

  const roleMeta = activeRole ? ROLE_META[activeRole] : null;
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | TransactionType>("ALL");

  // Modals state
  const [showForm, setShowForm] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [ticketTarget, setTicketTarget] = useState<Transaction | null>(null);
  const [photoPreview, setPhotoPreview] = useState<{
    url: string;
    fallbackUrl?: string | null;
    externalUrl?: string | null;
    title: string;
    desc?: string | null;
  } | null>(null);

  // Form fields
  const [type, setType] = useState<TransactionType>("PEMASUKAN");
  const [category, setCategory] = useState<TransactionCategory>("IURAN_WARGA");
  const [title, setTitle] = useState("");
  const [address, setAddress] = useState("");
  const [amount, setAmount] = useState("50000");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("TUNAI");
  const [citizenId, setCitizenId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [proofPhotoDataUrl, setProofPhotoDataUrl] = useState<string | null>(
    null
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const [proofPhotoDescription, setProofPhotoDescription] = useState<string>(
    PHOTO_DESCRIPTIONS[0]
  );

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

  const incomeTxList = periodOperational.filter((t) => t.type === "PEMASUKAN");
  const expenseTxList = periodOperational.filter(
    (t) => t.type === "PENGELUARAN"
  );
  const totalIn = incomeTxList.reduce((sum, t) => sum + t.amount, 0);
  const totalOut = expenseTxList.reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIn - totalOut;

  const q = search.trim().toLowerCase();
  const filtered = periodOperational
    .filter(
      (t) =>
        (filterType === "ALL" || t.type === filterType) &&
        (!q ||
          t.title.toLowerCase().includes(q) ||
          (t.citizenName ?? "").toLowerCase().includes(q) ||
          (t.address ?? "").toLowerCase().includes(q) ||
          (CATEGORY_META[t.category]?.title ?? "").toLowerCase().includes(q) ||
          t.receiptNumber.toLowerCase().includes(q))
    )
    .sort((a, b) => b.dateMillis - a.dateMillis);

  const categoriesForType = (
    Object.keys(CATEGORY_META) as TransactionCategory[]
  ).filter((k) => CATEGORY_META[k].type === type);

  const openAddModal = () => {
    setEditingTx(null);
    setType("PEMASUKAN");
    setCategory("IURAN_WARGA");
    setTitle("");
    setAddress("");
    setAmount("50000");
    setPaymentMethod("TUNAI");
    setCitizenId("");
    setNotes("");
    setProofPhotoDataUrl(null);
    setPhotoUploadError(null);
    setProofPhotoDescription(PHOTO_DESCRIPTIONS[0]);
    setShowForm(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setType(tx.type);
    setCategory(tx.category);
    setTitle(tx.title);
    setAddress(tx.address ?? "");
    setAmount(String(tx.amount));
    setPaymentMethod(tx.paymentMethod);
    setCitizenId(tx.citizenId ? String(tx.citizenId) : "");
    setNotes(tx.notes ?? "");
    setProofPhotoDataUrl(
      tx.proofPhotoCloudUrl ?? tx.proofPhotoDataUrl ?? tx.proofPhotoUri ?? null
    );
    setPhotoUploadError(null);
    setProofPhotoDescription(
      tx.proofPhotoDescription || PHOTO_DESCRIPTIONS[0]
    );
    setShowForm(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setPhotoUploadError(null);
    try {
      const { storageRef } = await uploadPhotoToFotoKas(file, "kas");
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
    const numAmount = Number(amount.replace(/\D/g, ""));
    if (!numAmount) return;

    const selectedCitizen =
      type === "PEMASUKAN"
        ? citizens.find((c) => String(c.id) === citizenId)
        : undefined;
    const effectiveTitle =
      title.trim() || CATEGORY_META[category]?.title || "Transaksi Kas";
    const effectiveAddress =
      address.trim() || selectedCitizen?.houseNumber || null;

    if (editingTx) {
      updateTransaction({
        ...editingTx,
        title: effectiveTitle,
        amount: numAmount,
        type,
        category,
        citizenId: selectedCitizen?.id ?? null,
        citizenName: selectedCitizen?.name ?? null,
        address: effectiveAddress,
        paymentMethod,
        notes: notes.trim(),
        proofPhotoDataUrl,
        proofPhotoCloudUrl: proofPhotoDataUrl,
        proofPhotoDescription: proofPhotoDataUrl ? proofPhotoDescription : null,
      });
    } else {
      const recMonth = getEffectiveRecordingMonth(
        selectedMonth,
        selectedYear,
        periodMode
      );
      addTransaction({
        title: effectiveTitle,
        amount: numAmount,
        type,
        category,
        citizenId: selectedCitizen?.id ?? null,
        citizenName: selectedCitizen?.name ?? null,
        address: effectiveAddress,
        month: recMonth,
        year: selectedYear,
        dateMillis: getDefaultDateForPeriod(recMonth, selectedYear),
        recordedBy: activeProfile?.name ?? "Bendahara RT",
        paymentMethod,
        isApprovedByKetua: true,
        notes: notes.trim(),
        proofPhotoDataUrl,
        proofPhotoCloudUrl: proofPhotoDataUrl,
        proofPhotoDescription: proofPhotoDataUrl ? proofPhotoDescription : null,
        isPettyCash: false,
      });
    }

    setShowForm(false);
    setEditingTx(null);
  };

  const handleDeleteClick = (tx: Transaction) => {
    if (roleMeta?.canDirectlyDelete) {
      if (confirm(`Hapus transaksi "${tx.title}" secara permanen?`)) {
        deleteTransactionDirect(tx.id);
      }
    } else if (roleMeta?.canSubmitDeletionTicket) {
      setTicketTarget(tx);
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary Balance Card (Style matching Kas Kecil) */}
      <div className="rounded-3xl bg-gradient-to-br from-[#134B70] to-[#266E54] p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-sky-100">
              Saldo Kas Operasional • {periodLabel}
            </p>
            <h2 className="text-3xl font-bold mt-1">{formatRupiah(balance)}</h2>
          </div>
          <Wallet className="w-8 h-8 text-[#86D3B6]" />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/15 text-xs">
          <div>
            <span className="text-emerald-200">
              Total Transaksi Masuk ({incomeTxList.length})
            </span>
            <p className="text-sm font-bold mt-0.5">{formatRupiah(totalIn)}</p>
          </div>
          <div>
            <span className="text-rose-200">
              Total Transaksi Keluar ({expenseTxList.length})
            </span>
            <p className="text-sm font-bold mt-0.5">{formatRupiah(totalOut)}</p>
          </div>
        </div>
      </div>

      {/* Action & Export Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        {roleMeta?.canRecordTransaction && (
          <button
            onClick={openAddModal}
            className="flex-1 min-w-[200px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] dark:bg-[#86D3B6] dark:text-[#003827] text-white text-sm font-semibold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Catat Transaksi Kas
          </button>
        )}
        <ExportMenuButton
          label="Ekspor Transaksi"
          filenameBase={`Transaksi_Kas_RT004_${periodLabel.replace(/\s+/g, "_")}`}
          getSheet={() => buildOperationalTransactionsSheet(filtered)}
        />
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari perihal, warga, alamat, atau no kwitansi..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0D10] text-sm focus:outline-none focus:ring-2 focus:ring-[#134B70] dark:focus:ring-[#86D3B6]"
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
              {
                id: "ALL",
                label: `Semua (${periodOperational.length})`,
              },
              {
                id: "PEMASUKAN",
                label: `Masuk (${incomeTxList.length})`,
              },
              {
                id: "PENGELUARAN",
                label: `Keluar (${expenseTxList.length})`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterType(f.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                filterType === f.id
                  ? "bg-[#134B70] text-white border-[#134B70] dark:bg-[#86D3B6] dark:text-[#003827] dark:border-[#86D3B6]"
                  : "bg-white dark:bg-[#0A0D10] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section Header: Daftar Mutasi */}
      <div className="flex items-center justify-between pt-1">
        <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
          Daftar Mutasi Kas Operasional
        </h3>
        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          {filtered.length} Mutasi
        </span>
      </div>

      {/* Mutation List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
            Tidak ada mutasi kas ditemukan pada periode ini.
          </div>
        ) : (
          filtered.map((tx) => {
            const isIn = tx.type === "PEMASUKAN";
            const photo = resolveTransactionPhoto(tx);
            const photoSrc = photo.displayUrl;

            return (
              <div
                key={tx.id}
                onClick={() => setReceiptTx(tx)}
                className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 hover:border-[#134B70]/50 dark:hover:border-[#86D3B6]/50 transition-colors overflow-hidden cursor-pointer"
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
                      <p className="font-bold text-sm text-slate-900 dark:text-white">
                        {tx.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                          {CATEGORY_META[tx.category]?.title}
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#E8F4F8] text-[#134B70] dark:bg-[#13384D] dark:text-[#86D3B6]">
                          {PAYMENT_METHOD_LABEL[tx.paymentMethod]}
                        </span>
                        {tx.receiptNumber && (
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                            {tx.receiptNumber}
                          </span>
                        )}
                      </div>
                      {tx.address && (
                        <p className="text-xs font-medium text-[#134B70] dark:text-[#86D3B6] flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>{tx.address}</span>
                        </p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDateId(tx.dateMillis)} • {tx.recordedBy}
                      </p>
                    </div>
                  </div>

                  {/* Nominal & Explicit Actions: Lihat, Edit, Hapus / Tiket */}
                  <div
                    className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-2 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span
                      className={`text-base font-extrabold tabular-nums ${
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
                              title: tx.title,
                              desc: tx.proofPhotoDescription,
                            })
                          }
                          title="Lihat Foto Bukti Transaksi"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 text-[#134B70] dark:text-sky-300 hover:bg-sky-100 cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Foto</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setReceiptTx(tx)}
                        title="Lihat Detail & Kwitansi"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5 text-[#134B70] dark:text-[#86D3B6]" />
                        <span>Detail</span>
                      </button>

                      {roleMeta?.canRecordTransaction && (
                        <button
                          type="button"
                          onClick={() => openEditModal(tx)}
                          title="Edit Transaksi"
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
                          title="Hapus Transaksi (Hak Ketua RT)"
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

                {/* Attached Photo Proof Strip (Matching Android TransactionCard) */}
                {photoSrc && (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setPhotoPreview({
                        url: photoSrc,
                        fallbackUrl: photo.fallbackUrl,
                        externalUrl: photo.externalUrl,
                        title: tx.title,
                        desc: tx.proofPhotoDescription,
                      });
                    }}
                    className="px-4 py-2 bg-slate-50 dark:bg-slate-900/70 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 hover:bg-slate-100 dark:hover:bg-slate-900"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={photoSrc}
                        alt="Thumbnail Nota"
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-lg object-cover border border-emerald-500/40 shrink-0 bg-white"
                      />
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                        {tx.proofPhotoDescription ||
                          "Foto Bukti Kuitansi / Barang"}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#134B70] dark:text-[#86D3B6] shrink-0">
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

      {/* Add / Edit Transaction Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white">
                {editingTx
                  ? "Edit Transaksi Kas RT"
                  : "Catat Transaksi Kas RT"}
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {(["PEMASUKAN", "PENGELUARAN"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setType(t);
                      setCategory(
                        t === "PEMASUKAN"
                          ? "IURAN_WARGA"
                          : "PEMELIHARAAN_FASUM"
                      );
                    }}
                    className={`py-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      type === t
                        ? t === "PEMASUKAN"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-red-600 text-white border-red-600"
                        : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {t === "PEMASUKAN" ? "Pemasukan / Iuran" : "Pengeluaran"}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nominal (Rp)
                </label>
                <input
                  required
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                  placeholder="50000"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold"
                />
                <div className="flex gap-1.5 overflow-x-auto pt-2 pb-0.5">
                  {QUICK_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAmount(String(amt))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border whitespace-nowrap cursor-pointer ${
                        amount === String(amt)
                          ? "bg-[#134B70] text-white border-[#134B70] dark:bg-[#86D3B6] dark:text-[#003827]"
                          : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900"
                      }`}
                    >
                      {formatRupiah(amt)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Kategori Transaksi
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as TransactionCategory)
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {categoriesForType.map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_META[cat].title}
                    </option>
                  ))}
                </select>
              </div>

              {type === "PEMASUKAN" && (
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Warga / Pelaku Usaha Pembayar (Opsional)
                  </label>
                  <select
                    value={citizenId}
                    onChange={(e) => {
                      setCitizenId(e.target.value);
                      const c = citizens.find(
                        (item) => String(item.id) === e.target.value
                      );
                      if (c) {
                        if (!editingTx) {
                          setTitle(`Iuran - ${c.name}`);
                          setAmount(String(c.monthlyFee));
                        }
                        setAddress(c.houseNumber);
                      }
                    }}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="">
                      -- Umum / Donasi Bebas / Kas Awal --
                    </option>
                    {citizens.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.houseNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Alamat (Opsional)
                  </label>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Contoh: Jl. Jati Raya No. 04"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Metode Pembayaran
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentMethod)
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {(Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]).map(
                      (m) => (
                        <option key={m} value={m}>
                          {PAYMENT_METHOD_LABEL[m]}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Keterangan (Default: {CATEGORY_META[category]?.title})
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    type === "PEMASUKAN"
                      ? "Contoh: Iuran Warga (Opsional)"
                      : "Contoh: Beli Lampu Jalan & Kabel (Opsional)"
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Foto Kuitansi / Barang (Opsional)
                </label>
                <div className="flex gap-1.5 overflow-x-auto pb-1.5">
                  {PHOTO_DESCRIPTIONS.map((desc) => (
                    <button
                      key={desc}
                      type="button"
                      onClick={() => setProofPhotoDescription(desc)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] border whitespace-nowrap cursor-pointer ${
                        proofPhotoDescription === desc
                          ? "bg-red-50 border-red-400 text-red-700 dark:bg-red-950/40 dark:text-red-300 font-semibold"
                          : "border-slate-200 dark:border-slate-800 text-slate-500"
                      }`}
                    >
                      {desc}
                    </button>
                  ))}
                </div>
                {proofPhotoDataUrl ? (
                  <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <img
                      src={formatPhotoDisplayUrl(proofPhotoDataUrl) ?? proofPhotoDataUrl}
                      alt="Preview Nota"
                      className="w-full max-h-40 object-contain rounded-lg bg-slate-50 dark:bg-slate-900"
                    />
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-semibold text-[#134B70] dark:text-[#86D3B6] hover:underline cursor-pointer">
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
                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 cursor-pointer text-xs text-slate-500 hover:border-[#134B70]">
                    <ImageIcon className="w-4 h-4" />
                    <span>
                      {uploadingPhoto
                        ? "Mengunggah foto ke bucket foto-kas..."
                        : "Pilih gambar bukti nota / kamera..."}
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
                  Catatan Tambahan / Nomor Nota (Opsional)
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
                  onClick={() => setShowForm(false)}
                  className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploadingPhoto}
                  className="flex-1 py-3 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] dark:bg-[#86D3B6] dark:text-[#003827] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
                >
                  {uploadingPhoto
                    ? "Mengunggah Foto..."
                    : editingTx
                    ? "Simpan Perubahan"
                    : "Simpan Transaksi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Kwitansi & Detail Transaksi Modal */}
      <ReceiptVoucherModal
        transaction={receiptTx}
        onEdit={roleMeta?.canRecordTransaction ? openEditModal : null}
        onClose={() => setReceiptTx(null)}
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

      {/* Request Deletion Ticket Modal */}
      <DeletionTicketModal
        isOpen={Boolean(ticketTarget)}
        targetTitle={ticketTarget?.title ?? ""}
        targetAmount={ticketTarget?.amount ?? 0}
        targetLabel="transaksi kas"
        onClose={() => setTicketTarget(null)}
        onSubmit={(reason) => {
          if (!ticketTarget) return;
          submitDeletionTicket({
            targetType: "TRANSACTION",
            targetId: ticketTarget.id,
            targetSyncId: ticketTarget.syncId,
            targetTitle: ticketTarget.title,
            targetAmount: ticketTarget.amount,
            targetDateMillis: ticketTarget.dateMillis,
            reason,
          });
          setTicketTarget(null);
          alert("Tiket penghapusan berhasil dikirim ke Ketua RT.");
        }}
      />
    </div>
  );
}
