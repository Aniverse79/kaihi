"use client";

import type { Gender } from "@/lib/types";
import { GenderSelect, GenderIcon, genderTone } from "./GenderSelect";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  Dices,
  Download,
  ExternalLink,
  EyeOff,
  Image as ImageIcon,
  Lock,
  MapPin,
  MessageSquare,
  Palette,
  Pencil,
  RefreshCw,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import { useI18n } from "./I18nProvider";
import { EVENT_THEMES, EventBackdrop, THEME_LIST } from "./EventBackdrop";
import { CoverCropModal } from "./CoverCropModal";
import { EventQrCode } from "./EventQrCode";
import { COVER_LIST, EVENT_COVERS } from "@/lib/eventCovers";
import {
  extractFirstUrl,
  formatEventDateWithWeekday,
  formatMoney,
  formatShortDateTime,
} from "@/lib/i18n";
import { removeRecentEvent, saveRecentEvent } from "@/lib/recent";
import {
  AddMemberModal,
  EditEventModal,
  EditMemberModal,
  PinUnlockModal,
  ReportPaymentModal,
} from "./EventModals";
import {
  DEFAULT_SECTION_ORDER,
  type EventCoverId,
  type EventDTO,
  type EventSectionKey,
  type EventTheme,
  type MemberDTO,
  type PaymentMethod,
  type PaymentStatus,
} from "@/lib/types";

type FilterTab = "all" | PaymentStatus;
const SELF_PAYMENT_METHODS: PaymentMethod[] = ["paypay", "bank", "cash", "other"];

export function EventBoard({ initialEvent }: { initialEvent: EventDTO }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [event, setEvent] = useState<EventDTO>(initialEvent);
  const [expanded, setExpanded] = useState(false);
  const [selfGender, setSelfGender] = useState<Gender>("");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [savingOption, setSavingOption] = useState(false);
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const [coverUploadError, setCoverUploadError] = useState<string | null>(null);
  const [deletingEvent, setDeletingEvent] = useState(false);
  const [genderMenu, setGenderMenu] = useState<number | null>(null);
  const [failedMember, setFailedMember] = useState<number | null>(null);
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

  // Quick organizer LINE form state
  const [draftLineUrl, setDraftLineUrl] = useState(initialEvent.lineUrl || "");
  const [draftLineNote, setDraftLineNote] = useState(initialEvent.lineNote || "");
  const [lineSavedNotice, setLineSavedNotice] = useState(false);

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
      // ignore clipboard failure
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
        // fallback to copy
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

  // Generic optimistic patch for organizer quick settings (theme, cover, hideAmounts, sectionOrder)
  const patchEventOption = async (
    optimistic: Partial<EventDTO>,
    payload: Record<string, unknown>
  ) => {
    if (savingOption) return;
    const prev = event;
    setEvent((cur) => ({ ...cur, ...optimistic }));
    setSavingOption(true);
    try {
      const res = await fetch(`/api/events/${event.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setEvent(data.event);
      } else {
        setEvent(prev);
      }
    } catch {
      setEvent(prev);
    } finally {
      setSavingOption(false);
    }
  };

  const handleSelectTheme = (nextTheme: EventTheme) => {
    if (event.theme === nextTheme) return;
    patchEventOption({ theme: nextTheme }, { theme: nextTheme });
  };

  const handleSelectCover = (nextCover: EventCoverId) => {
    if (!event.customCover && event.coverIcon === nextCover) return;
    setCoverUploadError(null);
    patchEventOption(
      { coverIcon: nextCover, customCover: "" },
      { coverIcon: nextCover, customCover: "" }
    );
  };

  const handleUploadCustomCover = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setCoverUploadError(null);
    setPendingCoverFile(file);
  };

  const handleConfirmCroppedCover = async (dataUrl: string) => {
    setPendingCoverFile(null);
    await patchEventOption({ customCover: dataUrl }, { customCover: dataUrl });
  };

  const handleClearCustomCover = () => {
    setCoverUploadError(null);
    patchEventOption({ customCover: "" }, { customCover: "" });
  };

  const handleDeleteEvent = async () => {
    if (!window.confirm(t.deleteEventConfirm)) return;
    setDeletingEvent(true);
    try {
      const res = await fetch(`/api/events/${event.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        removeRecentEvent(event.id);
        router.push("/");
        router.refresh();
      } else {
        setDeletingEvent(false);
      }
    } catch {
      setDeletingEvent(false);
    }
  };

  const handleToggleHideAmounts = () => {
    const next = !event.hideAmounts;
    patchEventOption({ hideAmounts: next }, { hideAmounts: next });
  };

  const sectionOrder: EventSectionKey[] =
    event.sectionOrder && event.sectionOrder.length > 0
      ? event.sectionOrder
      : DEFAULT_SECTION_ORDER;

  const handleMoveSection = (key: EventSectionKey, direction: -1 | 1) => {
    const idx = sectionOrder.indexOf(key);
    if (idx === -1) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= sectionOrder.length) return;
    const nextOrder = [...sectionOrder];
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, moved);
    patchEventOption({ sectionOrder: nextOrder }, { sectionOrder: nextOrder });
  };

  useEffect(() => {
    setDraftLineUrl(event.lineUrl || "");
    setDraftLineNote(event.lineNote || "");
  }, [event.lineUrl, event.lineNote]);

  const handleSaveLine = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextUrl = draftLineUrl.trim();
    const nextNote = draftLineNote.trim();
    await patchEventOption(
      { lineUrl: nextUrl, lineNote: nextNote },
      { lineUrl: nextUrl, lineNote: nextNote }
    );
    setLineSavedNotice(true);
    window.setTimeout(() => setLineSavedNotice(false), 2000);
  };

  const quickUpdate = async (
    member: MemberDTO,
    change: { status: "confirmed" } | { attended: boolean } | { gender: Gender }
  ) => {
    setFailedMember(null);
    setBusyMemberId(member.id);
    try {
      const res = await fetch(`/api/events/${event.id}/members/${member.id}`, {
        method: event.isOrganizer ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      });
      if (!res.ok) throw new Error("Member update failed");
      const data = await res.json();
      setEvent(current => current.isOrganizer === data.event.isOrganizer ? data.event : current);
      setGenderMenu(null);
    } catch {
      setFailedMember(member.id);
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
          gender: event.collectGender ? selfGender : undefined,
          name: selfName.trim(),
          status: selfStatus,
          paymentMethod: selfStatus === "reported" ? selfMethod : "",
          comment: selfStatus === "reported" ? selfComment.trim() : "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSelfError(
          data.error === "NAME_REQUIRED" ? t.errNameRequired : t.errGeneric
        );
        return;
      }
      setEvent(data.event);
      setSelfGender("");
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
  const confirmedPct = event.hideAmounts
    ? summary.totalCount > 0
      ? Math.round((summary.confirmedCount / summary.totalCount) * 100)
      : 0
    : summary.totalAmount > 0
    ? Math.min(
        100,
        Math.round((summary.confirmedAmount / summary.totalAmount) * 100)
      )
    : summary.totalCount > 0
    ? Math.round((summary.confirmedCount / summary.totalCount) * 100)
    : 0;

  const reportedPct = event.hideAmounts
    ? summary.totalCount > 0
      ? Math.min(
          100 - confirmedPct,
          Math.round((summary.reportedCount / summary.totalCount) * 100)
        )
      : 0
    : summary.totalAmount > 0
    ? Math.min(
        100 - confirmedPct,
        Math.round((summary.reportedAmount / summary.totalAmount) * 100)
      )
    : 0;

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = event.members.filter((m) => {
      if (filter !== "all" && m.status !== filter) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.comment.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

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
  const paypayCleanText = paypayUrl
    ? event.paypayInfo.replace(paypayUrl, "").trim()
    : event.paypayInfo.trim();

  const lineLinkUrl = extractFirstUrl(event.lineUrl);
  const lineCleanId = lineLinkUrl
    ? event.lineUrl.replace(lineLinkUrl, "").trim()
    : event.lineUrl.trim();
  const hasLineCard = Boolean(event.lineUrl.trim());

  // Separate clean address vs map URL (backward-compatible if URL was pasted into location)
  const fallbackLocationUrl = extractFirstUrl(event.location);
  const resolvedMapUrl = event.locationUrl.trim() || fallbackLocationUrl || "";
  const cleanedAddress = fallbackLocationUrl
    ? event.location.replace(fallbackLocationUrl, "").trim()
    : event.location.trim();
  const hasLocationBar = Boolean(cleanedAddress || resolvedMapUrl);

  const coverMeta = EVENT_COVERS[event.coverIcon] ?? EVENT_COVERS.none;
  const activeCoverSrc = event.customCover || coverMeta.imageUrl;

  const menuClass = "inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 [&_svg]:size-3.5 [&_svg]:text-slate-500";
  const cardSurface =
    event.theme && event.theme !== "default"
      ? "bg-white/90 backdrop-blur-md"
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

  // Small floating ▲ / ▼ controls displayed on cards when Organizer Mode is active
  const renderReorderControls = (key: EventSectionKey) => {
    if (!event.isOrganizer) return null;
    const idx = sectionOrder.indexOf(key);
    return (
      <div className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50/90 p-0.5">
        <button
          type="button"
          disabled={savingOption || idx <= 0}
          onClick={() => handleMoveSection(key, -1)}
          className="flex h-6 w-6 items-center justify-center rounded-md text-slate-600 transition hover:bg-white hover:text-indigo-600 disabled:opacity-30"
          title={t.moveUp}
          aria-label={t.moveUp}
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={savingOption || idx >= sectionOrder.length - 1}
          onClick={() => handleMoveSection(key, 1)}
          className="flex h-6 w-6 items-center justify-center rounded-md text-slate-600 transition hover:bg-white hover:text-indigo-600 disabled:opacity-30"
          title={t.moveDown}
          aria-label={t.moveDown}
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  };

  // Render each reorderable section cleanly
  const renderSection = (key: EventSectionKey): React.ReactNode => {
    if (key === "register") {
      return (
        <section
          key="register"
          className={`rounded-3xl border border-indigo-200/80 p-5 shadow-xs sm:p-6 ${cardSurface}`}
        >
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <UserPlus className="h-4 w-4 text-indigo-600" />
                {t.selfRegisterTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {t.selfRegisterDesc}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {event.defaultAmount > 0 && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 tabular-nums">
                  {formatMoney(event.defaultAmount, event.currency)}
                </span>
              )}
              {renderReorderControls("register")}
            </div>
          </div>

          <form onSubmit={handleSelfRegister} className="space-y-3">
            {event.collectGender && <GenderSelect value={selfGender} onChange={setSelfGender} />}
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
                  {selfSubmitting
                    ? t.selfRegisterSubmitting
                    : t.selfRegisterSubmit}
                </button>
              </div>
            </div>

            {selfStatus === "reported" && (
              <div className="space-y-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/40 p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {SELF_PAYMENT_METHODS.map((pm) => {
                    const active = selfMethod === pm;
                    const isPaypay = pm === "paypay";
                    return (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => {
                          if (isPaypay) {
                            setSelfMethod("paypay");
                            if (paypayUrl) {
                              window.open(
                                paypayUrl,
                                "_blank",
                                "noopener,noreferrer"
                              );
                            }
                            return;
                          }
                          setSelfMethod(active ? "" : pm);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500/20"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {isPaypay && (
                          <img
                            src="/icons/paypay.png"
                            alt="PayPay"
                            className="h-4 w-4 rounded-sm object-contain"
                          />
                        )}
                        <span>{t.methods[pm]}</span>
                        {isPaypay && paypayUrl && (
                          <ExternalLink className="h-3 w-3 text-rose-500" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {paypayUrl && (
                  <p className="text-[11px] font-medium text-rose-600">
                    {t.paypayTapHint}
                  </p>
                )}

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
      );
    }

    if (key === "payment") {
      if (!hasPaymentGuide) return null;
      return (
        <section
          key="payment"
          className={`rounded-3xl border border-slate-200/90 p-5 shadow-xs sm:p-6 ${cardSurface}`}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Wallet className="h-4 w-4 text-indigo-600" />
              {t.paymentInfoCardTitle}
            </h2>
            {renderReorderControls("payment")}
          </div>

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
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-rose-50/60 p-3.5 ring-1 ring-inset ring-rose-100">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-xs ring-1 ring-rose-100">
                    <img
                      src="/icons/paypay.png"
                      alt="PayPay"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-rose-600">
                      {t.paypayTitle}
                    </div>
                    <p className="mt-0.5 break-words text-sm font-bold text-slate-900">
                      {paypayCleanText || t.paypayCleanLabel}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {paypayUrl && (
                    <a
                      href={paypayUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-rose-700"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {t.openLink}
                    </a>
                  )}
                  {!paypayUrl && (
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
                  )}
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
      );
    }

    if (key === "members") {
      return (
        <section
          id="member-list"
          key="members"
          className={`rounded-3xl border border-slate-200/90 p-4 shadow-xs sm:p-6 ${cardSurface}`}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            {!event.isOrganizer ? (
              <div className="flex flex-1 items-center gap-2 rounded-2xl bg-indigo-50/70 px-3.5 py-2 text-xs font-medium text-indigo-900">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                  !
                </span>
                <span>{t.tapToReportHint}</span>
              </div>
            ) : (
              <h2 className="text-sm font-bold text-slate-900">
                {t.sectionNames.members}
              </h2>
            )}
            {event.isOrganizer && (
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                {t.attended} {event.members.filter(m => m.attended).length} / {event.members.length}
              </span>
            )}
            {renderReorderControls("members")}
          </div>
          {event.collectGender && event.isOrganizer && (
            <div className="mb-3 flex flex-wrap gap-2 text-xs font-medium text-slate-700">
              {(["male", "female", ""] as const).map(gender => (
                <span key={gender} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${genderTone(gender)}`}>
                  <GenderIcon value={gender} />
                  {gender ? t[gender] : t.unspecified} {event.members.filter(m => (m.gender ?? "") === gender).length}
                </span>
              ))}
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
                        active
                          ? "bg-white/20 text-white"
                          : "bg-white text-slate-700"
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
              (expanded ? filteredMembers : filteredMembers.slice(0, 10)).map((m) => {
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
                            {event.isOrganizer && event.collectGender && (
                              <button
                                type="button"
                                aria-label={m.name + " · " + (m.gender ? t[m.gender] : t.unspecified) + " · " + t.edit}
                                title={m.gender ? t[m.gender] : t.unspecified}
                                aria-expanded={genderMenu === m.id}
                                disabled={busyMemberId !== null}
                                onClick={() => setGenderMenu(genderMenu === m.id ? null : m.id)}
                                className={`inline-flex size-8 items-center justify-center rounded-full transition hover:brightness-95 ${genderTone(m.gender)}`}
                              >
                                <GenderIcon value={m.gender} />
                              </button>
                            )}



                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                isConfirmed
                                  ? "bg-[#d2f4b5] text-[#1e5c15]"
                                  : isReported
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {isConfirmed
                                ? t.confirmedCheckBadge
                                : t.status[m.status]}
                            </span>
                            {m.paymentMethod && (
                              <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-200/70">
                                {t.methods[m.paymentMethod]}
                              </span>
                            )}
                          </div>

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
                                  {t.reportedLabel}:{" "}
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
                        {(event.isOrganizer || event.allowSelfCheckIn) && (
                          <div onClick={e => e.stopPropagation()}>
                            <button
                              type="button"
                              aria-pressed={!!m.attended}
                              aria-label={m.name + " · " + (m.attended ? (event.isOrganizer ? t.undoAttendance : t.attended) : t.checkIn)}
                              title={m.attended && event.isOrganizer ? t.undoAttendance : undefined}
                              disabled={busyMemberId !== null || (!event.isOrganizer && m.attended)}
                              onClick={e => {
                                e.stopPropagation();
                                if (!event.isOrganizer && !window.confirm(m.name + "\n" + t.confirmCheckIn)) return;
                                quickUpdate(m, { attended: !m.attended });
                              }}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3 text-xs font-bold text-teal-800 transition hover:bg-teal-50 aria-pressed:border-teal-700 aria-pressed:bg-teal-700 aria-pressed:text-white disabled:opacity-60"
                            >
                              {m.attended ? <CheckCircle2 className="size-4" /> : <Circle className="size-4" />}
                              {m.attended ? t.attended : t.checkIn}
                            </button>
                          </div>
                        )}

                        <div
                          className="flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {event.isOrganizer ? (
                            <>
                              {!isConfirmed ? (
                                <button
                                  type="button"
                                  disabled={busyMemberId !== null}
                                  onClick={() => quickUpdate(m, { status: "confirmed" })}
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
                    {event.isOrganizer && event.collectGender && genderMenu === m.id && (
                      <div className="mt-3 border-t border-slate-200 pt-3">
                        <GenderSelect compact value={m.gender} disabled={busyMemberId !== null}
                          onChange={gender => quickUpdate(m, { gender })} />
                      </div>
                    )}
                    {failedMember === m.id && <p role="alert" className="mt-2 text-xs text-rose-700">{t.errGeneric}</p>}
                  </div>
                );
              })
            )}
          </div>
          {filteredMembers.length > 10 && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => {
                if (expanded) document.getElementById("member-list")?.scrollIntoView({ block: "start" });
                setExpanded(!expanded);
              }}
              className="mt-3 w-full rounded-xl border border-indigo-100 bg-indigo-50 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              {expanded ? t.collapseList : t.expandList + " (" + filteredMembers.length + ")"}
            </button>
          )}
        </section>
      );
    }

    if (key === "progress") {
      return (
        <section
          key="progress"
          className={`rounded-3xl border border-slate-200/90 p-5 shadow-xs sm:p-6 ${cardSurface}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {t.progressTitle}
                </span>
                {event.hideAmounts && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    <EyeOff className="h-3 w-3" />
                    {t.amountsHiddenNote}
                  </span>
                )}
              </div>

              <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                {event.hideAmounts ? (
                  <>
                    <span className="text-2xl font-extrabold text-[#389420] sm:text-3xl">
                      {summary.confirmedCount}
                      {t.memberCountUnit}
                    </span>
                    <span className="text-sm font-semibold text-slate-400">
                      / {summary.totalCount}
                      {t.memberCountUnit}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-2xl font-extrabold text-[#389420] sm:text-3xl">
                      {formatMoney(summary.confirmedAmount, event.currency)}
                    </span>
                    <span className="text-sm font-semibold text-slate-400">
                      / {formatMoney(summary.totalAmount, event.currency)}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2">
              <div className="text-right">
                <span className="inline-flex items-baseline rounded-2xl border border-[#b5e48c] bg-[#edfbe0] px-3 py-1 text-lg font-extrabold text-[#1e5c15] tabular-nums">
                  {confirmedPct}%
                </span>
                <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                  {t.collectedOfTotal}
                </p>
              </div>
              {renderReorderControls("progress")}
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
              {!event.hideAmounts && (
                <div className="text-[11px] font-medium text-[#2c6b21]/85 tabular-nums">
                  {formatMoney(summary.confirmedAmount, event.currency)}
                </div>
              )}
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
              {!event.hideAmounts && (
                <div className="text-[11px] font-medium text-amber-700/80 tabular-nums">
                  {formatMoney(summary.reportedAmount, event.currency)}
                </div>
              )}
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
              {!event.hideAmounts && (
                <div className="text-[11px] font-medium text-slate-500 tabular-nums">
                  {formatMoney(summary.unpaidAmount, event.currency)}
                </div>
              )}
            </button>
          </div>
        </section>
      );
    }

    if (key === "line") {
      if (!hasLineCard) return null;
      return (
        <section
          key="line"
          className={`rounded-3xl border border-[#06C755]/30 p-5 shadow-xs sm:p-6 ${cardSurface}`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              {/* Official LINE green badge icon */}
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#06C755] text-white shadow-md shadow-[#06C755]/25">
                <svg
                  viewBox="0 0 24 24"
                  className="h-7 w-7 fill-current"
                  aria-hidden="true"
                >
                  <path d="M12 3C6.48 3 2 6.58 2 11c0 2.54 1.48 4.8 3.8 6.28-.14.52-.54 1.98-.62 2.28-.1.36.13.36.28.26.12-.08 1.88-1.26 2.64-1.78.92.25 1.9.38 2.9.38 5.52 0 10-3.58 10-8s-4.48-8-10-8zm-3.2 9.8H6.5a.6.6 0 0 1-.6-.6V8.8a.6.6 0 1 1 1.2 0v2.8h1.7a.6.6 0 1 1 0 1.2zm2.1-.6a.6.6 0 1 1-1.2 0V8.8a.6.6 0 1 1 1.2 0v3.4zm4.9 0a.6.6 0 0 1-.42.57.62.62 0 0 1-.67-.22l-1.91-2.55v2.2a.6.6 0 1 1-1.2 0V8.8a.6.6 0 0 1 1.08-.36l1.92 2.56V8.8a.6.6 0 1 1 1.2 0v3.4zm3.4-2.2a.6.6 0 1 1 0 1.2h-1.4v.4h1.4a.6.6 0 1 1 0 1.2h-2a.6.6 0 0 1-.6-.6V8.8a.6.6 0 0 1 .6-.6h2a.6.6 0 1 1 0 1.2h-1.4v.6h1.4z" />
                </svg>
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                  {t.lineCardTitle}
                </h2>
                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-600">
                  {event.lineNote || t.lineCardDefaultDesc}
                </p>
                {!lineLinkUrl && lineCleanId && (
                  <p className="mt-1.5 inline-flex items-center rounded-lg bg-[#06C755]/10 px-2.5 py-1 text-xs font-bold text-[#04883a]">
                    ID: {lineCleanId}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2">
              {lineLinkUrl ? (
                <a
                  href={lineLinkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#06C755] px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-[#06C755]/25 transition hover:bg-[#05b34c] active:scale-95 sm:text-sm"
                >
                  <span>{t.lineAddButton}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => copyText("line", lineCleanId)}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-[#06C755] px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-[#06C755]/25 transition hover:bg-[#05b34c]"
                >
                  {copiedKey === "line" ? (
                    <>
                      <Check className="h-4 w-4" />
                      {t.copied}
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      {t.copy}
                    </>
                  )}
                </button>
              )}
              {renderReorderControls("line")}
            </div>
          </div>
        </section>
      );
    }

    if (key === "game") {
      return (
        <section
          key="game"
          className={`relative overflow-hidden rounded-3xl border border-fuchsia-200/80 p-5 shadow-xs sm:p-6 ${cardSurface}`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-white shadow-md shadow-indigo-500/20">
                <Dices className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                    {t.gameCardTitle}
                  </h2>
                  <span className="rounded-full bg-fuchsia-50 px-2 py-0.5 text-[10px] font-bold text-fuchsia-700 ring-1 ring-inset ring-fuchsia-200">
                    FREE FOR ALL
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {t.gameCardDesc}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2">
              <Link
                href={`/e/${event.id}/roulette`}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:opacity-95 active:scale-95 sm:text-sm"
              >
                <Dices className="h-4 w-4" />
                <span>{t.gameCardButton}</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              {renderReorderControls("game")}
            </div>
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <>
      <EventBackdrop theme={event.theme} />
      <div className="relative z-10 space-y-4">
        {event.isOrganizer && (
        <section
          id="organizer-panel"
          className={`rounded-3xl border border-slate-200/90 p-5 shadow-xs sm:p-6 ${cardSurface}`}
        >
            <div className="space-y-5">
              {/* Prominent Header + Large High-Visibility Exit Organizer Mode Button */}
              <div className="space-y-3">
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
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-rose-600/25 transition hover:bg-rose-700 active:scale-[0.99] sm:text-base"
                >
                  <Unlock className="h-5 w-5" />
                  <span>{t.lockOrganizer}</span>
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

                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-slate-500 ${
                      refreshing ? "animate-spin" : ""
                    }`}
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

              {/* Privacy Toggle: Hide Total Amount */}
              <div className="border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={savingOption}
                  onClick={handleToggleHideAmounts}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                    event.hideAmounts
                      ? "border-indigo-300 bg-indigo-50/70"
                      : "border-slate-200 bg-slate-50/60 hover:bg-slate-100/70"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <EyeOff
                      className={`h-4 w-4 shrink-0 ${
                        event.hideAmounts ? "text-indigo-600" : "text-slate-400"
                      }`}
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {t.hideAmountsLabel}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {t.hideAmountsDesc}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                      event.hideAmounts ? "bg-indigo-600" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                        event.hideAmounts ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </span>
                </button>
              </div>

              {/* Quick Cover Illustration + Custom Image Upload Picker */}
              <div className="border-t border-slate-100 pt-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <ImageIcon className="h-3.5 w-3.5 text-indigo-600" />
                  <span>{t.coverSectionLabel}</span>
                </div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {COVER_LIST.map((cid) => {
                    const active = !event.customCover && event.coverIcon === cid;
                    const meta = EVENT_COVERS[cid];
                    return (
                      <button
                        key={cid}
                        type="button"
                        disabled={savingOption}
                        onClick={() => handleSelectCover(cid)}
                        className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[10px] font-semibold transition disabled:opacity-60 ${
                          active
                            ? "border-indigo-500 bg-indigo-50/80 text-indigo-800 ring-2 ring-indigo-500/20"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {meta.imageUrl ? (
                          <img
                            src={meta.imageUrl}
                            alt={t.covers[cid]}
                            className="h-10 w-full rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-full items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                            —
                          </div>
                        )}
                        <span className="w-full truncate text-center">
                          {t.covers[cid]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/60 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100/80">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{t.uploadCoverButton}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={savingOption}
                      onChange={handleUploadCustomCover}
                      className="hidden"
                    />
                  </label>

                  {event.customCover && (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-indigo-300 bg-indigo-50/80 p-1.5 pr-2.5">
                      <img
                        src={event.customCover}
                        alt={t.customCoverBadge}
                        className="h-8 w-8 rounded-lg object-cover"
                      />
                      <span className="text-xs font-bold text-indigo-800">
                        {t.customCoverBadge}
                      </span>
                      <button
                        type="button"
                        disabled={savingOption}
                        onClick={handleClearCustomCover}
                        className="rounded-full p-0.5 text-slate-500 hover:bg-white hover:text-rose-600"
                        aria-label={t.removeUploadedCover}
                        title={t.removeUploadedCover}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {coverUploadError && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">
                    {coverUploadError}
                  </p>
                )}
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
                        disabled={savingOption}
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

              {/* Host LINE Card Quick Setup */}
              <div className="border-t border-slate-100 pt-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#06C755] text-[10px] font-black text-white">
                    L
                  </span>
                  <span>{t.lineSectionSetupTitle}</span>
                </div>
                <form onSubmit={handleSaveLine} className="space-y-2">
                  <input
                    type="text"
                    value={draftLineUrl}
                    onChange={(e) => setDraftLineUrl(e.target.value)}
                    placeholder={t.lineUrlPlaceholder}
                    maxLength={500}
                    aria-label={t.lineUrlLabel}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#06C755] focus:bg-white focus:outline-none"
                  />
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={draftLineNote}
                      onChange={(e) => setDraftLineNote(e.target.value)}
                      placeholder={t.lineNotePlaceholder}
                      maxLength={300}
                      aria-label={t.lineNoteLabel}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#06C755] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={savingOption}
                      className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#06C755] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#05b34c] disabled:opacity-50"
                    >
                      {t.save}
                    </button>
                  </div>
                  {lineSavedNotice && (
                    <p className="text-xs font-semibold text-[#04883a]">
                      ✓ {t.lineSavedHint}
                    </p>
                  )}
                </form>
              </div>

              {/* Section Order Customizer */}
              <div className="border-t border-slate-100 pt-4">
                <div className="mb-2 text-xs font-bold text-slate-700">
                  {t.sectionOrderLabel}
                </div>
                <div className="space-y-1.5">
                  {sectionOrder.map((secKey, idx) => (
                    <div
                      key={secKey}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 font-semibold text-slate-700">
                        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-white text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">
                          {idx + 1}
                        </span>
                        <span>{t.sectionNames[secKey]}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={savingOption || idx === 0}
                          onClick={() => handleMoveSection(secKey, -1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-30"
                          aria-label={t.moveUp}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            savingOption || idx === sectionOrder.length - 1
                          }
                          onClick={() => handleMoveSection(secKey, 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-30"
                          aria-label={t.moveDown}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Danger Zone: Permanently Delete Event (+ Uploaded Cover & Members) */}
              <div className="border-t border-rose-100 pt-4">
                <div className="rounded-2xl border border-rose-200/80 bg-rose-50/50 p-3.5">
                  <p className="text-[11px] leading-relaxed text-rose-700">
                    {t.deleteEventDesc}
                  </p>
                  <button
                    type="button"
                    disabled={deletingEvent}
                    onClick={handleDeleteEvent}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>
                      {deletingEvent ? t.deletingEvent : t.deleteEventButton}
                    </span>
                  </button>
                </div>
              </div>
            </div>
        </section>
        )}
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

        {/* Illustrated Event Invitation Header Card (Inspired by User Mockup) */}
        <section
          className={`overflow-hidden rounded-3xl border border-amber-200/70 shadow-sm ${cardSurface}`}
        >
          <div className="flex flex-col sm:flex-row">
            {/* Optional Left/Top Event Cover Illustration or Custom Uploaded Photo */}
            {activeCoverSrc && (
              <div className="relative h-48 w-full shrink-0 overflow-hidden bg-amber-50 sm:h-auto sm:w-52 md:w-56">
                <img
                  src={activeCoverSrc}
                  alt={event.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col justify-center p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {event.isOrganizer && (
                    <div className="mb-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {t.organizerModeActive}
                      </span>
                    </div>
                  )}

                  <h1 className="break-words text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                    {event.title}
                  </h1>
                </div>

                {/* Scannable Mini QR Code -> Tap to Enlarge */}
                <EventQrCode url={shareUrl} title={event.title} />
              </div>

              {/* Prominent Date+Weekday+Time Badge & Styled Google Map Bar */}
              {(event.eventDate || event.eventTime || hasLocationBar) && (
                <div className="mt-3.5 flex flex-wrap items-stretch gap-2.5">
                  {(event.eventDate || event.eventTime) && (
                    <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-200/90 bg-amber-50/90 px-3.5 py-2 text-sm font-extrabold text-slate-900 shadow-2xs sm:text-base">
                      <Calendar className="h-4 w-4 shrink-0 text-amber-600" />
                      <span className="tabular-nums">
                        {[
                          event.eventDate
                            ? formatEventDateWithWeekday(event.eventDate, locale)
                            : "",
                          event.eventTime,
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      </span>
                    </div>
                  )}

                  {hasLocationBar && (
                    <div className="relative flex min-w-[260px] flex-1 items-center justify-between gap-2 overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/90 py-1.5 pl-3.5 pr-2">
                      <div className="z-10 flex min-w-0 items-center gap-1.5 text-xs font-bold text-slate-700 sm:text-sm">
                        <MapPin className="h-4 w-4 shrink-0 text-rose-500" />
                        <span className="break-words">
                          {cleanedAddress || t.openMapButton}
                        </span>
                      </div>

                      {resolvedMapUrl && (
                        <div className="relative z-10 flex shrink-0 items-center gap-2">
                          {/* Stylized mini-map accent + Google Map button */}
                          <a
                            href={resolvedMapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-800 shadow-xs transition hover:border-indigo-300 hover:text-indigo-700"
                          >
                            <span>{t.openMapButton}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-indigo-600" />
                          </a>
                          <a
                            href={resolvedMapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t.openMapButton}
                            className="relative hidden h-9 w-14 overflow-hidden rounded-xl border border-slate-200/80 bg-[#edf2f7] sm:flex sm:items-center sm:justify-center"
                          >
                            {/* Subtle decorative mini-map street lines */}
                            <svg
                              viewBox="0 0 64 40"
                              className="absolute inset-0 h-full w-full opacity-75"
                              aria-hidden="true"
                            >
                              <rect width="64" height="40" fill="#eef4ee" />
                              <path
                                d="M0 12 L64 26 M18 0 L34 40 M46 0 L38 40"
                                stroke="#ffffff"
                                strokeWidth="4"
                                fill="none"
                              />
                              <path
                                d="M44 0 L64 16"
                                stroke="#bae6fd"
                                strokeWidth="6"
                                fill="none"
                              />
                            </svg>
                            <MapPin className="relative z-10 h-5 w-5 fill-rose-500 text-rose-600 drop-shadow-xs" />
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Warm Quote Box for Event Description */}
              {event.description && (
                <div className="mt-3.5 flex items-start gap-2 rounded-2xl border border-amber-200/70 bg-amber-50/45 px-4 py-3 text-sm leading-relaxed text-slate-800">
                  <span
                    aria-hidden="true"
                    className="select-none font-serif text-xl leading-none text-amber-400"
                  >
                    “
                  </span>
                  <p className="flex-1 whitespace-pre-wrap break-words font-medium">
                    {event.description}
                  </p>
                  <span
                    aria-hidden="true"
                    className="self-end select-none font-serif text-xl leading-none text-amber-400"
                  >
                    ”
                  </span>
                </div>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className={menuClass}
                  onClick={handleRefresh}
                  disabled={refreshing}
                  aria-busy={refreshing}
                >
                  <RefreshCw className={refreshing ? "animate-spin" : ""} />
                  {t.refresh}
                </button>
                <button type="button" className={menuClass} onClick={handleShare}>
                  {copiedKey === "link" ? <Check /> : <Share2 />}
                  {copiedKey === "link" ? t.copied : t.share}
                </button>
                {event.isOrganizer ? (
                  <a href="#organizer-panel" className={menuClass}>
                    <ShieldCheck />
                    {t.organizerModeActive}
                  </a>
                ) : (
                  <button
                    type="button"
                    className={menuClass}
                    onClick={() => setPinModalOpen(true)}
                  >
                    <Lock />
                    {t.organizerMode}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Dynamic Reorderable Sections */}
        {sectionOrder.map((secKey) => renderSection(secKey))}

        {!event.isOrganizer && (
        <section

          className={`rounded-3xl border border-slate-200/90 p-5 shadow-xs sm:p-6 ${cardSurface}`}
        >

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
        </section>
        )}

        {/* Modals */}
        <PinUnlockModal
          open={pinModalOpen}
          onClose={() => setPinModalOpen(false)}
          eventId={event.id}
          onUnlocked={(updated) => { setEvent(updated); window.scrollTo(0, 0); }}
        />

        <ReportPaymentModal
          member={reportingMember}
          currency={event.currency}
          eventId={event.id}
          paypayUrl={paypayUrl}
          onClose={() => setReportingMember(null)}
          onUpdated={(updated) => setEvent(updated)}
        />

        <EditMemberModal
          collectGender={event.collectGender}
          member={editingMember}
          eventId={event.id}
          onClose={() => setEditingMember(null)}
          onUpdated={(updated) => setEvent(updated)}
        />

        <AddMemberModal
          collectGender={event.collectGender}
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

        <CoverCropModal
          file={pendingCoverFile}
          onCancel={() => setPendingCoverFile(null)}
          onConfirm={handleConfirmCroppedCover}
        />
      </div>
    </>
  );
}
