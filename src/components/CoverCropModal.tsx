"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Move, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { useI18n } from "./I18nProvider";

const VIEWPORT_SIZE = 300;
const EXPORT_SIZE = 720;
const MAX_DATA_URL_LENGTH = 620_000;

export function CoverCropModal({
  file,
  onCancel,
  onConfirm,
}: {
  file: File | null;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void | Promise<void>;
}) {
  const { t } = useI18n();

  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(
    null
  );
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Load selected file into object URL
  useEffect(() => {
    if (!file) {
      setImgUrl(null);
      setNaturalSize(null);
      setError(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImgUrl(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError(null);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // Escape key closes modal
  useEffect(() => {
    if (!file) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !applying) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [file, applying, onCancel]);

  // Base cover scale so image fills VIEWPORT_SIZE x VIEWPORT_SIZE completely at zoom = 1
  const getDisplayedSize = useCallback(
    (z: number) => {
      if (!naturalSize) return { dw: VIEWPORT_SIZE, dh: VIEWPORT_SIZE };
      const baseScale = Math.max(
        VIEWPORT_SIZE / naturalSize.w,
        VIEWPORT_SIZE / naturalSize.h
      );
      return {
        dw: naturalSize.w * baseScale * z,
        dh: naturalSize.h * baseScale * z,
      };
    },
    [naturalSize]
  );

  const clampOffset = useCallback(
    (nx: number, ny: number, z: number) => {
      const { dw, dh } = getDisplayedSize(z);
      const maxX = Math.max(0, (dw - VIEWPORT_SIZE) / 2);
      const maxY = Math.max(0, (dh - VIEWPORT_SIZE) / 2);
      return {
        x: Math.max(-maxX, Math.min(maxX, nx)),
        y: Math.max(-maxY, Math.min(maxY, ny)),
      };
    },
    [getDisplayedSize]
  );

  const handleZoomChange = (nextZoom: number) => {
    const clampedZ = Math.max(1, Math.min(3, Math.round(nextZoom * 100) / 100));
    setZoom(clampedZ);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZ));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) {
      return;
    }
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current.active = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    handleZoomChange(zoom + delta);
  };

  const handleApply = async () => {
    const img = imgRef.current;
    if (!img || !naturalSize) return;
    setApplying(true);
    setError(null);
    try {
      const { dw, dh } = getDisplayedSize(zoom);
      // Top-left of the image inside the VIEWPORT_SIZE x VIEWPORT_SIZE frame
      const imgLeft = VIEWPORT_SIZE / 2 - dw / 2 + offset.x;
      const imgTop = VIEWPORT_SIZE / 2 - dh / 2 + offset.y;

      const scaleX = naturalSize.w / dw;
      const scaleY = naturalSize.h / dh;

      const sx = Math.max(0, -imgLeft * scaleX);
      const sy = Math.max(0, -imgTop * scaleY);
      const sw = Math.min(naturalSize.w - sx, VIEWPORT_SIZE * scaleX);
      const sh = Math.min(naturalSize.h - sy, VIEWPORT_SIZE * scaleY);

      const canvas = document.createElement("canvas");
      canvas.width = EXPORT_SIZE;
      canvas.height = EXPORT_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("CANVAS_UNSUPPORTED");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, EXPORT_SIZE, EXPORT_SIZE);

      let dataUrl = canvas.toDataURL("image/webp", 0.86);
      if (!dataUrl.startsWith("data:image/webp")) {
        dataUrl = canvas.toDataURL("image/jpeg", 0.86);
      }
      const mime = dataUrl.startsWith("data:image/webp")
        ? "image/webp"
        : "image/jpeg";

      for (const q of [0.74, 0.6, 0.48]) {
        if (dataUrl.length <= MAX_DATA_URL_LENGTH) break;
        dataUrl = canvas.toDataURL(mime, q);
      }
      if (dataUrl.length > MAX_DATA_URL_LENGTH) {
        throw new Error("IMAGE_TOO_LARGE");
      }

      await onConfirm(dataUrl);
    } catch {
      setError(t.errImageUpload);
      setApplying(false);
    }
  };

  if (!file || !imgUrl) return null;

  const { dw, dh } = getDisplayedSize(zoom);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => {
        if (!applying) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {t.cropModalTitle}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">{t.cropModalDesc}</p>
          </div>
          <button
            type="button"
            disabled={applying}
            onClick={onCancel}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
            aria-label={t.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive Square Crop Viewport */}
        <div className="flex flex-col items-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            style={{ width: VIEWPORT_SIZE, height: VIEWPORT_SIZE }}
            className="relative cursor-grab touch-none select-none overflow-hidden rounded-2xl border-2 border-indigo-500 bg-slate-900 shadow-inner active:cursor-grabbing"
          >
            <img
              ref={imgRef}
              src={imgUrl}
              alt="Crop preview"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              style={{
                width: dw,
                height: dh,
                maxWidth: "none",
                left: "50%",
                top: "50%",
                transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px)`,
              }}
              className="pointer-events-none absolute select-none"
            />

            {/* Rule-of-thirds overlay grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
            >
              {Array.from({ length: 9 }).map((_, idx) => (
                <div
                  key={idx}
                  className="border border-white/25"
                />
              ))}
            </div>

            {/* Subtle Drag Hint Pill */}
            <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-slate-950/60 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
              <span className="inline-flex items-center gap-1">
                <Move className="h-3 w-3" />
                {zoom.toFixed(1)}×
              </span>
            </div>
          </div>

          {/* Zoom Slider Controls */}
          <div className="mt-4 flex w-full max-w-[300px] items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleZoomChange(zoom - 0.15)}
              disabled={zoom <= 1}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>

            <input
              type="range"
              min={1}
              max={3}
              step={0.02}
              value={zoom}
              onChange={(e) => handleZoomChange(Number(e.target.value))}
              aria-label={t.cropZoomLabel}
              className="h-2 flex-1 cursor-pointer accent-indigo-600"
            />

            <button
              type="button"
              onClick={() => handleZoomChange(zoom + 0.15)}
              disabled={zoom >= 3}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              title={t.cropReset}
              aria-label={t.cropReset}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {error && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-700">
            {error}
          </p>
        )}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            disabled={applying}
            onClick={onCancel}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            disabled={applying || !naturalSize}
            onClick={handleApply}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            <span>{applying ? t.uploadingCover : t.cropApply}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
