"use client";

import React, { useEffect, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useI18n } from "./I18nProvider";
import type { Locale } from "@/lib/types";

const CALENDAR_COPY: Record<
  Locale,
  {
    placeholder: string;
    weekdays: string[];
    today: string;
    clear: string;
    formatMonthYear: (year: number, monthIndex: number) => string;
    formatValue: (year: number, month: number, day: number) => string;
  }
> = {
  ja: {
    placeholder: "年 / 月 / 日",
    weekdays: ["日", "月", "火", "水", "木", "金", "土"],
    today: "今日",
    clear: "クリア",
    formatMonthYear: (y, m) => `${y}年 ${m + 1}月`,
    formatValue: (y, m, d) => `${y}年${m}月${d}日`,
  },
  ko: {
    placeholder: "연도 / 월 / 일",
    weekdays: ["일", "월", "화", "수", "목", "금", "토"],
    today: "오늘",
    clear: "지우기",
    formatMonthYear: (y, m) => `${y}년 ${m + 1}월`,
    formatValue: (y, m, d) => `${y}년 ${m}월 ${d}일`,
  },
  en: {
    placeholder: "YYYY / MM / DD",
    weekdays: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
    today: "Today",
    clear: "Clear",
    formatMonthYear: (y, m) =>
      new Date(y, m, 1).toLocaleString("en-US", {
        month: "short",
        year: "numeric",
      }),
    formatValue: (y, m, d) =>
      `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
  },
};

function parseIsoDate(value: string): { year: number; month: number; day: number } | null {
  const m = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function LocalizedDatePicker({
  id,
  value,
  onChange,
  compact = false,
}: {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
  compact?: boolean;
}) {
  const { locale } = useI18n();
  const copy = CALENDAR_COPY[locale];

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);

  const parsed = parseIsoDate(value);
  const now = new Date();
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth() + 1;
  const todayDay = now.getDate();

  const [viewYear, setViewYear] = useState(parsed?.year ?? todayYear);
  const [viewMonthIdx, setViewMonthIdx] = useState(
    parsed ? parsed.month - 1 : now.getMonth()
  );

  useEffect(() => {
    if (open) {
      const current = parseIsoDate(value);
      if (current) {
        setViewYear(current.year);
        setViewMonthIdx(current.month - 1);
      } else {
        const d = new Date();
        setViewYear(d.getFullYear());
        setViewMonthIdx(d.getMonth());
      }
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const prevMonth = () => {
    if (viewMonthIdx === 0) {
      setViewYear((y) => y - 1);
      setViewMonthIdx(11);
    } else {
      setViewMonthIdx((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonthIdx === 11) {
      setViewYear((y) => y + 1);
      setViewMonthIdx(0);
    } else {
      setViewMonthIdx((m) => m + 1);
    }
  };

  const firstDayOfWeek = new Date(viewYear, viewMonthIdx, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonthIdx + 1, 0).getDate();

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const displayText = parsed
    ? copy.formatValue(parsed.year, parsed.month, parsed.day)
    : value || "";

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/50 text-left transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 ${
          compact ? "px-2.5 py-2 text-xs" : "px-3.5 py-2.5 text-sm"
        }`}
      >
        <span
          className={`truncate tabular-nums ${
            displayText ? "font-medium text-slate-900" : "text-slate-400"
          }`}
        >
          {displayText || copy.placeholder}
        </span>

        <span className="flex shrink-0 items-center gap-1">
          {value && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              aria-label={copy.clear}
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <Calendar className="h-4 w-4 text-slate-500" />
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-40 mt-1.5 w-72 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl shadow-slate-900/10">
          {/* Month Header */}
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-slate-900 tabular-nums">
              {copy.formatMonthYear(viewYear, viewMonthIdx)}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-bold">
            {copy.weekdays.map((wd, idx) => (
              <div
                key={wd}
                className={`py-1 ${
                  idx === 0
                    ? "text-rose-500"
                    : idx === 6
                    ? "text-indigo-500"
                    : "text-slate-400"
                }`}
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-0.5 text-center">
            {cells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="h-8" />;
              }
              const col = idx % 7;
              const isSelected =
                parsed?.year === viewYear &&
                parsed?.month === viewMonthIdx + 1 &&
                parsed?.day === day;
              const isToday =
                todayYear === viewYear &&
                todayMonth === viewMonthIdx + 1 &&
                todayDay === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    onChange(toIsoDate(viewYear, viewMonthIdx + 1, day));
                    setOpen(false);
                  }}
                  className={`flex h-8 w-full items-center justify-center rounded-xl text-xs font-semibold tabular-nums transition ${
                    isSelected
                      ? "bg-indigo-600 text-white shadow-xs"
                      : isToday
                      ? "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-300 hover:bg-indigo-100"
                      : col === 0
                      ? "text-rose-600 hover:bg-rose-50"
                      : col === 6
                      ? "text-indigo-600 hover:bg-indigo-50"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer: Clear & Today */}
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              {copy.clear}
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(toIsoDate(todayYear, todayMonth, todayDay));
                setOpen(false);
              }}
              className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
            >
              {copy.today}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
