"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Maximize2, QrCode, X } from "lucide-react";
import { useI18n } from "./I18nProvider";

export function EventQrCode({
  url,
  title,
}: {
  url: string;
  title: string;
}) {
  const { t } = useI18n();
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!url || typeof window === "undefined") return;
    let active = true;
    QRCode.toDataURL(url, {
      width: 640,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        // ignore QR error
      });
    return () => {
      active = false;
    };
  }, [url]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <>
      {/* Crisp Mini QR Button on Right Side of Event Header Title */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={t.qrTapToEnlarge}
        aria-label={t.qrModalTitle}
        className="group relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xs transition hover:scale-105 hover:border-indigo-400 hover:shadow-md active:scale-95 sm:h-16 sm:w-16"
      >
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt="Event QR Code"
            className="h-full w-full rounded-lg object-contain"
          />
        ) : (
          <QrCode className="h-7 w-7 text-slate-400" />
        )}
        <span className="pointer-events-none absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-md bg-slate-900/75 text-white opacity-80 transition group-hover:bg-indigo-600 group-hover:opacity-100">
          <Maximize2 className="h-2.5 w-2.5" />
        </span>
      </button>

      {/* Fullscreen-Focus Large QR Code Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
              aria-label={t.close}
            >
              <X className="h-5 w-5" />
            </button>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              <QrCode className="h-3.5 w-3.5" />
              <span>{t.qrModalTitle}</span>
            </div>

            <h3 className="mt-2.5 break-words text-lg font-extrabold text-slate-900">
              {title}
            </h3>

            {/* Huge High-Contrast Scannable QR Code */}
            <div className="mx-auto mt-4 flex aspect-square w-full max-w-[280px] items-center justify-center rounded-3xl border-2 border-slate-100 bg-white p-3 shadow-inner">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={t.qrModalTitle}
                  className="h-full w-full object-contain"
                />
              ) : (
                <QrCode className="h-20 w-20 text-slate-300" />
              )}
            </div>

            <p className="mt-3 text-xs font-medium text-slate-500">
              {t.qrModalDesc}
            </p>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    <span className="text-emerald-700">{t.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-slate-500" />
                    <span>{t.copyLink}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
