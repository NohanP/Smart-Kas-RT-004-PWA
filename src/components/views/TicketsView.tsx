"use client";

import React, { useState } from "react";
import { CheckCircle2, XCircle, Clock, Search, X } from "lucide-react";
import { useApp } from "@/lib/store";
import { ROLE_META, TICKET_STATUS_META, TicketStatus } from "@/types/models";
import { formatDateTimeId, formatRupiah } from "@/lib/format";

export function TicketsView() {
  const { activeRole, tickets, approveTicket, rejectTicket } = useApp();
  const roleMeta = activeRole ? ROLE_META[activeRole] : null;
  const [filter, setFilter] = useState<"ALL" | TicketStatus>("ALL");
  const [search, setSearch] = useState("");

  const q = search.trim().toLowerCase();
  const filtered = tickets
    .filter(
      (t) =>
        (filter === "ALL" || t.status === filter) &&
        (!q ||
          t.ticketId.toLowerCase().includes(q) ||
          t.targetTitle.toLowerCase().includes(q) ||
          t.reason.toLowerCase().includes(q) ||
          t.requestedBy.toLowerCase().includes(q))
    )
    .sort((a, b) => b.requestedAtMillis - a.requestedAtMillis);

  const handleApprove = (id: number, title: string) => {
    if (
      confirm(
        `Setujui tiket ini? Data "${title}" akan dihapus secara permanen.`
      )
    ) {
      approveTicket(id, "Disetujui oleh Ketua RT");
    }
  };

  const handleReject = (id: number) => {
    const notes = prompt("Masukkan catatan penolakan untuk Bendahara/Sekretaris:");
    if (notes !== null) {
      rejectTicket(id, notes.trim() || "Ditolak oleh Ketua RT");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Tiket Penghapusan Data (Audit Trail)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tata kelola penghapusan data: Bendahara mengajukan tiket, Ketua RT meninjau & memutuskan.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari ID tiket, judul data, alasan, atau nama pengaju..."
            className="w-full pl-10 pr-9 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0D10] text-sm focus:outline-none focus:ring-2 focus:ring-[#134B70]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((st) => {
            const count =
              st === "ALL"
                ? tickets.length
                : tickets.filter((item) => item.status === st).length;
            return (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  filter === st
                    ? "bg-[#134B70] text-white border-[#134B70] dark:bg-[#86D3B6] dark:text-[#003827] dark:border-[#86D3B6]"
                    : "bg-white dark:bg-[#0A0D10] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
                }`}
              >
                {st === "ALL" ? "Semua" : TICKET_STATUS_META[st].label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
            Belum ada tiket penghapusan pada kategori ini.
          </div>
        ) : (
          filtered.map((t) => {
            const stMeta = TICKET_STATUS_META[t.status];
            return (
              <div
                key={t.id}
                className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {t.ticketId} • {t.targetType}
                    </span>
                    <h3 className="font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                      {t.targetTitle}
                    </h3>
                    <p className="text-xs font-bold text-[#134B70] dark:text-[#86D3B6]">
                      {formatRupiah(t.targetAmount)}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${stMeta.bg} ${stMeta.text}`}
                  >
                    {stMeta.label}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 text-xs space-y-1">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">
                    Alasan Pengajuan ({t.requestedBy}):
                  </p>
                  <p className="text-slate-600 dark:text-slate-400">{t.reason}</p>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1 pt-1">
                    <Clock className="w-3 h-3" />
                    {formatDateTimeId(t.requestedAtMillis)}
                  </p>
                </div>

                {t.reviewNotes && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <strong>Catatan Review ({t.reviewedBy}):</strong> {t.reviewNotes}
                  </p>
                )}

                {t.status === "PENDING" && roleMeta?.canReviewDeletionTickets && (
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleApprove(t.id, t.targetTitle)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Setujui & Hapus Data
                    </button>
                    <button
                      onClick={() => handleReject(t.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      Tolak Tiket
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
