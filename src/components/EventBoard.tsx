"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Dices,
  Download,
  ExternalLink,
  Lock,
  MapPin,
  MessageSquare,
  Palette,
  Pencil,
  RefreshCw,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Unlock,
  UserPlus,
  Wallet,
  X,
  Circle,
  Sparkles,
  Send,
} from "lucide-react";
import { useI18n } from "./I18nProvider";
import { ROULETTE_DICTIONARIES } from "@/lib/rouletteI18n";
import { EVENT_THEMES, EventBackdrop, THEME_LIST } from "./EventBackdrop";
import {
  extractFirstUrl,
  formatMoney,
  formatShortDateTime,
} from "@/lib/i18n";
import { saveRecentEvent } from "@/lib/recent";
import {
  AddMemberModal,
  EditEventModal,
  EditMemberModal,
  PinUnlockModal,
  ReportPaymentModal,
} from "./EventModals";
import type {
  EventDTO,
  EventTheme,
  MemberDTO,
  PaymentMethod,
  PaymentStatus,
} from "@/lib/types";

type FilterTab = "all" | PaymentStatus;
const SELF_PAYMENT_METHODS: PaymentMethod[] = ["paypay", "bank", "cash", "other"];

export function EventBoard({ initialEvent }: { initialEvent: EventDTO }) {
  const { locale, t } = useI18n();
  const searchParams = useSearchParams();

  const [event, setEvent] = useState<EventDTO>(initialEvent);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<number | null>(null);
  const [showCreatedBanner, setShowCreatedBanner] = useState(
    searchParams.get("created") === "1"
  );

  // Self-registration form state
  const [selfName, setSelfName] = useState("");
  const [selfStatus, setSelfStatus] = useState<"unpaid" | "reported">("unpaid");
  const [selfMethod, setSelfMethod] = useState<PaymentMethod>("paypay");
  const [selfComment, setSelfComment] = useState("");
  const [selfSubmitting, setSelfSubmitting] = useState(false);
  const [selfError, setSelfError] = useState<string | null>(null);
  const [selfNotice, setSelfNotice] = useState<string | null>(null);

  // Modals
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [reportingMember, setReportingMember] = useState<MemberDTO | null>(null);
  const [editingMember, setEditingMember] = useState<MemberDTO | null>(null);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [editEventOpen, setEditEventOpen] = useState(false);

  useEffect(() => {
    saveRecentEvent({
      id: event.id,
      title: event.title,
      eventDate: event.eventDate,
      currency: event.currency,
      visitedAt: new Date().toISOString(),
      isCreator: event.isOrganizer,
    });
  }, [event.id, event.title, event.eventDate, event.currency, event.isOrganizer]);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/e/${event.id}`
      : `/e/${event.id}`;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // fallback
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${event.title} | Kaihi`,
          url: shareUrl,
        });
        return;
      } catch {
        // user cancelled or unsupported -> fallback to copy
      }
    }
    copyText("link", shareUrl);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/events/${event.id}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setEvent(data.event);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleLockOrganizer = async () => {
    const res = await fetch(`/api/events/${event.id}/auth`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setEvent(data.event);
    }
  };

  const handleSelectTheme = async (nextTheme: EventTheme) => {
    if (savingTheme || event.theme === nextTheme) return;
    const prevTheme = event.theme;
    setEvent((cur) => ({ ...cur, theme: nextTheme }));
    setSavingTheme(true);
    try {
      const res = await fetch(`/api/events/${event.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: nextTheme }),
      });
      if (res.ok) {
        const data = await res.json();
        setEvent(data.event);
      } else {
        setEvent((cur) => ({ ...cur, theme: prevTheme }));
      }
    } catch {
      setEvent((cur) => ({ ...cur, theme: prevTheme }));
    } finally {
      setSavingTheme(false);
    }
  };

  const handleQuickConfirm = async (member: MemberDTO) => {
    setBusyMemberId(member.id);
    try {
      const res = await fetch(`/api/events/${event.id}/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "confirmed" }),
      });
      if (res.ok) {
        const data = await res.json();
        setEvent(data.event);
      }
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleSelfRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSelfError(null);
    setSelfNotice(null);

    if (!selfName.trim()) {
      setSelfError(t.errNameRequired);
      return;
    }

    setSelfSubmitting(true);
    try {
      const res = await fetch(`/api/events/${event.id}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: selfName.trim(),
          status: selfStatus,
          paymentMethod: selfStatus === "reported" ? selfMethod : "",
          comment: selfStatus === "reported" ? selfComment.trim() : "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSelfError(data.error === "NAME_REQUIRED" ? t.errNameRequired : t.errGeneric);
        return;
      }
      setEvent(data.event);
      setSelfName("");
      setSelfComment("");
      setSelfNotice(t.selfRegisterSuccess);
      window.setTimeout(() => setSelfNotice(null), 2500);
    } catch {
      setSelfError(t.errGeneric);
    } finally {
      setSelfSubmitting(false);
    }
  };

  const { summary } = event;
  const confirmedPct =
    summary.totalAmount > 0
      ? Math.min(100, Math.round((summary.confirmedAmount / summary.totalAmount) * 100))
      : summary.totalCount > 0
      ? Math.round((summary.confirmedCount / summary.totalCount) * 100)
      : 0;
  const reportedPct =
    summary.totalAmount > 0
      ? Math.min(
          100 - confirmedPct,
          Math.round((summary.reportedAmount / summary.totalAmount) * 100)
        )
      : 0;

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = event.members.filter((m) => {
      if (filter !== "all" && m.status !== filter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.comment.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    // In organizer mode with "all" filter, bubble reported (pending confirmation) to top
    if (event.isOrganizer && filter === "all") {
      const rank: Record<PaymentStatus, number> = {
        reported: 0,
        unpaid: 1,
        confirmed: 2,
      };
      return [...list].sort(
        (a, b) => rank[a.status] - rank[b.status] || a.sortOrder - b.sortOrder
      );
    }
    return list;
  }, [event.members, event.isOrganizer, filter, search]);

  const hasPaymentGuide = Boolean(
    event.bankInfo || event.paypayInfo || event.paymentNote
  );
  const paypayUrl = extractFirstUrl(event.paypayInfo);
  const locationUrl = extractFirstUrl(event.location);
  const cardSurface =
    event.theme && event.theme !== "default"
      ? "bg-white/88 backdrop-blur-md"
      : "bg-white";

  const filterTabs: Array<{
    key: FilterTab;
    label: string;
    count: number;
    accent: string;
  }> = [
    {
      key: "all",
      label: t.allLabel,
      count: summary.totalCount,
      accent: "bg-slate-900 text-white",
    },
    {
      key: "unpaid",
      label: t.unpaidLabel,
      count: summary.unpaidCount,
      accent: "bg-slate-700 text-white",
    },
    {
      key: "reported",
      label: t.reportedLabel,
      count: summary.reportedCount,
      accent: "bg-amber-500 text-white",
    },
    {
      key: "confirmed",
      label: t.confirmedLabel,
      count: summary.confirmedCount,
      accent: "bg-[#4aa92d] text-white",
    },
  ];

  return (
    <>
      <EventBackdrop theme={event.theme} />
      <div className="relative z-10 space-y-4">
      {/* Newly Created Share Banner */}
      {showCreatedBanner && (
        <div className="relative rounded-3xl border border-indigo-200 bg-indigo-600 p-4 text-white shadow-md shadow-indigo-600/20 sm:p-5">
          <button
            type="button"
            onClick={() => setShowCreatedBanner(false)}
            className="absolute right-3.5 top-3.5 rounded-full p-1 text-indigo-200 hover:bg-white/15 hover:text-white"
            aria-label={t.close}
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2 text-indigo-100">
            <Sparkles className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider">
              URL Ready
            </span>
          </div>
          <h2 className="mt-1 text-base font-bold sm:text-lg">
            {t.shareBannerTitle}
          </h2>
          <p className="mt-0.5 text-xs text-indigo-100">{t.shareBannerDesc}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyText("banner-link", shareUrl)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-indigo-700 shadow-xs transition hover:bg-indigo-50"
            >
              {copiedKey === "banner-link" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  {t.copied}
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  {t.copyLink}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/80 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-white/25 transition hover:bg-indigo-500"
            >
              <Share2 className="h-3.5 w-3.5" />
              {t.share}
            </button>
          </div>
        </div>
      )}

      {/* Clean Event Invitation Header Card */}
      <section className={`rounded-3xl border border-slate-200/90 p-5 shadow-xs sm:p-6 ${cardSurface}`}>
        <div className="min-w-0">
          {event.isOrganizer && (
            <div className="mb-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t.organizerModeActive}
              </span>
            </div>
          )}

          <h1 className="break-words text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {event.title}
          </h1>

          {/* Date, Time & Location Meta Pills */}
          {(event.eventDate || event.eventTime || event.location) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {(event.eventDate || event.eventTime) && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100/90 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                  <span>
                    {[event.eventDate, event.eventTime].filter(Boolean).join(" ")}
                  </span>
                </span>
              )}

              {event.location && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100/90 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                  <span className="break-all">{event.location}</span>
                  {locationUrl && (
                    <a
                      href={locationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-1 inline-flex items-center gap-0.5 rounded-md bg-white px-1.5 py-0.5 text-[11px] font-bold text-indigo-600 shadow-2xs hover:bg-indigo-50"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {t.openLink}
                    </a>
                  )}
                </span>
              )}
            </div>
          )}

          {/* Event Description */}
          {event.description && (
            <div className="mt-3 rounded-2xl border border-slate-200/70 bg-slate-50/75 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words text-slate-700">
              {event.description}
            </div>
          )}
        </div>
      </section>

      {/* Participant Self-Registration Card */}
      <section className={`rounded-3xl border border-indigo-200/80 p-5 shadow-xs sm:p-6 ${cardSurface}`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <UserPlus className="h-4 w-4 text-indigo-600" />
              {t.selfRegisterTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{t.selfRegisterDesc}</p>
          </div>
          {event.defaultAmount > 0 && (
            <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 tabular-nums">
              {formatMoney(event.defaultAmount, event.currency)}
            </span>
          )}
        </div>

        <form onSubmit={handleSelfRegister} className="space-y-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <input
                type="text"
                value={selfName}
                onChange={(e) => setSelfName(e.target.value)}
                placeholder={t.selfRegisterNamePlaceholder}
                maxLength={60}
                aria-label={t.selfRegisterNameLabel}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:col-span-4">
              <button
                type="button"
                onClick={() => setSelfStatus("unpaid")}
                className={`flex items-center justify-center gap-1 rounded-xl border px-2.5 py-2.5 text-xs font-bold transition ${
                  selfStatus === "unpaid"
                    ? "border-slate-800 bg-slate-800 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Circle className="h-3.5 w-3.5 shrink-0" />
                <span>{t.statusChoiceUnpaid}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelfStatus("reported")}
                className={`flex items-center justify-center gap-1 rounded-xl border px-2.5 py-2.5 text-xs font-bold transition ${
                  selfStatus === "reported"
                    ? "border-amber-500 bg-amber-500 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Send className="h-3.5 w-3.5 shrink-0" />
                <span>{t.statusChoicePaid}</span>
              </button>
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={selfSubmitting}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {selfSubmitting ? t.selfRegisterSubmitting : t.selfRegisterSubmit}
              </button>
            </div>
          </div>

          {selfStatus === "reported" && (
            <div className="space-y-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/40 p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {SELF_PAYMENT_METHODS.map((pm) => {
                  const active = selfMethod === pm;
                  return (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setSelfMethod(active ? "" : pm)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        active
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {t.methods[pm]}
                    </button>
                  );
                })}
              </div>
              <div>
                <label
                  htmlFor="self-comment"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  {t.commentLabel}
                </label>
                <input
                  id="self-comment"
                  type="text"
                  value={selfComment}
                  onChange={(e) => setSelfComment(e.target.value)}
                  placeholder={t.commentPlaceholder}
                  maxLength={200}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {selfError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {selfError}
            </p>
          )}
          {selfNotice && (
            <p className="rounded-xl border border-[#b5e48c] bg-[#edfbe0] px-3 py-2 text-xs font-semibold text-[#1e5c15]">
              {selfNotice}
            </p>
          )}
        </form>
      </section>

      {/* Payment Instructions Card */}
      {hasPaymentGuide && (
        <section className={`rounded-3xl border border-slate-200/90 p-5 shadow-xs sm:p-6 ${cardSurface}`}>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <Wallet className="h-4 w-4 text-indigo-600" />
            {t.paymentInfoCardTitle}
          </h2>

          <div className="space-y-2.5">
            {event.bankInfo && (
              <div className="flex items-start justify-between gap-3 rounded-2xl bg-slate-50 p-3.5">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-slate-500">
                    {t.bankTransferTitle}
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm font-medium text-slate-900">
                    {event.bankInfo}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText("bank", event.bankInfo)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {copiedKey === "bank" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      {t.copied}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {t.copy}
                    </>
                  )}
                </button>
              </div>
            )}

            {event.paypayInfo && (
              <div className="flex items-start justify-between gap-3 rounded-2xl bg-rose-50/50 p-3.5 ring-1 ring-inset ring-rose-100">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-rose-600">
                    {t.paypayTitle}
                  </div>
                  <p className="mt-0.5 break-all text-sm font-medium text-slate-900">
                    {event.paypayInfo}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {paypayUrl && (
                    <a
                      href={paypayUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {t.openLink}
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => copyText("paypay", event.paypayInfo)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {copiedKey === "paypay" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        {t.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        {t.copy}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {event.paymentNote && (
              <div className="rounded-2xl bg-indigo-50/50 px-3.5 py-2.5 text-xs leading-relaxed text-indigo-950">
                <span className="mr-1.5 font-bold text-indigo-700">
                  {t.noteTitle}:
                </span>
                {event.paymentNote}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Participant List Section */}
      <section className={`rounded-3xl border border-slate-200/90 p-4 shadow-xs sm:p-6 ${cardSurface}`}>
        {/* Hint bar for friends */}
        {!event.isOrganizer && (
          <div className="mb-3 flex items-center gap-2 rounded-2xl bg-indigo-50/70 px-3.5 py-2 text-xs font-medium text-indigo-900">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
              !
            </span>
            <span>{t.tapToReportHint}</span>
          </div>
        )}

        {/* Filter Pills + Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? tab.accent
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-white text-slate-700"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative sm:w-48">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Rows */}
        <div className="mt-4 space-y-2.5">
          {filteredMembers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">
              {t.emptyFilterResult}
            </div>
          ) : (
            filteredMembers.map((m) => {
              const isCustomAmount =
                event.defaultAmount > 0 && m.amount !== event.defaultAmount;
              const isConfirmed = m.status === "confirmed";
              const isReported = m.status === "reported";

              return (
                <div
                  key={m.id}
                  onClick={() => {
                    if (!event.isOrganizer) {
                      setReportingMember(m);
                    }
                  }}
                  className={`rounded-2xl border p-3.5 transition ${
                    isConfirmed
                      ? "border-[#b5e48c] bg-[#edfbe0] shadow-xs"
                      : isReported
                      ? "border-amber-200 bg-amber-50/40"
                      : "border-slate-200/80 bg-white hover:border-indigo-200"
                  } ${!event.isOrganizer ? "cursor-pointer" : ""}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    {/* Left: Status Icon + Name + Meta */}
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="mt-0.5 shrink-0">
                        {isConfirmed ? (
                          <CheckCircle2 className="h-5 w-5 text-[#3b9b24]" />
                        ) : isReported ? (
                          <Clock className="h-5 w-5 text-amber-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-300" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-bold text-slate-900 sm:text-base">
                            {m.name}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              isConfirmed
                                ? "bg-[#d2f4b5] text-[#1e5c15]"
                                : isReported
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {isConfirmed ? t.confirmedCheckBadge : t.status[m.status]}
                          </span>
                          {m.paymentMethod && (
                            <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-200/70">
                              {t.methods[m.paymentMethod]}
                            </span>
                          )}
                        </div>

                        {/* Comment & Timestamps */}
                        {m.comment && (
                          <div className="mt-1.5 inline-flex items-start gap-1.5 rounded-xl bg-white/90 px-2.5 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200/80">
                            <MessageSquare className="mt-0.5 h-3 w-3 shrink-0 text-indigo-500" />
                            <span className="break-words">{m.comment}</span>
                          </div>
                        )}

                        {(m.reportedAt || m.confirmedAt) && (
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-500/80">
                            {m.reportedAt && (
                              <span>
                                {t.statusChoicePaid}:{" "}
                                {formatShortDateTime(m.reportedAt, locale)}
                              </span>
                            )}
                            {m.confirmedAt && (
                              <span className="font-medium text-[#2c6b21]">
                                {t.status.confirmed}:{" "}
                                {formatShortDateTime(m.confirmedAt, locale)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Amount + Action Buttons */}
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <div className="text-right">
                        <div className="text-sm font-extrabold text-slate-900 tabular-nums sm:text-base">
                          {formatMoney(m.amount, event.currency)}
                        </div>
                        {isCustomAmount && (
                          <span className="inline-block rounded bg-amber-100 px-1.5 py-0.2 text-[10px] font-semibold text-amber-800">
                            {t.customAmountBadge}
                          </span>
                        )}
                      </div>

                      {/* Buttons */}
                      <div
                        className="flex items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {event.isOrganizer ? (
                          <>
                            {!isConfirmed ? (
                              <button
                                type="button"
                                disabled={busyMemberId === m.id}
                                onClick={() => handleQuickConfirm(m)}
                                className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold shadow-xs transition active:scale-95 disabled:opacity-50 ${
                                  isReported
                                    ? "bg-[#4aa92d] text-white hover:bg-[#3b8f22]"
                                    : "border border-[#a5df79] bg-[#edfbe0] text-[#1e5c15] hover:bg-[#dff6c8]"
                                }`}
                              >
                                {isReported
                                  ? t.confirmPaymentButton
                                  : t.directConfirmButton}
                              </button>
                            ) : (
                              <span className="rounded-xl bg-[#d2f4b5] px-2.5 py-1 text-xs font-bold text-[#1e5c15]">
                                {t.confirmedCheckBadge}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setEditingMember(m)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                              aria-label={t.edit}
                              title={t.edit}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : !isConfirmed ? (
                          <button
                            type="button"
                            onClick={() => setReportingMember(m)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                              isReported
                                ? "border border-amber-300 bg-white text-amber-800 hover:bg-amber-50"
                                : "bg-indigo-600 text-white shadow-xs hover:bg-indigo-700"
                            }`}
                          >
                            {isReported ? t.editReport : t.reportButton}
                          </button>
                        ) : (
                          <span className="rounded-xl bg-[#d2f4b5] px-2.5 py-1 text-xs font-bold text-[#1e5c15]">
                            {t.confirmedCheckBadge}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Progress Bar Card */}
      <section className={`rounded-3xl border border-slate-200/90 p-5 shadow-xs sm:p-6 ${cardSurface}`}>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {t.progressTitle}
            </span>
            <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-extrabold text-[#389420] sm:text-3xl">
                {formatMoney(summary.confirmedAmount, event.currency)}
              </span>
              <span className="text-sm font-semibold text-slate-400">
                / {formatMoney(summary.totalAmount, event.currency)}
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-flex items-baseline rounded-2xl border border-[#b5e48c] bg-[#edfbe0] px-3 py-1 text-lg font-extrabold text-[#1e5c15] tabular-nums">
              {confirmedPct}%
            </span>
            <p className="mt-0.5 text-[11px] font-medium text-slate-400">
              {t.collectedOfTotal}
            </p>
          </div>
        </div>

        {/* Stacked Progress Bar */}
        <div
          className="mt-4 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={confirmedPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[#62c23c] transition-all duration-500"
            style={{ width: `${confirmedPct}%` }}
          />
          {reportedPct > 0 && (
            <div
              className="h-full bg-amber-400/90 transition-all duration-500"
              style={{ width: `${reportedPct}%` }}
            />
          )}
        </div>

        {/* Status Summary Grid */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setFilter("confirmed")}
            className="rounded-2xl border border-[#b5e48c] bg-[#edfbe0] p-2.5 text-left transition hover:border-[#7bc94a]"
          >
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#1e5c15]">
              <span className="h-2 w-2 rounded-full bg-[#4aa92d]" />
              {t.confirmedLabel}
            </div>
            <div className="mt-1 text-base font-extrabold text-[#174a10] tabular-nums">
              {summary.confirmedCount}
              <span className="ml-0.5 text-xs font-medium text-[#2c6b21]">
                {t.memberCountUnit}
              </span>
            </div>
            <div className="text-[11px] font-medium text-[#2c6b21]/85 tabular-nums">
              {formatMoney(summary.confirmedAmount, event.currency)}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFilter("reported")}
            className="rounded-2xl border border-amber-100 bg-amber-50/70 p-2.5 text-left transition hover:border-amber-300"
          >
            <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-800">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              {t.reportedLabel}
            </div>
            <div className="mt-1 text-base font-extrabold text-amber-900 tabular-nums">
              {summary.reportedCount}
              <span className="ml-0.5 text-xs font-medium text-amber-700">
                {t.memberCountUnit}
              </span>
            </div>
            <div className="text-[11px] font-medium text-amber-700/80 tabular-nums">
              {formatMoney(summary.reportedAmount, event.currency)}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFilter("unpaid")}
            className="rounded-2xl border border-slate-200/80 bg-slate-50 p-2.5 text-left transition hover:border-slate-300"
          >
            <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
              <span className="h-2 w-2 rounded-full bg-slate-300" />
              {t.unpaidLabel}
            </div>
            <div className="mt-1 text-base font-extrabold text-slate-900 tabular-nums">
              {summary.unpaidCount}
              <span className="ml-0.5 text-xs font-medium text-slate-500">
                {t.memberCountUnit}
              </span>
            </div>
            <div className="text-[11px] font-medium text-slate-500 tabular-nums">
              {formatMoney(summary.unpaidAmount, event.currency)}
            </div>
          </button>
        </div>
      </section>

      {/* Bottom Dedicated Organizer Dock (Controls visible ONLY after unlocking Organizer Mode) */}
      <section className={`rounded-3xl border border-slate-200/90 p-5 shadow-xs sm:p-6 ${cardSurface}`}>
        {!event.isOrganizer ? (
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="text-center sm:text-left">
              <div className="flex items-center justify-center gap-1.5 text-sm font-bold text-slate-800 sm:justify-start">
                <Lock className="h-4 w-4 text-slate-500" />
                <span>{t.organizerPanelTitle}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {t.organizerPanelHint}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPinModalOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
            >
              <Lock className="h-3.5 w-3.5" />
              {t.organizerMode}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {t.organizerModeActive}
                </span>
                <h2 className="text-sm font-bold text-slate-900">
                  {t.organizerPanelTitle}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleLockOrganizer}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
              >
                <Unlock className="h-3.5 w-3.5" />
                {t.lockOrganizer}
              </button>
            </div>

            {/* Organizer Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copyText("link", shareUrl)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {copiedKey === "link" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">{t.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-500" />
                    {t.copyLink}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Share2 className="h-3.5 w-3.5 text-slate-500" />
                {t.share}
              </button>

              <a
                href={`/api/events/${event.id}/csv?lang=${locale}`}
                download
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                {t.csvDownload}
              </a>

              <Link
                href={`/e/${event.id}/roulette`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
              >
                <Dices className="h-3.5 w-3.5" />
                {ROULETTE_DICTIONARIES[locale].buttonLabel}
              </Link>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-slate-500 ${refreshing ? "animate-spin" : ""}`}
                />
                {t.refresh}
              </button>

              <button
                type="button"
                onClick={() => setAddMemberOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {t.addMemberModalTitle}
              </button>

              <button
                type="button"
                onClick={() => setEditEventOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <Settings className="h-3.5 w-3.5" />
                {t.editEventModalTitle}
              </button>
            </div>

            {/* Instant Animated Pastel Background Theme Picker */}
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Palette className="h-3.5 w-3.5 text-indigo-600" />
                <span>{t.themeSectionLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {THEME_LIST.map((th) => {
                  const active = event.theme === th;
                  return (
                    <button
                      key={th}
                      type="button"
                      disabled={savingTheme}
                      onClick={() => handleSelectTheme(th)}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-semibold transition disabled:opacity-60 ${
                        active
                          ? "border-indigo-500 bg-indigo-50/80 text-indigo-800 ring-2 ring-indigo-500/20"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      <span
                        className="h-5 w-full rounded-lg border border-black/5 shadow-2xs"
                        style={{ background: EVENT_THEMES[th].swatch }}
                      />
                      <span className="truncate">{t.themes[th]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Modals */}
      <PinUnlockModal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        eventId={event.id}
        onUnlocked={(updated) => setEvent(updated)}
      />

      <ReportPaymentModal
        member={reportingMember}
        currency={event.currency}
        eventId={event.id}
        onClose={() => setReportingMember(null)}
        onUpdated={(updated) => setEvent(updated)}
      />

      <EditMemberModal
        member={editingMember}
        eventId={event.id}
        onClose={() => setEditingMember(null)}
        onUpdated={(updated) => setEvent(updated)}
      />

      <AddMemberModal
        open={addMemberOpen}
        eventId={event.id}
        defaultAmount={event.defaultAmount}
        onClose={() => setAddMemberOpen(false)}
        onUpdated={(updated) => setEvent(updated)}
      />

      <EditEventModal
        open={editEventOpen}
        event={event}
        onClose={() => setEditEventOpen(false)}
        onUpdated={(updated) => setEvent(updated)}
      />
      </div>
    </>
  );
}
