"use client";

import React, { useEffect, useState } from "react";
import { Download, ExternalLink, ImageOff, X, ZoomIn } from "lucide-react";

interface PhotoViewerModalProps {
  photoUrl: string | null;
  fallbackUrl?: string | null;
  externalUrl?: string | null;
  title?: string;
  description?: string | null;
  onClose: () => void;
}

export function PhotoViewerModal({
  photoUrl,
  fallbackUrl,
  externalUrl,
  title,
  description,
  onClose,
}: PhotoViewerModalProps) {
  const [activeSrc, setActiveSrc] = useState<string | null>(photoUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setActiveSrc(photoUrl);
    setFailed(false);
  }, [photoUrl]);

  if (!photoUrl) return null;

  const handleImgError = () => {
    if (fallbackUrl && activeSrc !== fallbackUrl) {
      setActiveSrc(fallbackUrl);
    } else {
      setFailed(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ZoomIn className="w-4 h-4 text-[#266E54] dark:text-[#86D3B6] shrink-0" />
            <div className="min-w-0">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                {title || "Foto Bukti Transaksi"}
              </h4>
              {description && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {activeSrc &&
              (activeSrc.startsWith("data:image") ||
                activeSrc.startsWith("/api/foto-kas/view")) && (
                <a
                  href={activeSrc}
                  download={`Bukti_Nota_${(title || "RT004").replace(/\W+/g, "_")}.jpg`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh</span>
                </a>
              )}
            {externalUrl && (
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EEF8F6] dark:bg-slate-800 text-xs font-semibold text-[#134B70] dark:text-[#86D3B6] hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buka Link Asli</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-950/95 flex items-center justify-center min-h-[240px] max-h-[75vh] overflow-auto">
          {!failed && activeSrc ? (
            <img
              src={activeSrc}
              alt={title || "Bukti Nota"}
              referrerPolicy="no-referrer"
              onError={handleImgError}
              className="max-w-full max-h-[68vh] object-contain rounded-xl"
            />
          ) : (
            <div className="text-center text-slate-300 space-y-2 py-8 px-4">
              <ImageOff className="w-10 h-10 mx-auto text-slate-500" />
              <p className="text-xs">
                Pratinjau gambar tidak dapat dimuat langsung oleh browser.
              </p>
              {externalUrl && (
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#266E54] text-white text-xs font-bold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Foto di Google Drive</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
