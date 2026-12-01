"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { useI18n } from "./I18nProvider";

export function EventNotFound() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <FileQuestion className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-lg font-bold text-slate-900">
        {t.notFoundTitle}
      </h1>
      <p className="mt-1.5 text-sm text-slate-500">{t.notFoundDesc}</p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.backHome}
      </Link>
    </div>
  );
}
