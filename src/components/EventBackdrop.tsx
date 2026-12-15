"use client";

import React from "react";
import type { EventTheme } from "@/lib/types";

export interface ThemeVisual {
  id: EventTheme;
  baseBg: string;
  swatch: string;
  blobs: [string, string, string];
  sparkles?: boolean;
}

export const EVENT_THEMES: Record<EventTheme, ThemeVisual> = {
  default: {
    id: "default",
    baseBg: "#f8fafc",
    swatch: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
    blobs: ["transparent", "transparent", "transparent"],
  },
  sakura: {
    id: "sakura",
    baseBg: "linear-gradient(160deg, #fff5f7 0%, #fdf2f8 50%, #fef3c7 100%)",
    swatch: "linear-gradient(135deg, #fbcfe8 0%, #fed7aa 55%, #e9d5ff 100%)",
    blobs: ["#fda4af", "#fbcfe8", "#fde68a"],
  },
  ocean: {
    id: "ocean",
    baseBg: "linear-gradient(160deg, #f0f9ff 0%, #ecfeff 50%, #f0fdf4 100%)",
    swatch: "linear-gradient(135deg, #bae6fd 0%, #99f6e4 55%, #c7d2fe 100%)",
    blobs: ["#7dd3fc", "#5eead4", "#a5b4fc"],
  },
  sunset: {
    id: "sunset",
    baseBg: "linear-gradient(160deg, #fffbeb 0%, #fff1f2 55%, #fdf4ff 100%)",
    swatch: "linear-gradient(135deg, #fde68a 0%, #fda4af 55%, #f5d0fe 100%)",
    blobs: ["#fdba74", "#fda4af", "#fde047"],
  },
  lavender: {
    id: "lavender",
    baseBg: "linear-gradient(160deg, #f5f3ff 0%, #eff6ff 50%, #fdf2f8 100%)",
    swatch: "linear-gradient(135deg, #ddd6fe 0%, #bfdbfe 55%, #fbcfe8 100%)",
    blobs: ["#c4b5fd", "#93c5fd", "#f9a8d4"],
  },
  sparkle: {
    id: "sparkle",
    baseBg: "linear-gradient(150deg, #fdf4ff 0%, #eff6ff 45%, #f0fdf4 100%)",
    swatch: "linear-gradient(135deg, #f9a8d4 0%, #a5b4fc 50%, #6ee7b7 100%)",
    blobs: ["#f472b6", "#818cf8", "#34d399"],
    sparkles: true,
  },
};

export const THEME_LIST: EventTheme[] = [
  "default",
  "sakura",
  "ocean",
  "sunset",
  "lavender",
  "sparkle",
];

const SPARKLE_SPOTS = [
  { left: "10%", top: "18%", size: 12, delay: "0s" },
  { left: "84%", top: "14%", size: 14, delay: "1.1s" },
  { left: "22%", top: "48%", size: 10, delay: "2.2s" },
  { left: "78%", top: "54%", size: 16, delay: "0.7s" },
  { left: "14%", top: "78%", size: 13, delay: "1.8s" },
  { left: "88%", top: "82%", size: 11, delay: "2.9s" },
  { left: "50%", top: "28%", size: 10, delay: "1.4s" },
  { left: "62%", top: "74%", size: 14, delay: "0.3s" },
];

export function EventBackdrop({ theme }: { theme: EventTheme }) {
  if (!theme || theme === "default") return null;
  const visual = EVENT_THEMES[theme] ?? EVENT_THEMES.default;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ background: visual.baseBg }}
    >
      {/* Animated drifting pastel aurora orbs */}
      <div
        className="kaihi-blob-1 absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full opacity-45 blur-3xl sm:h-[560px] sm:w-[560px]"
        style={{ backgroundColor: visual.blobs[0] }}
      />
      <div
        className="kaihi-blob-2 absolute -right-24 top-1/4 h-[400px] w-[400px] rounded-full opacity-40 blur-3xl sm:h-[540px] sm:w-[540px]"
        style={{ backgroundColor: visual.blobs[1] }}
      />
      <div
        className="kaihi-blob-3 absolute -bottom-28 left-1/4 h-[420px] w-[420px] rounded-full opacity-40 blur-3xl sm:h-[540px] sm:w-[540px]"
        style={{ backgroundColor: visual.blobs[2] }}
      />

      {/* Optional gentle twinkling pastel sparkles for the Party Sparkle theme */}
      {visual.sparkles &&
        SPARKLE_SPOTS.map((s, idx) => (
          <span
            key={idx}
            className="kaihi-sparkle absolute select-none text-indigo-400/70"
            style={{
              left: s.left,
              top: s.top,
              fontSize: `${s.size}px`,
              animationDelay: s.delay,
            }}
          >
            ✦
          </span>
        ))}
    </div>
  );
}
