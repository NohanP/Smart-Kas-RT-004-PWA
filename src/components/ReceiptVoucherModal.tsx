"use client";

import React, { useState } from "react";
import { Check, Printer, Share2, X, ZoomIn } from "lucide-react";
import {
  CATEGORY_META,
  PAYMENT_METHOD_LABEL,
  Transaction,
} from "@/types/models";
import { formatDateId, formatRupiah } from "@/lib/format";
import { PhotoViewerModal } from "./PhotoViewerModal";

interface ReceiptVoucherModalProps {
  transaction: Transaction | null;
  onClose: () => void;
}

export function ReceiptVoucherModal({
  transaction,
  onClose,
}: ReceiptVoucherModalProps) {
  const [copied, setCopied] = useState(false);
  const [zoomPhoto, setZoomPhoto] = useState(false);

  if (!transaction) return null;

  const isPetty = transaction.isPettyCash;
  const isIn = transaction.type === "PEMASUKAN";
  const docNumber = isPetty
    ? transaction.bpkkNumber || transaction.receiptNumber || "-"
    : transaction.receiptNumber || "-";
  const categoryTitle =
    CATEGORY_META[transaction.category]?.title ?? transaction.category;
  const photoSrc =
    transaction.proofPhotoDataUrl || transaction.proofPhotoCloudUrl || null;

  const partyLabel = isPetty
    ? isIn
      ? "Sumber Dana"
      : "Dibayarkan Kepada"
    : isIn
    ? "Diterima Dari"
    : "Penerima / Keperluan";

  const partyValue = isPetty
    ? transaction.recipientPerson ||
      (isIn ? "Kas Operasional / Bank RT" : "Operasional RT")
    : transaction.citizenName || "Umum / Operasional RT 004";

  const handleCopyWa = async () => {
    const headerTitle = isPetty
      ? isIn
        ? "*BUKTI TOP UP KAS KECIL (BPKK) RT 004 / RW 08*"
        : "*VOUCHER PENGELUARAN KAS KECIL (BPKK) RT 004 / RW 08*"
      : "*BUKTI KWITANSI RESMI RT 004 / RW 08*";

    const lines = [
      headerTitle,
      `Kel. Jati, Kec. Pulogadung, Jakarta Timur`,
      `----------------------------------------`,
      `No. Bukti   : ${docNumber}`,
      `Tanggal     : ${formatDateId(transaction.dateMillis)}`,
      `${partyLabel} : ${partyValue}`,
      ...(transaction.address ? [`Alamat      : ${transaction.address}`] : []),
      `Kategori    : ${categoryTitle}`,
      `Uraian      : ${transaction.title}`,
      `Metode      : ${PAYMENT_METHOD_LABEL[transaction.paymentMethod]}`,
      `Nominal     : *${formatRupiah(transaction.amount)}*`,
      ...(transaction.notes ? [`Catatan     : ${transaction.notes}`] : []),
      `Dicatat oleh: ${transaction.recordedBy}`,
    ];

    await navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Letterhead Header */}
          <div
            className={`p-5 text-white flex items-center justify-between gap-3 ${
              isPetty
                ? "bg-gradient-to-br from-[#266E54] to-[#134B70]"
                : "bg-[#134B70]"
            }`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src="/logo-rt004.webp"
                alt="Logo RT 004"
                className="w-13 h-13 rounded-2xl object-contain bg-[#C8ECE6] p-0.5 border border-white/30 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-widest text-[#86D3B6] font-bold">
                  {isPetty
                    ? isIn
                      ? "Bukti Top Up Kas Kecil"
                      : "Voucher Kas Kecil (BPKK)"
                    : "Kwitansi Resmi RT 004 / RW 08"}
                </p>
                <h3 className="font-bold text-base leading-tight mt-0.5">
                  Rukun Tetangga 004 / RW 08
                </h3>
                <p className="text-[11px] text-sky-100 truncate">
                  Kel. Jati, Pulogadung, Jakarta Timur
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/15 text-white/80 no-print cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Details */}
          <div className="p-5 space-y-2.5 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">
                {isPetty ? "No. Bukti BPKK" : "No. Kwitansi"}
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {docNumber}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">
                Tanggal Transaksi
              </span>
              <span className="font-medium">{formatDateId(transaction.dateMillis)}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">
                {partyLabel}
              </span>
              <span className="font-semibold text-right">{partyValue}</span>
            </div>
            {transaction.address && (
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">Alamat</span>
                <span className="text-right">{transaction.address}</span>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">
                {isPetty ? "Pos Beban" : "Kategori"}
              </span>
              <span className="text-right font-medium">{categoryTitle}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">
                Uraian / Keperluan
              </span>
              <span className="font-semibold text-right">{transaction.title}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">
                Metode Bayar
              </span>
              <span>{PAYMENT_METHOD_LABEL[transaction.paymentMethod]}</span>
            </div>
            {transaction.notes && (
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">Catatan</span>
                <span className="text-right text-xs text-slate-600 dark:text-slate-300">
                  {transaction.notes}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">
                Dicatat Oleh
              </span>
              <span className="text-right text-xs font-medium">
                {transaction.recordedBy}
              </span>
            </div>

            {/* Highlighted Nominal Box */}
            <div
              className={`mt-3 p-3.5 rounded-2xl border text-center ${
                isIn
                  ? "bg-emerald-50/80 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/60"
                  : "bg-red-50/80 border-red-200 dark:bg-red-950/30 dark:border-red-800/60"
              }`}
            >
              <p
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  isIn
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-red-700 dark:text-red-400"
                }`}
              >
                {isPetty
                  ? isIn
                    ? "Jumlah Top Up Kas Kecil"
                    : "Jumlah Pengeluaran Kas Kecil"
                  : isIn
                  ? "Total Penerimaan Kas"
                  : "Total Pengeluaran Kas"}
              </p>
              <p
                className={`text-2xl font-extrabold mt-0.5 tabular-nums ${
                  isIn
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-red-700 dark:text-red-400"
                }`}
              >
                {formatRupiah(transaction.amount)}
              </p>
            </div>

            {/* Proof Photo Preview */}
            {photoSrc && (
              <div className="pt-2">
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {transaction.proofPhotoDescription ||
                      "Lampiran Bukti Nota / Barang"}
                  </p>
                  <button
                    type="button"
                    onClick={() => setZoomPhoto(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#134B70] dark:text-[#86D3B6] hover:underline no-print cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    Perbesar
                  </button>
                </div>
                <img
                  src={photoSrc}
                  alt="Bukti Nota"
                  onClick={() => setZoomPhoto(true)}
                  className="w-full max-h-48 object-contain rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 cursor-pointer"
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-3 no-print">
              <button
                type="button"
                onClick={handleCopyWa}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#266E54] hover:bg-[#1e5843] text-white font-semibold text-xs cursor-pointer"
              >
                {copied ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                {copied ? "Tersalin!" : "Salin WA"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] text-white font-semibold text-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak / PDF
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>

      <PhotoViewerModal
        photoUrl={zoomPhoto ? photoSrc : null}
        title={`${docNumber} • ${transaction.title}`}
        description={transaction.proofPhotoDescription}
        onClose={() => setZoomPhoto(false)}
      />
    </>
  );
}
