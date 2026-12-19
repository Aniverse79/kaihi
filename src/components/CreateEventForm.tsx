"use client";

import type { Gender } from "@/lib/types";
import { GenderSelect } from "./GenderSelect";
import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  Users,
  Wallet,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  ListPlus,
  Upload,
  X,
} from "lucide-react";
import { useI18n } from "./I18nProvider";
import { LocalizedDatePicker } from "./LocalizedDatePicker";
import { EVENT_THEMES, THEME_LIST } from "./EventBackdrop";
import { CoverCropModal } from "./CoverCropModal";
import { COVER_LIST, EVENT_COVERS } from "@/lib/eventCovers";
import { formatMoney } from "@/lib/i18n";
import { saveRecentEvent } from "@/lib/recent";
import type { CurrencyCode, EventCoverId, EventTheme } from "@/lib/types";

interface DraftMember {
  key: string;
  gender?: Gender;
  name: string;
  amount: string;
  isCustom: boolean;
}

function makeKey(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function CreateEventForm() {
  const router = useRouter();
  const { t } = useI18n();

  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [location, setLocation] = useState("");
  const [locationUrl, setLocationUrl] = useState("");
  const [description, setDescription] = useState("");
  const [coverIcon, setCoverIcon] = useState<EventCoverId>("bonenkai");
  const [customCover, setCustomCover] = useState("");
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const [theme, setTheme] = useState<EventTheme>("default");
  const [allowSelfCheckIn, setAllowSelfCheckIn] = useState(false);
  const [collectGender, setCollectGender] = useState(false);
  const [hideAmounts, setHideAmounts] = useState(false);
  const [currency, setCurrency] = useState<CurrencyCode>("JPY");
  const [defaultAmount, setDefaultAmount] = useState("5000");

  const [quickText, setQuickText] = useState("");
  const [members, setMembers] = useState<DraftMember[]>([
    { key: makeKey(), name: "", amount: "5000", isCustom: false },
    { key: makeKey(), name: "", amount: "5000", isCustom: false },
  ]);

  const [bankInfo, setBankInfo] = useState("");
  const [paypayInfo, setPaypayInfo] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [lineUrl, setLineUrl] = useState("");
  const [lineNote, setLineNote] = useState("");

  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleDefaultAmountChange = (value: string) => {
    const cleaned = value.replace(/[^\d]/g, "");
    setDefaultAmount(cleaned);
    setMembers((prev) =>
      prev.map((m) => (m.isCustom ? m : { ...m, amount: cleaned }))
    );
  };

  const handleBulkAdd = () => {
    const names = quickText
      .split(/[\r\n,、]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) return;

    setMembers((prev) => {
      const nonEmpty = prev.filter((m) => m.name.trim().length > 0);
      const added = names.map((name) => ({
        key: makeKey(),
        name,
        amount: defaultAmount,
        isCustom: false,
      }));
      return [...nonEmpty, ...added];
    });
    setQuickText("");
  };

  const addSingleRow = () => {
    setMembers((prev) => [
      ...prev,
      { key: makeKey(), name: "", amount: defaultAmount, isCustom: false },
    ]);
  };

  const updateMemberName = (key: string, name: string) => {
    setMembers((prev) =>
      prev.map((m) => (m.key === key ? { ...m, name } : m))
    );
  };

  const updateMemberAmount = (key: string, value: string) => {
    const cleaned = value.replace(/[^\d]/g, "");
    setMembers((prev) =>
      prev.map((m) =>
        m.key === key
          ? {
              ...m,
              amount: cleaned,
              isCustom: cleaned !== defaultAmount,
            }
          : m
      )
    );
  };

  const removeRow = (key: string) => {
    setMembers((prev) => {
      if (prev.length <= 1) {
        return [{ key: makeKey(), name: "", amount: defaultAmount, isCustom: false }];
      }
      return prev.filter((m) => m.key !== key);
    });
  };

  const validMembers = useMemo(
    () => members.filter((m) => m.name.trim().length > 0),
    [members]
  );

  const totalExpected = useMemo(
    () =>
      validMembers.reduce((sum, m) => sum + (Number(m.amount) || 0), 0),
    [validMembers]
  );

  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setPendingCoverFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError(t.errTitleRequired);
      return;
    }

    // If user typed names in quickText without clicking "Add to List", include them automatically
    let finalMembers = [...validMembers];
    if (quickText.trim()) {
      const extraNames = quickText
        .split(/[\r\n,、]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (const name of extraNames) {
        finalMembers.push({
          key: makeKey(),
          name,
          amount: defaultAmount,
          isCustom: false,
        });
      }
    }

    if (!/^\d{4}$/.test(pin)) {
      setError(t.errPinInvalid);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          eventDate: eventDate.trim(),
          eventTime: eventTime.trim(),
          location: location.trim(),
          locationUrl: locationUrl.trim(),
          description: description.trim(),
          coverIcon,
          customCover,
          theme,
          allowSelfCheckIn,
          collectGender,
          hideAmounts,
          currency,
          defaultAmount: Number(defaultAmount) || 0,
          bankInfo: bankInfo.trim(),
          paypayInfo: paypayInfo.trim(),
          paymentNote: paymentNote.trim(),
          lineUrl: lineUrl.trim(),
          lineNote: lineNote.trim(),
          pin,
          members: finalMembers.map((m) => ({
            gender: collectGender ? m.gender : undefined,
            name: m.name.trim(),
            amount: Number(m.amount) || 0,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.error === "TITLE_REQUIRED") setError(t.errTitleRequired);
        else if (data.error === "INVALID_PIN") setError(t.errPinInvalid);
        else if (data.error === "MEMBERS_REQUIRED") setError(t.errMembersRequired);
        else setError(t.errGeneric);
        setSubmitting(false);
        return;
      }

      saveRecentEvent({
        id: data.event.id,
        title: data.event.title,
        eventDate: data.event.eventDate,
        currency: data.event.currency,
        visitedAt: new Date().toISOString(),
        isCreator: true,
      });

      router.push(`/e/${data.event.id}?created=1`);
    } catch {
      setError(t.errGeneric);
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-7"
    >
      <div className="mb-6">
        <div className="flex items-center gap-2 text-indigo-600">
          <Sparkles className="h-4 w-4" />
          <span className="text-xs font-bold uppercase tracking-wider">
            {t.organizerBadge}
          </span>
        </div>
        <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
          {t.formTitle}
        </h2>
        <p className="mt-1 text-sm text-slate-500">{t.formSubtitle}</p>
      </div>

      {/* Section 1: Event Basic Info */}
      <div className="space-y-4">
        <div>
          <label
            htmlFor="event-title"
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            {t.eventNameLabel} <span className="text-rose-500">*</span>
          </label>
          <input
            id="event-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.eventNamePlaceholder}
            maxLength={120}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="event-date"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              {t.eventDateLabel}
            </label>
            <LocalizedDatePicker
              id="event-date"
              value={eventDate}
              onChange={setEventDate}
            />
          </div>

          <div>
            <label
              htmlFor="event-time"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              {t.eventTimeLabel}
            </label>
            <input
              id="event-time"
              type="text"
              value={eventTime}
              onChange={(e) => setEventTime(e.target.value)}
              placeholder={t.eventTimePlaceholder}
              maxLength={60}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="event-location"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              {t.locationLabel}
            </label>
            <input
              id="event-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t.locationPlaceholder}
              maxLength={200}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          <div>
            <label
              htmlFor="event-location-url"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              {t.locationUrlLabel}
            </label>
            <input
              id="event-location-url"
              type="url"
              value={locationUrl}
              onChange={(e) => setLocationUrl(e.target.value)}
              placeholder={t.locationUrlPlaceholder}
              maxLength={500}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">
            {t.coverSectionLabel}
          </span>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {COVER_LIST.map((cid) => {
              const active = !customCover && coverIcon === cid;
              const meta = EVENT_COVERS[cid];
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => {
                    setCustomCover("");
                    setCoverIcon(cid);
                  }}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[11px] font-semibold transition ${
                    active
                      ? "border-indigo-500 bg-indigo-50/70 text-indigo-800 ring-2 ring-indigo-500/20"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {meta.imageUrl ? (
                    <img
                      src={meta.imageUrl}
                      alt={t.covers[cid]}
                      className="h-11 w-full rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-11 w-full items-center justify-center rounded-lg bg-slate-100 text-base text-slate-400">
                      —
                    </div>
                  )}
                  <span className="w-full truncate text-center">{t.covers[cid]}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100/70">
              <Upload className="h-3.5 w-3.5" />
              <span>{t.uploadCoverButton}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleCoverFile}
                className="hidden"
              />
            </label>

            {customCover && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-indigo-300 bg-indigo-50/70 p-1.5 pr-2.5">
                <img
                  src={customCover}
                  alt={t.customCoverBadge}
                  className="h-9 w-9 rounded-lg object-cover"
                />
                <span className="text-xs font-bold text-indigo-800">
                  {t.customCoverBadge}
                </span>
                <button
                  type="button"
                  onClick={() => setCustomCover("")}
                  className="rounded-full p-0.5 text-slate-500 hover:bg-white hover:text-rose-600"
                  aria-label={t.removeUploadedCover}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="event-description"
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            {t.descriptionLabel}
          </label>
          <textarea
            id="event-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.descriptionPlaceholder}
            maxLength={1000}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="default-fee"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              {t.defaultFeeLabel}
            </label>
            <input
              id="default-fee"
              type="text"
              inputMode="numeric"
              value={defaultAmount}
              onChange={(e) => handleDefaultAmountChange(e.target.value)}
              placeholder="5000"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-900 tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          <div>
            <label
              htmlFor="currency"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              {t.currencyLabel}
            </label>
            <select
              id="currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            >
              <option value="JPY">JPY (¥)</option>
              <option value="KRW">KRW (₩)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">
            {t.themeSectionLabel}
          </span>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {THEME_LIST.map((th) => {
              const active = theme === th;
              return (
                <button
                  key={th}
                  type="button"
                  onClick={() => setTheme(th)}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-semibold transition ${
                    active
                      ? "border-indigo-500 bg-indigo-50/70 text-indigo-800 ring-2 ring-indigo-500/20"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <span
                    className="h-5 w-full rounded-lg border border-black/5"
                    style={{ background: EVENT_THEMES[th].swatch }}
                  />
                  <span className="truncate">{t.themes[th]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-700">
          <span>
            {t.selfCheckIn}
            <span className="mt-1 block text-xs font-normal text-slate-500">{t.selfCheckInHint}</span>
          </span>
          <input type="checkbox" checked={allowSelfCheckIn} onChange={e => setAllowSelfCheckIn(e.target.checked)} />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-700">
          {t.genderOption}
          <input type="checkbox" checked={collectGender} onChange={e => setCollectGender(e.target.checked)} />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
          <div>
            <div className="text-xs font-bold text-slate-800">
              {t.hideAmountsLabel}
            </div>
            <div className="text-[11px] text-slate-500">
              {t.hideAmountsDesc}
            </div>
          </div>
          <input
            type="checkbox"
            checked={hideAmounts}
            onChange={(e) => setHideAmounts(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
        </label>
      </div>

      <hr className="my-6 border-slate-100" />

      {/* Section 2: Members */}
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-indigo-600" />
              {t.membersSectionTitle}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {t.membersSectionDesc}
            </p>
          </div>
        </div>

        {/* Quick Bulk Add */}
        <div className="mb-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-3.5">
          <label
            htmlFor="quick-add"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
          >
            <ListPlus className="h-3.5 w-3.5 text-indigo-600" />
            {t.quickAddLabel}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <textarea
              id="quick-add"
              rows={2}
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              placeholder={t.quickAddPlaceholder}
              className="w-full flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
            <button
              type="button"
              onClick={handleBulkAdd}
              disabled={!quickText.trim()}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 sm:self-end sm:py-2.5"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.quickAddButton}
            </button>
          </div>
        </div>

        {/* Individual Member Rows */}
        <div className="space-y-2">
          {members.map((m, idx) => (
            <div
              key={m.key}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-2"
            >
              {collectGender && (
                <div className="order-last w-full">
                  <GenderSelect value={m.gender} onChange={gender =>
                    setMembers(rows => rows.map(row => row.key === m.key ? { ...row, gender } : row))
                  } />
                </div>
              )}
              <span className="w-5 text-center text-xs font-medium text-slate-400 tabular-nums">
                {idx + 1}
              </span>
              <input
                type="text"
                value={m.name}
                onChange={(e) => updateMemberName(m.key, e.target.value)}
                placeholder={t.memberNamePlaceholder}
                maxLength={60}
                className="min-w-0 flex-1 rounded-lg border border-transparent bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
              <div className="relative flex items-center">
                <input
                  type="text"
                  inputMode="numeric"
                  value={m.amount}
                  onChange={(e) => updateMemberAmount(m.key, e.target.value)}
                  placeholder={t.memberAmountPlaceholder}
                  className={`w-24 rounded-lg border px-2.5 py-1.5 text-right text-sm font-medium tabular-nums focus:outline-none sm:w-28 ${
                    m.isCustom
                      ? "border-amber-300 bg-amber-50/70 text-amber-900 focus:border-amber-500"
                      : "border-transparent bg-slate-50 text-slate-900 focus:border-indigo-400 focus:bg-white"
                  }`}
                />
                {m.isCustom && (
                  <span
                    title={t.customAmountBadge}
                    className="ml-1 hidden rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 sm:inline-block"
                  >
                    {t.customAmountBadge}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeRow(m.key)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                aria-label={t.delete}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={addSingleRow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5 text-indigo-600" />
            {t.addSingleMember}
          </button>

          <div className="flex items-center gap-3 rounded-xl bg-indigo-50/80 px-3 py-1.5 text-xs">
            <span className="font-medium text-indigo-900">
              {validMembers.length} {t.memberCountUnit}
            </span>
            <span className="text-indigo-300">|</span>
            <span className="text-indigo-700">{t.totalExpected}:</span>
            <span className="font-bold text-indigo-900 tabular-nums">
              {formatMoney(totalExpected, currency)}
            </span>
          </div>
        </div>
      </div>

      <hr className="my-6 border-slate-100" />

      {/* Section 3: Payment Info */}
      <div className="space-y-4">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Wallet className="h-4 w-4 text-indigo-600" />
            {t.paymentGuideSectionTitle}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {t.paymentGuideSectionDesc}
          </p>
        </div>

        <div>
          <label
            htmlFor="bank-info"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            {t.bankInfoLabel}
          </label>
          <textarea
            id="bank-info"
            rows={2}
            value={bankInfo}
            onChange={(e) => setBankInfo(e.target.value)}
            placeholder={t.bankInfoPlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          />
        </div>

        <div>
          <label
            htmlFor="paypay-info"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            {t.paypayInfoLabel}
          </label>
          <input
            id="paypay-info"
            type="text"
            value={paypayInfo}
            onChange={(e) => setPaypayInfo(e.target.value)}
            placeholder={t.paypayInfoPlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          />
        </div>

        <div>
          <label
            htmlFor="payment-note"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            {t.paymentNoteLabel}
          </label>
          <input
            id="payment-note"
            type="text"
            value={paymentNote}
            onChange={(e) => setPaymentNote(e.target.value)}
            placeholder={t.paymentNotePlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="line-url"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              {t.lineUrlLabel}
            </label>
            <input
              id="line-url"
              type="text"
              value={lineUrl}
              onChange={(e) => setLineUrl(e.target.value)}
              placeholder={t.lineUrlPlaceholder}
              maxLength={500}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#06C755] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#06C755]/10"
            />
          </div>
          <div>
            <label
              htmlFor="line-note"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              {t.lineNoteLabel}
            </label>
            <input
              id="line-note"
              type="text"
              value={lineNote}
              onChange={(e) => setLineNote(e.target.value)}
              placeholder={t.lineNotePlaceholder}
              maxLength={300}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#06C755] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#06C755]/10"
            />
          </div>
        </div>
      </div>

      <hr className="my-6 border-slate-100" />

      {/* Section 4: Organizer 4-digit PIN */}
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
        <div className="mb-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Lock className="h-4 w-4 text-indigo-600" />
            {t.pinSectionTitle} <span className="text-rose-500">*</span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">{t.pinSectionDesc}</p>
        </div>

        <div className="flex max-w-xs items-center gap-2">
          <div className="relative flex-1">
            <input
              id="organizer-pin"
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/[^\d]/g, "").slice(0, 4))}
              placeholder={t.pinPlaceholder}
              autoComplete="new-password"
              className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-center text-lg font-bold tracking-[0.5em] text-slate-900 placeholder:tracking-normal placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
            />
            <button
              type="button"
              onClick={() => setShowPin((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
              aria-label="Toggle PIN visibility"
            >
              {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{submitting ? t.creatingButton : t.createSubmitButton}</span>
        {!submitting && <ArrowRight className="h-4 w-4" />}
      </button>

      <CoverCropModal
        file={pendingCoverFile}
        onCancel={() => setPendingCoverFile(null)}
        onConfirm={(dataUrl) => {
          setCustomCover(dataUrl);
          setPendingCoverFile(null);
        }}
      />
    </form>
  );
}
