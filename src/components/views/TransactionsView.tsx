"use client";

import React, { useState } from "react";
import {
  Plus,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  Receipt,
  Trash2,
  Ticket,
  Image as ImageIcon,
  X,
  Printer,
  Wallet,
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
    deleteTransactionDirect,
    submitDeletionTicket,
  } = useApp();

  const roleMeta = activeRole ? ROLE_META[activeRole] : null;
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | TransactionType>("ALL");
  const [showAdd, setShowAdd] = useState(false);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [ticketTarget, setTicketTarget] = useState<Transaction | null>(null);
  const [ticketReason, setTicketReason] = useState("");

  // Form state
  const [type, setType] = useState<TransactionType>("PEMASUKAN");
  const [category, setCategory] = useState<TransactionCategory>("IURAN_WARGA");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("TUNAI");
  const [citizenId, setCitizenId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [proofPhotoDataUrl, setProofPhotoDataUrl] = useState<string | null>(null);

  const periodLabel = formatPeriodLabel(selectedMonth, selectedYear, periodMode);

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

  const filtered = periodOperational
    .filter(
      (t) =>
        (filterType === "ALL" || t.type === filterType) &&
        (t.title.toLowerCase().includes(search.toLowerCase()) ||
          (t.citizenName ?? "").toLowerCase().includes(search.toLowerCase()) ||
          t.receiptNumber.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => b.dateMillis - a.dateMillis);

  const categoriesForType = (
    Object.keys(CATEGORY_META) as TransactionCategory[]
  ).filter((k) => CATEGORY_META[k].type === type);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setProofPhotoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount.replace(/\D/g, ""));
    if (!title.trim() || !numAmount) return;

    const selectedCitizen = citizens.find((c) => String(c.id) === citizenId);
    const recMonth = getEffectiveRecordingMonth(
      selectedMonth,
      selectedYear,
      periodMode
    );
    addTransaction({
      title: title.trim(),
      amount: numAmount,
      type,
      category,
      citizenId: selectedCitizen?.id ?? null,
      citizenName: selectedCitizen?.name ?? null,
      address: selectedCitizen?.houseNumber ?? null,
      month: recMonth,
      year: selectedYear,
      dateMillis: getDefaultDateForPeriod(recMonth, selectedYear),
      recordedBy: activeProfile?.name ?? "Bendahara RT",
      paymentMethod,
      isApprovedByKetua: true,
      notes: notes.trim(),
      proofPhotoDataUrl,
      isPettyCash: false,
    });

    setTitle("");
    setAmount("");
    setNotes("");
    setCitizenId("");
    setProofPhotoDataUrl(null);
    setShowAdd(false);
  };

  const handleDeleteClick = (tx: Transaction) => {
    if (roleMeta?.canDirectlyDelete) {
      if (confirm(`Hapus transaksi "${tx.title}" secara permanen?`)) {
        deleteTransactionDirect(tx.id);
      }
    } else if (roleMeta?.canSubmitDeletionTicket) {
      setTicketTarget(tx);
      setTicketReason("");
    }
  };

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketTarget || !ticketReason.trim()) return;
    submitDeletionTicket({
      targetType: "TRANSACTION",
      targetId: ticketTarget.id,
      targetSyncId: ticketTarget.syncId,
      targetTitle: ticketTarget.title,
      targetAmount: ticketTarget.amount,
      targetDateMillis: ticketTarget.dateMillis,
      reason: ticketReason.trim(),
    });
    setTicketTarget(null);
    setTicketReason("");
    alert("Tiket penghapusan berhasil dikirim ke Ketua RT.");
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

      {/* Action Button (matching Kas Kecil layout) */}
      {roleMeta?.canRecordTransaction && (
        <button
          onClick={() => setShowAdd(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] dark:bg-[#86D3B6] dark:text-[#003827] text-white text-sm font-semibold shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Catat Transaksi Kas Operasional
        </button>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, warga, atau nomor kuitansi..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0D10] text-sm focus:outline-none focus:ring-2 focus:ring-[#134B70] dark:focus:ring-[#86D3B6]"
          />
        </div>
        <div className="flex gap-1.5">
          {(["ALL", "PEMASUKAN", "PENGELUARAN"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilterType(f)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                filterType === f
                  ? "bg-[#134B70] text-white border-[#134B70] dark:bg-[#86D3B6] dark:text-[#003827] dark:border-[#86D3B6]"
                  : "bg-white dark:bg-[#0A0D10] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
              }`}
            >
              {f === "ALL" ? "Semua" : f === "PEMASUKAN" ? "Masuk" : "Keluar"}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
            Tidak ada transaksi ditemukan pada periode ini.
          </div>
        ) : (
          filtered.map((tx) => {
            const isIn = tx.type === "PEMASUKAN";
            return (
              <div
                key={tx.id}
                className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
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
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 dark:text-white">
                      {tx.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {CATEGORY_META[tx.category]?.title} •{" "}
                      {PAYMENT_METHOD_LABEL[tx.paymentMethod]} •{" "}
                      {formatDateId(tx.dateMillis)}
                    </p>
                    {tx.receiptNumber && (
                      <span className="inline-block mt-1 text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
                        {tx.receiptNumber}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                  <span
                    className={`text-base font-bold ${
                      isIn
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {isIn ? "+" : "-"}
                    {formatRupiah(tx.amount)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setReceiptTx(tx)}
                      title="Lihat / Cetak Kuitansi"
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Receipt className="w-4 h-4" />
                    </button>
                    {(roleMeta?.canDirectlyDelete ||
                      roleMeta?.canSubmitDeletionTicket) && (
                      <button
                        onClick={() => handleDeleteClick(tx)}
                        title={
                          roleMeta.canDirectlyDelete
                            ? "Hapus Transaksi"
                            : "Ajukan Tiket Hapus"
                        }
                        className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        {roleMeta.canDirectlyDelete ? (
                          <Trash2 className="w-4 h-4" />
                        ) : (
                          <Ticket className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Transaction Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white">
                Catat Transaksi Kas
              </h3>
              <button
                onClick={() => setShowAdd(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {(["PEMASUKAN", "PENGELUARAN"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setType(t);
                      setCategory(
                        t === "PEMASUKAN" ? "IURAN_WARGA" : "GAJI_KEBERSIHAN"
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
                <label className="block text-xs font-semibold mb-1">Kategori</label>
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
                    Warga / Pelaku Usaha (Opsional)
                  </label>
                  <select
                    value={citizenId}
                    onChange={(e) => {
                      setCitizenId(e.target.value);
                      const c = citizens.find(
                        (item) => String(item.id) === e.target.value
                      );
                      if (c) {
                        setTitle(`Iuran - ${c.name}`);
                        setAmount(String(c.monthlyFee));
                      }
                    }}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="">-- Pilih Warga --</option>
                    {citizens.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.houseNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Judul / Keterangan Transaksi
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Iuran Warga - Budi Santoso"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Metode Bayar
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
                  Foto Bukti / Nota (Opsional)
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 cursor-pointer text-xs text-slate-500">
                  <ImageIcon className="w-4 h-4" />
                  <span>
                    {proofPhotoDataUrl
                      ? "Foto nota terlampir (klik untuk ganti)"
                      : "Pilih gambar bukti nota..."}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Catatan</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] dark:bg-[#86D3B6] dark:text-[#003827] text-white font-semibold text-sm cursor-pointer"
              >
                Simpan Transaksi
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Kuitansi Modal */}
      {receiptTx && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="bg-[#134B70] text-white p-5 flex items-center gap-3.5">
              <img
                src="/logo-rt004.webp"
                alt="Logo RT 004"
                className="w-14 h-14 rounded-2xl object-contain bg-[#C8ECE6] p-0.5 border border-white/30 shrink-0"
              />
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#86D3B6] font-semibold">
                  Kuitansi Resmi RT 004 / RW 08
                </p>
                <h3 className="font-bold text-lg leading-tight mt-0.5">Kas Pintar RT004/08</h3>
                <p className="text-xs text-sky-100">
                  Kel. Jati, Pulogadung, Jakarta Timur
                </p>
              </div>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">No. Kuitansi</span>
                <span className="font-mono font-semibold">
                  {receiptTx.receiptNumber || "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal</span>
                <span>{formatDateId(receiptTx.dateMillis)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Keterangan</span>
                <span className="font-semibold text-right">{receiptTx.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Metode</span>
                <span>{PAYMENT_METHOD_LABEL[receiptTx.paymentMethod]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dicatat oleh</span>
                <span>{receiptTx.recordedBy}</span>
              </div>
              <div className="pt-3 border-t border-dashed border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <span className="font-semibold">Total Nominal</span>
                <span className="text-xl font-bold text-[#134B70] dark:text-[#86D3B6]">
                  {formatRupiah(receiptTx.amount)}
                </span>
              </div>
              {receiptTx.proofPhotoDataUrl && (
                <div className="pt-2">
                  <p className="text-xs text-slate-500 mb-1">Bukti Nota:</p>
                  <img
                    src={receiptTx.proofPhotoDataUrl}
                    alt="Bukti Nota"
                    className="w-full max-h-48 object-contain rounded-xl border border-slate-200 dark:border-slate-700"
                  />
                </div>
              )}
              <div className="flex gap-2 pt-3 no-print">
                <button
                  onClick={() => window.print()}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#134B70] text-white font-semibold text-xs cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Cetak / PDF
                </button>
                <button
                  onClick={() => setReceiptTx(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Request Deletion Ticket Modal */}
      {ticketTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white">
              Ajukan Tiket Penghapusan Data
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Demi tata kelola audit, penghapusan transaksi{" "}
              <strong>{ticketTarget.title}</strong> ({formatRupiah(ticketTarget.amount)})
              memerlukan persetujuan Ketua RT.
            </p>
            <form onSubmit={handleSubmitTicket} className="space-y-3">
              <textarea
                required
                rows={3}
                value={ticketReason}
                onChange={(e) => setTicketReason(e.target.value)}
                placeholder="Tuliskan alasan penghapusan (misal: salah nominal / input ganda)..."
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm cursor-pointer"
                >
                  Kirim Tiket ke Ketua RT
                </button>
                <button
                  type="button"
                  onClick={() => setTicketTarget(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
