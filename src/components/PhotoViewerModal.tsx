"use client";

import React from "react";
import { X, ZoomIn } from "lucide-react";

interface PhotoViewerModalProps {
  photoUrl: string | null;
  title?: string;
  description?: string | null;
  onClose: () => void;
}

export function PhotoViewerModal({
  photoUrl,
  title,
  description,
  onClose,
}: PhotoViewerModalProps) {
  if (!photoUrl) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ZoomIn className="w-4 h-4 text-[#266E54] dark:text-[#86D3B6] shrink-0" />
            <div className="min-w-0">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                {title || "Bukti Foto Nota / Kuitansi"}
              </h4>
              {description && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {description}
                </p>
              )}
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
        <div className="p-4 bg-slate-950/95 flex items-center justify-center max-h-[75vh] overflow-auto">
          <img
            src={photoUrl}
            alt={title || "Bukti Nota"}
            className="max-w-full max-h-[68vh] object-contain rounded-xl"
          />
        </div>
      </div>
    </div>
  );
}
