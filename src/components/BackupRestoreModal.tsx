"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileSpreadsheet,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  downloadFullBackupExcel,
  downloadFullBackupJson,
} from "@/lib/reportUtils";
import {
  Citizen,
  DeletionTicket,
  Transaction,
  UserProfile,
} from "@/types/models";

interface BackupRestoreModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ParsedBackup {
  filename: string;
  exportedAtIso?: string;
  exportedBy?: string;
  citizens: Citizen[];
  transactions: Transaction[];
  tickets: DeletionTicket[];
  profiles: UserProfile[];
}

export function BackupRestoreModal({
  isOpen,
  onClose,
}: BackupRestoreModalProps) {
  const {
    activeRole,
    activeProfile,
    citizens,
    transactions,
    tickets,
    profiles,
    importBackupData,
  } = useApp();

  const [parsed, setParsed] = useState<ParsedBackup | null>(null);
  const [importMode, setImportMode] = useState<"MERGE" | "REPLACE">("MERGE");
  const [importing, setImporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  if (!isOpen || activeRole !== "KETUA_RT") return null;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = JSON.parse(String(reader.result));
        if (
          !raw ||
          typeof raw !== "object" ||
          (!Array.isArray(raw.citizens) && !Array.isArray(raw.transactions))
        ) {
          setStatusMsg({
            ok: false,
            text: "Format file backup tidak valid. Pilih file JSON hasil Ekspor Backup Kas Pintar RT 004.",
          });
          setParsed(null);
          return;
        }
        setParsed({
          filename: file.name,
          exportedAtIso: raw.exportedAtIso,
          exportedBy: raw.exportedBy,
          citizens: Array.isArray(raw.citizens) ? raw.citizens : [],
          transactions: Array.isArray(raw.transactions) ? raw.transactions : [],
          tickets: Array.isArray(raw.tickets) ? raw.tickets : [],
          profiles: Array.isArray(raw.profiles) ? raw.profiles : [],
        });
      } catch {
        setStatusMsg({
          ok: false,
          text: "Gagal membaca file JSON. Pastikan file backup tidak rusak.",
        });
        setParsed(null);
      }
    };
    reader.readAsText(file);
  };

  const handleRunImport = async () => {
    if (!parsed) return;
    if (
      importMode === "REPLACE" &&
      !confirm(
        "PERINGATAN: Mode Timpa Penuh akan menghapus seluruh data saat ini dan menggantinya dengan isi file backup. Lanjutkan?"
      )
    ) {
      return;
    }

    setImporting(true);
    setStatusMsg(null);
    const result = await importBackupData(
      {
        citizens: parsed.citizens,
        transactions: parsed.transactions,
        tickets: parsed.tickets,
        profiles: parsed.profiles,
      },
      importMode
    );
    setImporting(false);
    setStatusMsg({ ok: result.ok, text: result.message });
    if (result.ok) {
      setParsed(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 space-y-5 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#134B70]/15 dark:bg-[#86D3B6]/15 flex items-center justify-center shrink-0">
              <DatabaseBackup className="w-6 h-6 text-[#134B70] dark:text-[#86D3B6]" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Backup & Restore Seluruh Data
              </h3>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Otoritas Eksklusif Ketua RT 004</span>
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

        {/* Current Database Summary */}
        <div className="p-3.5 rounded-2xl bg-[#EEF8F6] dark:bg-slate-900 border border-[#C8ECE6] dark:border-slate-800 text-xs space-y-1">
          <p className="font-bold text-[#134B70] dark:text-[#86D3B6]">
            Data Tersimpan Saat Ini:
          </p>
          <p className="text-slate-600 dark:text-slate-300">
            • <strong>{citizens.length}</strong> Data Warga & Pelaku Usaha •{" "}
            <strong>
              {transactions.filter((t) => !t.isPettyCash).length}
            </strong>{" "}
            Transaksi Arus Kas •{" "}
            <strong>{transactions.filter((t) => t.isPettyCash).length}</strong>{" "}
            Mutasi Kas Kecil (BPKK) • <strong>{tickets.length}</strong> Tiket
            Audit
          </p>
        </div>

        {/* 1. EXPORT / BACKUP SECTION */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            1. Ekspor (Unduh Backup Seluruh Data)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                downloadFullBackupJson({
                  exportedBy: activeProfile?.name ?? "Ketua RT 004",
                  citizens,
                  transactions,
                  tickets,
                  profiles,
                })
              }
              className="p-3.5 rounded-2xl bg-[#134B70] hover:bg-[#0e3a57] text-white text-left space-y-1 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 font-bold text-xs">
                <Download className="w-4 h-4 text-[#86D3B6]" />
                <span>Ekspor Backup JSON (.json)</span>
              </div>
              <p className="text-[11px] text-sky-100 leading-snug">
                Cadangan penuh seluruh database (dapat diimpor kembali kapan saja)
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadFullBackupExcel({
                  citizens,
                  transactions,
                  tickets,
                })
              }
              className="p-3.5 rounded-2xl bg-[#266E54] hover:bg-[#1e5843] text-white text-left space-y-1 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 font-bold text-xs">
                <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
                <span>Ekspor Semua ke Excel (.xls)</span>
              </div>
              <p className="text-[11px] text-emerald-100 leading-snug">
                1 file Excel berisi 4 Sheet (Warga, Arus Kas, Kas Kecil, Tiket)
              </p>
            </button>
          </div>
        </div>

        {/* 2. IMPORT / RESTORE SECTION */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            2. Impor (Pulihkan Data dari File Backup .json)
          </h4>

          <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#134B70] dark:hover:border-[#86D3B6] bg-slate-50/60 dark:bg-slate-900/50 cursor-pointer text-center">
            <Upload className="w-5 h-5 text-[#134B70] dark:text-[#86D3B6]" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {parsed
                ? `File dipilih: ${parsed.filename}`
                : "Pilih File Backup JSON (.json)"}
            </span>
            <span className="text-[11px] text-slate-500">
              Klik untuk memilih file Backup_Kas_Pintar_RT004_*.json
            </span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>

          {parsed && (
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-3 text-xs">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  Pratinjau Isi File Backup:
                </p>
                <p className="text-slate-600 dark:text-slate-300 mt-1">
                  • <strong>{parsed.citizens.length}</strong> Warga •{" "}
                  <strong>{parsed.transactions.length}</strong> Transaksi (Kas &
                  BPKK) • <strong>{parsed.tickets.length}</strong> Tiket •{" "}
                  <strong>{parsed.profiles.length}</strong> Profil Pengurus
                </p>
                {parsed.exportedAtIso && (
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Diekspor pada: {parsed.exportedAtIso}
                    {parsed.exportedBy ? ` oleh ${parsed.exportedBy}` : ""}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  Metode Impor ke Database:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setImportMode("MERGE")}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                      importMode === "MERGE"
                        ? "border-[#266E54] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200"
                        : "border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    <p className="font-bold">Gabungkan / Sinkronisasi</p>
                    <p className="text-[10px] opacity-80">
                      Aman: tambah & perbarui data tanpa menghapus data lain
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode("REPLACE")}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                      importMode === "REPLACE"
                        ? "border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200"
                        : "border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    <p className="font-bold">Pulihkan Penuh (Timpa)</p>
                    <p className="text-[10px] opacity-80">
                      Ganti seluruh isi database sama persis dengan file backup
                    </p>
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={importing}
                onClick={handleRunImport}
                className="w-full py-2.5 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] disabled:opacity-60 text-white font-bold text-xs cursor-pointer"
              >
                {importing
                  ? "Mengimpor Data ke Database..."
                  : "Proses Impor Data Sekarang"}
              </button>
            </div>
          )}

          {statusMsg && (
            <div
              className={`p-3 rounded-2xl border flex items-start gap-2 text-xs ${
                statusMsg.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200"
                  : "bg-red-50 border-red-200 text-red-800 dark:bg-red-950/40 dark:border-red-800 dark:text-red-200"
              }`}
            >
              {statusMsg.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
