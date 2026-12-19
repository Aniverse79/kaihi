"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { seatLabels } from "@/lib/seatLabels";
import { Download, Coins, UsersRound } from "lucide-react";
import { useI18n } from "./I18nProvider";
import type { Locale } from "@/lib/types";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const LOCALES: Array<{ code: Locale; label: string }> = [
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "en", label: "EN" },
];

export function AppHeader() {
  const { locale, setLocale, t } = useI18n();
  const seating = usePathname()?.endsWith("/seating");
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsStandalone(standalone);

    const handlePrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handlePrompt);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // ignore SW registration failure in dev/unsupported envs
      });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstallPrompt(null);
      }
      return;
    }
    setShowIosTip((prev) => !prev);
  };

  const isIos =
    typeof navigator !== "undefined" &&
    /iPad|iPhone|iPod/.test(navigator.userAgent);

  return (
    <header className={"sticky top-0 z-30 border-b backdrop-blur-md " + (seating ? "border-slate-800 bg-[#19263a]" : "border-slate-200/80 bg-white/85")}>
      <div className={"mx-auto flex items-center justify-between px-4 "+(seating ? "h-16 max-w-[1800px]" : "h-14 max-w-3xl")}>
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-80"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/25">
            {seating ? <UsersRound size={20}/> : <Coins className="h-4 w-4" />}
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-base font-bold tracking-tight">
              {seating ? <span className="text-white">Kaihi <span className="hidden sm:inline">{seatLabels(locale).planner}</span></span> : t.appName}
            </span>
            <span className="hidden text-[10px] font-medium text-slate-500 sm:block">
              {seating ? <span className="text-slate-300">Kaihi Seating Planner</span> : t.appTagline}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {!isStandalone && (installPrompt || isIos) && (
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              title={t.installApp}
            >
              <Download className="h-3.5 w-3.5 text-indigo-600" />
              <span className="hidden sm:inline">{t.installApp}</span>
            </button>
          )}

          <div
            className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100/80 p-0.5"
            role="group"
            aria-label="Language"
          >
            {LOCALES.map((item) => {
              const active = locale === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLocale(item.code)}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? "bg-white text-indigo-600 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {showIosTip && (
        <div className="border-t border-indigo-100 bg-indigo-50/90 px-4 py-2 text-center text-xs text-indigo-900">
          <span>{t.installAppHintIos}</span>
          <button
            type="button"
            onClick={() => setShowIosTip(false)}
            className="ml-2 font-semibold underline"
          >
            {t.close}
          </button>
        </div>
      )}
    </header>
  );
}
