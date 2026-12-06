"use client";

import React, { useState } from "react";
import {
  Plus,
  Coins,
  ArrowDownLeft,
  ArrowUpRight,
  Trash2,
  Ticket,
  Image as ImageIcon,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { CATEGORY_META, ROLE_META, Transaction, TransactionCategory } from "@/types/models";
import {
  formatDateId,
  formatPeriodLabel,
  formatRupiah,
  getDefaultDateForPeriod,
  getEffectiveRecordingMonth,
} from "@/lib/format";

export function PettyCashView() {
  const {
    activeRole,
    activeProfile,
    transactions,
    selectedMonth,
    selectedYear,
    periodMode,
    addTransaction,
    deleteTransactionDirect,
    submitDeletionTicket,
  } = useApp();

  const roleMeta = activeRole ? ROLE_META[activeRole] : null;
  const [modalMode, setModalMode] = useState<"TOPUP" | "EXPENSE" | null>(null);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<TransactionCategory>("OPERASIONAL_ATK");
  const [recipient, setRecipient] = useState("");
  const [notes, setNotes] = useState("");
  const [proofPhotoDataUrl, setProofPhotoDataUrl] = useState<string | null>(null);

  const periodLabel = formatPeriodLabel(selectedMonth, selectedYear, periodMode);

  const pettyList = transactions
    .filter(
      (t) =>
        t.isPettyCash &&
        t.year === selectedYear &&
        (periodMode === "YEARLY" || t.month === selectedMonth)
    )
    .sort((a, b) => b.dateMillis - a.dateMillis);

  const totalIn = pettyList
    .filter((t) => t.type === "PEMASUKAN")
    .reduce((s, t) => s + t.amount, 0);
  const totalOut = pettyList
    .filter((t) => t.type === "PENGELUARAN")
    .reduce((s, t) => s + t.amount, 0);
  const balance = totalIn - totalOut;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setProofPhotoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount.replace(/\D/g, ""));
    if (!num) return;

    const isTopUp = modalMode === "TOPUP";
    const recMonth = getEffectiveRecordingMonth(
      selectedMonth,
      selectedYear,
      periodMode
    );
    addTransaction({
      title: isTopUp ? title.trim() || "Pengisian Kas Kecil (Top Up)" : title.trim(),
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
      recipientPerson: recipient.trim() || null,
      proofPhotoDataUrl: isTopUp ? null : proofPhotoDataUrl,
    });

    setTitle("");
    setAmount("");
    setRecipient("");
    setNotes("");
    setProofPhotoDataUrl(null);
    setModalMode(null);
  };

  const handleDelete = (tx: Transaction) => {
    if (roleMeta?.canDirectlyDelete) {
      if (confirm(`Hapus mutasi kas kecil "${tx.title}"?`)) {
        deleteTransactionDirect(tx.id);
      }
    } else if (roleMeta?.canSubmitDeletionTicket) {
      const reason = prompt(`Alasan pengajuan tiket hapus untuk "${tx.title}":`);
      if (reason && reason.trim()) {
        submitDeletionTicket({
          targetType: "PETTY_CASH",
          targetId: tx.id,
          targetSyncId: tx.syncId,
          targetTitle: tx.title,
          targetAmount: tx.amount,
          targetDateMillis: tx.dateMillis,
          reason: reason.trim(),
        });
        alert("Tiket penghapusan Kas Kecil berhasil dikirim ke Ketua RT.");
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-[#266E54] to-[#134B70] p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-100">
              Saldo Kas Kecil (BPKK) • {periodLabel}
            </p>
            <h2 className="text-3xl font-bold mt-1">{formatRupiah(balance)}</h2>
          </div>
          <Coins className="w-8 h-8 text-[#86D3B6]" />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/15 text-xs">
          <div>
            <span className="text-emerald-200">Total Top Up</span>
            <p className="text-sm font-bold mt-0.5">{formatRupiah(totalIn)}</p>
          </div>
          <div>
            <span className="text-rose-200">Total Pengeluaran</span>
            <p className="text-sm font-bold mt-0.5">{formatRupiah(totalOut)}</p>
          </div>
        </div>
      </div>

      {roleMeta?.canRecordTransaction && (
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setModalMode("TOPUP")}
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Top Up Kas Kecil
          </button>
          <button
            onClick={() => setModalMode("EXPENSE")}
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] text-white text-sm font-semibold cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4" />
            Catat Pengeluaran BPKK
          </button>
        </div>
      )}

      <div className="space-y-2.5">
        {pettyList.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
            Belum ada mutasi kas kecil di periode ini.
          </div>
        ) : (
          pettyList.map((tx) => {
            const isIn = tx.type === "PEMASUKAN";
            return (
              <div
                key={tx.id}
                className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-xl ${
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
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {tx.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {tx.bpkkNumber} • {formatDateId(tx.dateMillis)}
                      {tx.recipientPerson ? ` • Penerima: ${tx.recipientPerson}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm font-bold whitespace-nowrap ${
                      isIn ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {isIn ? "+" : "-"}
                    {formatRupiah(tx.amount)}
                  </span>
                  {(roleMeta?.canDirectlyDelete ||
                    roleMeta?.canSubmitDeletionTicket) && (
                    <button
                      onClick={() => handleDelete(tx)}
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
            );
          })
        )}
      </div>

      {modalMode && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">
                {modalMode === "TOPUP"
                  ? "Top Up Kas Kecil"
                  : "Catat Pengeluaran Kas Kecil (BPKK)"}
              </h3>
              <button
                onClick={() => setModalMode(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Keterangan
                </label>
                <input
                  required={modalMode === "EXPENSE"}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    modalMode === "TOPUP"
                      ? "Pengisian Kas Kecil (Top Up)"
                      : "Contoh: Pembelian ATK / Fotokopi"
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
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
                  placeholder="100000"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              {modalMode === "EXPENSE" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Kategori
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
                      Penerima / Toko
                    </label>
                    <input
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      placeholder="Nama penerima / toko"
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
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
                </>
              )}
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
                className="w-full py-3 rounded-xl bg-[#134B70] text-white font-semibold text-sm cursor-pointer"
              >
                Simpan
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
