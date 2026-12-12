"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  Printer,
  Share2,
  X,
  ZoomIn,
} from "lucide-react";
import {
  CATEGORY_META,
  PAYMENT_METHOD_LABEL,
  Transaction,
} from "@/types/models";
import { formatDateId, formatRupiah } from "@/lib/format";
import { resolveTransactionPhoto } from "@/lib/photoUtils";
import { PhotoViewerModal } from "./PhotoViewerModal";

interface ReceiptVoucherModalProps {
  transaction: Transaction | null;
  onEdit?: ((tx: Transaction) => void) | null;
  onClose: () => void;
}

export function ReceiptVoucherModal({
  transaction,
  onEdit,
  onClose,
}: ReceiptVoucherModalProps) {
  const [copied, setCopied] = useState(false);
  const [zoomPhoto, setZoomPhoto] = useState(false);

  const photo = resolveTransactionPhoto(transaction);
  const [thumbSrc, setThumbSrc] = useState<string | null>(photo.displayUrl);
  const [thumbFailed, setThumbFailed] = useState(false);

  useEffect(() => {
    const resolved = resolveTransactionPhoto(transaction);
    setThumbSrc(resolved.displayUrl);
    setThumbFailed(false);
  }, [transaction]);

  if (!transaction) return null;

  const isPetty = transaction.isPettyCash;
  const isIn = transaction.type === "PEMASUKAN";
  const docNumber = isPetty
    ? transaction.bpkkNumber || transaction.receiptNumber || "-"
    : transaction.receiptNumber || "-";
  const categoryTitle =
    CATEGORY_META[transaction.category]?.title ?? transaction.category;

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
      ...(photo.externalUrl ? [`Bukti Foto  : ${photo.externalUrl}`] : []),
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
                      ? "Detail Top Up Kas Kecil"
                      : "Detail Voucher Kas Kecil (BPKK)"
                    : "Detail Transaksi & Kwitansi"}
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
              <span className="font-medium">
                {formatDateId(transaction.dateMillis)}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">
                {partyLabel}
              </span>
              <span className="font-semibold text-right">{partyValue}</span>
            </div>
            {transaction.address && (
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">
                  Alamat
                </span>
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
              <span className="font-semibold text-right">
                {transaction.title}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">
                Metode Bayar
              </span>
              <span>{PAYMENT_METHOD_LABEL[transaction.paymentMethod]}</span>
            </div>
            {transaction.notes && (
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">
                  Catatan
                </span>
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

            {/* Thumbnail & Lihat Foto Bukti Transaksi Section */}
            <div className="pt-2">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#266E54] dark:text-[#86D3B6]" />
                <span>Foto Bukti Transaksi / Nota</span>
              </p>

              {photo.displayUrl ? (
                <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 space-y-2.5">
                  <div className="flex items-center gap-3">
                    {!thumbFailed && thumbSrc ? (
                      <img
                        src={thumbSrc}
                        alt="Thumbnail Bukti Transaksi"
                        referrerPolicy="no-referrer"
                        onClick={() => setZoomPhoto(true)}
                        onError={() => {
                          if (
                            photo.fallbackUrl &&
                            thumbSrc !== photo.fallbackUrl
                          ) {
                            setThumbSrc(photo.fallbackUrl);
                          } else {
                            setThumbFailed(true);
                          }
                        }}
                        className="w-20 h-20 rounded-xl object-cover border border-emerald-500/40 bg-white dark:bg-slate-950 shrink-0 cursor-pointer hover:opacity-90"
                      />
                    ) : (
                      <div
                        onClick={() => setZoomPhoto(true)}
                        className="w-20 h-20 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <ImageIcon className="w-7 h-7 text-slate-400" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {transaction.proofPhotoDescription ||
                          "Foto Nota / Kuitansi / Bukti Barang"}
                      </p>
                      <div className="flex flex-wrap gap-1.5 no-print">
                        <button
                          type="button"
                          onClick={() => setZoomPhoto(true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#134B70] hover:bg-[#0e3a57] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>Lihat Foto Penuh</span>
                        </button>
                        {photo.externalUrl && (
                          <a
                            href={photo.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Google Drive</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 flex items-center justify-between gap-2">
                  <span>Belum ada foto bukti terlampir.</span>
                  {onEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = transaction;
                        onClose();
                        onEdit(target);
                      }}
                      className="text-[#266E54] dark:text-[#86D3B6] font-bold hover:underline no-print cursor-pointer"
                    >
                      + Lampirkan Foto
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-2 pt-3 no-print">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => {
                    const target = transaction;
                    onClose();
                    onEdit(target);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[#266E54] dark:text-[#86D3B6] font-bold text-xs cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyWa}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#266E54] hover:bg-[#1e5843] text-white font-semibold text-xs cursor-pointer"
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
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] text-white font-semibold text-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak / PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      <PhotoViewerModal
        photoUrl={zoomPhoto ? photo.displayUrl : null}
        fallbackUrl={photo.fallbackUrl}
        externalUrl={photo.externalUrl}
        title={`${docNumber} • ${transaction.title}`}
        description={transaction.proofPhotoDescription}
        onClose={() => setZoomPhoto(false)}
      />
    </>
  );
}
