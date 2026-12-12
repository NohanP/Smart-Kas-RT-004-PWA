"use client";

import React, { useState } from "react";
import { Ticket, X } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface DeletionTicketModalProps {
  isOpen: boolean;
  targetTitle: string;
  targetAmount: number;
  targetLabel?: string;
  onSubmit: (reason: string) => void;
  onClose: () => void;
}

const QUICK_REASONS = [
  "Salah input nominal transaksi",
  "Data tercatat ganda (dobel input)",
  "Salah pilih kategori / nama warga",
  "Pembatalan transaksi / koreksi nota",
];

export function DeletionTicketModal({
  isOpen,
  targetTitle,
  targetAmount,
  targetLabel = "transaksi",
  onSubmit,
  onClose,
}: DeletionTicketModalProps) {
  const [reason, setReason] = useState("");

  if (!isOpen) return null;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onSubmit(reason.trim());
    setReason("");
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                Ajukan Tiket Penghapusan Data
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Memerlukan verifikasi & persetujuan Ketua RT 004
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 text-xs text-slate-700 dark:text-slate-300">
          Penghapusan {targetLabel} <strong>{targetTitle}</strong> (
          <span className="font-bold">{formatRupiah(targetAmount)}</span>) akan
          dicatat ke dalam Audit Trail dan menunggu keputusan Ketua RT.
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-3">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Pilih Cepat Alasan:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                    reason === r
                      ? "bg-amber-100 border-amber-500 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 font-semibold"
                      : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Alasan Penghapusan (Wajib)
            </label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tuliskan alasan penghapusan secara jelas untuk ditinjau Ketua RT..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs cursor-pointer"
            >
              Kirim Tiket ke Ketua RT
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
