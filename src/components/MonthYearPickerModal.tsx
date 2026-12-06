"use client";

import React, { useEffect, useState } from "react";
import {
  Calendar,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  CalendarCheck2,
} from "lucide-react";
import { MONTH_NAMES_ID, PeriodMode, getMonthName } from "@/lib/format";

interface MonthYearPickerModalProps {
  isOpen: boolean;
  currentMonth: number;
  currentYear: number;
  currentMode: PeriodMode;
  onSelectPeriod: (month: number, year: number, mode: PeriodMode) => void;
  onClose: () => void;
}

export function MonthYearPickerModal({
  isOpen,
  currentMonth,
  currentYear,
  currentMode,
  onSelectPeriod,
  onClose,
}: MonthYearPickerModalProps) {
  const [tempMonth, setTempMonth] = useState(currentMonth);
  const [tempYear, setTempYear] = useState(currentYear);
  const [tempMode, setTempMode] = useState<PeriodMode>(currentMode);

  useEffect(() => {
    if (isOpen) {
      setTempMonth(currentMonth);
      setTempYear(currentYear);
      setTempMode(currentMode);
    }
  }, [isOpen, currentMonth, currentYear, currentMode]);

  if (!isOpen) return null;

  const now = new Date();
  const realMonth = now.getMonth() + 1;
  const realYear = now.getFullYear();

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#266E54]/15 dark:bg-[#86D3B6]/15 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-[#266E54] dark:text-[#86D3B6]" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white leading-tight">
                Pilih Periode Kas RT
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Laporan & pembukuan kas bulanan atau tahunan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Year Selector Header (Left/Right Switch Only) */}
        <div className="rounded-2xl bg-slate-100/80 dark:bg-slate-900 px-2 py-1.5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setTempYear((y) => y - 1)}
            className="p-2 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-[#134B70] dark:text-[#86D3B6] transition-colors cursor-pointer"
            aria-label="Tahun Sebelumnya"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-bold text-lg text-[#134B70] dark:text-[#86D3B6]">
            Tahun {tempYear}
          </span>
          <button
            type="button"
            onClick={() => setTempYear((y) => y + 1)}
            className="p-2 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-[#134B70] dark:text-[#86D3B6] transition-colors cursor-pointer"
            aria-label="Tahun Selanjutnya"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Full Year (Tahunan) Option */}
        <button
          type="button"
          onClick={() => setTempMode("YEARLY")}
          className={`w-full py-2.5 px-3.5 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
            tempMode === "YEARLY"
              ? "bg-[#266E54] text-white font-bold shadow-sm"
              : currentMode === "YEARLY" && tempYear === currentYear
              ? "bg-[#C8ECE6]/50 dark:bg-[#266E54]/25 border border-[#266E54] text-[#134B70] dark:text-[#86D3B6] font-bold"
              : "bg-slate-100/70 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 font-semibold"
          }`}
        >
          <CalendarRange className="w-4 h-4 shrink-0" />
          <span>Setahun Penuh • Tahun {tempYear} (Jan – Des)</span>
        </button>

        {/* 12 Months Grid (3 columns x 4 rows) */}
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
            Atau Pilih Bulan:
          </p>
          <div className="grid grid-cols-3 gap-2">
            {MONTH_NAMES_ID.map((mName, idx) => {
              const mNum = idx + 1;
              const isSelected = tempMode === "MONTHLY" && tempMonth === mNum;
              const isCurrentActive =
                currentMode === "MONTHLY" &&
                mNum === currentMonth &&
                tempYear === currentYear;

              return (
                <button
                  key={mName}
                  type="button"
                  onClick={() => {
                    setTempMode("MONTHLY");
                    setTempMonth(mNum);
                  }}
                  className={`h-11 rounded-xl text-xs transition-all cursor-pointer px-2 truncate ${
                    isSelected
                      ? "bg-[#266E54] text-white font-bold shadow-sm"
                      : isCurrentActive
                      ? "bg-[#C8ECE6]/50 dark:bg-[#266E54]/25 border border-[#266E54] text-[#134B70] dark:text-[#86D3B6] font-bold"
                      : "bg-slate-100/70 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                  }`}
                >
                  {mName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Shortcut: Bulan Berjalan */}
        <button
          type="button"
          onClick={() => {
            setTempMode("MONTHLY");
            setTempMonth(realMonth);
            setTempYear(realYear);
          }}
          className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900 text-xs font-semibold text-[#134B70] dark:text-[#86D3B6] flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <CalendarCheck2 className="w-4 h-4" />
          <span>
            Lompat ke Bulan Berjalan ({getMonthName(realMonth)} {realYear})
          </span>
        </button>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectPeriod(tempMonth, tempYear, tempMode);
              onClose();
            }}
            className="flex-[1.3] py-2.5 px-4 rounded-xl bg-[#266E54] hover:bg-[#1e5843] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Terapkan Periode</span>
          </button>
        </div>
      </div>
    </div>
  );
}
