"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ChevronRight,
  Link2,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { CreateEventForm } from "@/components/CreateEventForm";
import { loadRecentEvents, removeRecentEvent } from "@/lib/recent";
import type { RecentEventItem } from "@/lib/types";

export default function HomePage() {
  const { t } = useI18n();
  const [recent, setRecent] = useState<RecentEventItem[]>([]);

  useEffect(() => {
    setRecent(loadRecentEvents());
  }, []);

  const handleRemoveRecent = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setRecent(removeRecentEvent(id));
  };

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-indigo-50/60 p-5 shadow-xs sm:p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/15">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {t.heroBadge}
        </span>

        <h1 className="mt-3 whitespace-pre-line text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {t.heroTitle}
        </h1>
        <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600">
          {t.heroSubtitle}
        </p>

        {/* 3-Step Flow Cards */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3.5">
            <div className="flex items-center gap-2 text-indigo-600">
              <Link2 className="h-4 w-4 shrink-0" />
              <span className="text-xs font-bold text-slate-900">
                {t.step1Title}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {t.step1Desc}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3.5">
            <div className="flex items-center gap-2 text-amber-600">
              <Send className="h-4 w-4 shrink-0" />
              <span className="text-xs font-bold text-slate-900">
                {t.step2Title}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {t.step2Desc}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3.5">
            <div className="flex items-center gap-2 text-emerald-600">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span className="text-xs font-bold text-slate-900">
                {t.step3Title}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {t.step3Desc}
            </p>
          </div>
        </div>
      </section>

      {/* Recent Events */}
      {recent.length > 0 && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
          <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Clock className="h-3.5 w-3.5 text-indigo-500" />
            {t.recentEvents}
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {recent.map((item) => (
              <Link
                key={item.id}
                href={`/e/${item.id}`}
                className="group flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 transition hover:border-indigo-300 hover:bg-indigo-50/40"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {item.title}
                    </span>
                    {item.isCreator && (
                      <span className="shrink-0 rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                        {t.organizerBadge}
                      </span>
                    )}
                  </div>
                  {item.eventDate && (
                    <p className="text-xs text-slate-500">{item.eventDate}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => handleRemoveRecent(e, item.id)}
                    className="rounded-full p-1 text-slate-400 opacity-0 transition hover:bg-slate-200 hover:text-slate-700 group-hover:opacity-100"
                    aria-label={t.delete}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <ChevronRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Create Event Form */}
      <CreateEventForm />
    </div>
  );
}
