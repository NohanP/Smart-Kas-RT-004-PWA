"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Table2,
  Check,
} from "lucide-react";
import {
  SheetSpec,
  downloadCsvFromSheet,
  downloadExcelFromSheets,
  exportSheetToGoogleSheets,
} from "@/lib/reportUtils";

interface ExportMenuButtonProps {
  label?: string;
  filenameBase: string;
  getSheet: () => SheetSpec;
  variant?: "primary" | "outline";
}

export function ExportMenuButton({
  label = "Ekspor Data",
  filenameBase,
  getSheet,
  variant = "outline",
}: ExportMenuButtonProps) {
  const [open, setOpen] = useState(false);
  const [sheetsToast, setSheetsToast] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const handleExcel = () => {
    const sheet = getSheet();
    downloadExcelFromSheets([sheet], `${filenameBase}.xls`);
    setOpen(false);
  };

  const handleCsv = () => {
    const sheet = getSheet();
    downloadCsvFromSheet(sheet, `${filenameBase}.csv`);
    setOpen(false);
  };

  const handleGoogleSheets = async () => {
    const sheet = getSheet();
    await exportSheetToGoogleSheets(sheet, true);
    setOpen(false);
    setSheetsToast(true);
    setTimeout(() => setSheetsToast(false), 5000);
  };

  return (
    <div ref={containerRef} className="relative inline-block no-print">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
          variant === "primary"
            ? "bg-[#266E54] hover:bg-[#1e5843] text-white shadow-sm"
            : "border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-64 rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200 dark:border-slate-800 shadow-xl z-40 p-1.5 space-y-1">
          <button
            type="button"
            onClick={handleExcel}
            className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 flex items-start gap-2.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Unduh Excel (.xls)
              </p>
              <p className="text-[10px] text-slate-500">
                Format Microsoft Excel siap buka
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleCsv}
            className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 flex items-start gap-2.5 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#134B70] dark:text-[#86D3B6] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Unduh CSV (.csv)
              </p>
              <p className="text-[10px] text-slate-500">
                File CSV universal untuk Excel & Google Sheets
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleGoogleSheets}
            className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 flex items-start gap-2.5 cursor-pointer"
          >
            <Table2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Buka di Google Sheets
              </p>
              <p className="text-[10px] text-slate-500">
                Salin tabel otomatis & buka Google Sheet baru (tinggal Ctrl+V)
              </p>
            </div>
          </button>
        </div>
      )}

      {sheetsToast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm rounded-2xl bg-[#134B70] text-white px-4 py-3 shadow-2xl border border-white/20 flex items-start gap-2.5 text-xs">
          <Check className="w-4 h-4 text-[#86D3B6] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Tabel disalin untuk Google Sheets!</p>
            <p className="text-[11px] text-sky-100 mt-0.5">
              Tekan <strong>Ctrl+V</strong> (Paste) pada sel A1 di tab Google
              Sheets yang baru terbuka.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
