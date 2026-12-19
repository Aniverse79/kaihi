"use client";

import type { Gender } from "@/lib/types";
import { GenderSelect } from "./GenderSelect";
import React, { useEffect, useState } from "react";
import {
  X,
  Lock,
  Send,
  Trash2,
  CheckCircle2,
  Clock,
  Circle,
  UserPlus,
  Settings,
  ExternalLink,
  Upload,
} from "lucide-react";
import { useI18n } from "./I18nProvider";
import { LocalizedDatePicker } from "./LocalizedDatePicker";
import { EVENT_THEMES, THEME_LIST } from "./EventBackdrop";
import { CoverCropModal } from "./CoverCropModal";
import { COVER_LIST, EVENT_COVERS } from "@/lib/eventCovers";
import { formatMoney } from "@/lib/i18n";
import type {
  CurrencyCode,
  EventCoverId,
  EventDTO,
  EventTheme,
  MemberDTO,
  PaymentMethod,
  PaymentStatus,
} from "@/lib/types";

function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* 1. Organizer PIN Unlock Modal */
export function PinUnlockModal({
  open,
  onClose,
  eventId,
  onUnlocked,
}: {
  open: boolean;
  onClose: () => void;
  eventId: string;
  onUnlocked: (event: EventDTO) => void;
}) {
  const { t } = useI18n();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setPin("");
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pin)) {
      setError(t.errPinInvalid);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${eventId}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429) setError(t.errTooManyAttempts);
        else setError(t.errWrongPin);
        setLoading(false);
        return;
      }
      onUnlocked(data.event);
      onClose();
    } catch {
      setError(t.errGeneric);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={t.pinModalTitle}
      subtitle={t.pinModalDesc}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex justify-center">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/[^\d]/g, "").slice(0, 4))}
            placeholder="••••"
            className="w-44 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-2xl font-bold tracking-[0.6em] text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/15"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-700">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={loading || pin.length !== 4}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {t.unlockButton}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* 2. Friend Payment Report Modal */
const PAYMENT_METHODS: PaymentMethod[] = ["paypay", "bank", "cash", "other"];

export function ReportPaymentModal({
  member,
  currency,
  eventId,
  paypayUrl,
  onClose,
  onUpdated,
}: {
  member: MemberDTO | null;
  currency: CurrencyCode;
  eventId: string;
  paypayUrl?: string | null;
  onClose: () => void;
  onUpdated: (event: EventDTO) => void;
}) {
  const { t } = useI18n();
  const [selectedStatus, setSelectedStatus] = useState<"unpaid" | "reported">("reported");
  const [method, setMethod] = useState<PaymentMethod>("paypay");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (member) {
      setSelectedStatus(member.status === "reported" ? "reported" : "unpaid");
      setMethod(member.paymentMethod || "paypay");
      setComment(member.comment || "");
      setError(null);
    }
  }, [member]);

  if (!member) return null;

  const isConfirmed = member.status === "confirmed";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/events/${eventId}/members/${member.id}/report`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: selectedStatus,
            paymentMethod: selectedStatus === "reported" ? method : "",
            comment: selectedStatus === "reported" ? comment : "",
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(t.errGeneric);
        setLoading(false);
        return;
      }
      onUpdated(data.event);
      onClose();
    } catch {
      setError(t.errGeneric);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell
      open={Boolean(member)}
      onClose={onClose}
      title={t.reportModalTitle}
      subtitle={t.reportModalDesc}
    >
      <div className="mb-4 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
        <span className="text-base font-bold text-slate-900">{member.name}</span>
        <span className="text-base font-extrabold text-indigo-600 tabular-nums">
          {formatMoney(member.amount, currency)}
        </span>
      </div>

      {isConfirmed ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-2xl border border-[#b5e48c] bg-[#edfbe0] p-4 text-sm font-semibold text-[#1e5c15]">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#3b9b24]" />
            <span>{t.alreadyConfirmedNote}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white"
          >
            {t.close}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              {t.selfRegisterStatusLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedStatus("unpaid")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition ${
                  selectedStatus === "unpaid"
                    ? "border-slate-700 bg-slate-800 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Circle className="h-3.5 w-3.5" />
                {t.statusChoiceUnpaid}
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatus("reported")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition ${
                  selectedStatus === "reported"
                    ? "border-amber-500 bg-amber-500 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Send className="h-3.5 w-3.5" />
                {t.statusChoicePaid}
              </button>
            </div>
          </div>

          {selectedStatus === "reported" && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  {t.paymentMethodLabel}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_METHODS.map((pm) => {
                    const active = method === pm;
                    const isPaypay = pm === "paypay";
                    return (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => {
                          if (isPaypay) {
                            setMethod("paypay");
                            if (paypayUrl) {
                              window.open(paypayUrl, "_blank", "noopener,noreferrer");
                            }
                            return;
                          }
                          setMethod(active ? "" : pm);
                        }}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/15"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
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
                  <p className="mt-1.5 text-[11px] font-medium text-rose-600">
                    {t.paypayTapHint}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="report-comment"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  {t.commentLabel}
                </label>
                <input
                  id="report-comment"
                  type="text"
                  maxLength={200}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t.commentPlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
            </>
          )}

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {t.saveStatusButton}
          </button>
        </form>
      )}
    </ModalShell>
  );
}

/* 3. Organizer Edit Member Modal */
export function EditMemberModal({
  member,
  collectGender,
  eventId,
  onClose,
  onUpdated,
}: {
  member: MemberDTO | null;
  collectGender: boolean;
  eventId: string;
  onClose: () => void;
  onUpdated: (event: EventDTO) => void;
}) {
  const { t } = useI18n();
  const [gender, setGender] = useState<Gender>("");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState<PaymentStatus>("unpaid");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (member) {
      setGender(member.gender ?? "");
      setName(member.name);
      setAmount(String(member.amount));
      setStatus(member.status);
      setPaymentMethod(member.paymentMethod);
      setComment(member.comment);
      setError(null);
    }
  }, [member]);

  if (!member) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${eventId}/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gender: collectGender ? gender : undefined,
          name: name.trim(),
          amount: Number(amount) || 0,
          status,
          paymentMethod,
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(t.errGeneric);
        setLoading(false);
        return;
      }
      onUpdated(data.event);
      onClose();
    } catch {
      setError(t.errGeneric);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(t.deleteMemberConfirm)) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/events/${eventId}/members/${member.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        onUpdated(data.event);
        onClose();
      } else {
        setError(t.errGeneric);
      }
    } catch {
      setError(t.errGeneric);
    } finally {
      setLoading(false);
    }
  };

  const statuses: Array<{
    value: PaymentStatus;
    icon: React.ReactNode;
    activeClass: string;
  }> = [
    {
      value: "unpaid",
      icon: <Circle className="h-3.5 w-3.5" />,
      activeClass: "border-slate-500 bg-slate-100 text-slate-900",
    },
    {
      value: "reported",
      icon: <Clock className="h-3.5 w-3.5" />,
      activeClass: "border-amber-500 bg-amber-50 text-amber-900",
    },
    {
      value: "confirmed",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      activeClass: "border-[#7bc94a] bg-[#edfbe0] text-[#1e5c15]",
    },
  ];

  return (
    <ModalShell open={Boolean(member)} onClose={onClose} title={t.editMemberTitle}>
      <form onSubmit={handleSave} className="space-y-4">
        {collectGender && <GenderSelect value={gender} onChange={setGender} />}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {t.memberNamePlaceholder}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {t.memberAmountPlaceholder}
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-right text-sm font-semibold tabular-nums focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Status
          </label>
          <div className="grid grid-cols-3 gap-2">
            {statuses.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setStatus(s.value)}
                className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold transition ${
                  status === s.value
                    ? s.activeClass
                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                }`}
              >
                {s.icon}
                {t.status[s.value]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {t.paymentMethodLabel}
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="">{t.methods[""]}</option>
            <option value="paypay">{t.methods.paypay}</option>
            <option value="bank">{t.methods.bank}</option>
            <option value="cash">{t.methods.cash}</option>
            <option value="other">{t.methods.other}</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {t.commentLabel}
          </label>
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={200}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={handleDelete}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t.delete}
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {t.save}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}

/* 4. Organizer Add Member Modal */
export function AddMemberModal({
  open,
  collectGender,
  eventId,
  defaultAmount,
  onClose,
  onUpdated,
}: {
  open: boolean;
  collectGender: boolean;
  eventId: string;
  defaultAmount: number;
  onClose: () => void;
  onUpdated: (event: EventDTO) => void;
}) {
  const { t } = useI18n();
  const [gender, setGender] = useState<Gender>("");
  const [nameInput, setNameInput] = useState("");
  const [amountInput, setAmountInput] = useState(String(defaultAmount));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setGender("");
      setNameInput("");
      setAmountInput(String(defaultAmount));
      setError(null);
    }
  }, [open, defaultAmount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const names = nameInput
      .split(/[\r\n,、]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) return;

    setLoading(true);
    setError(null);
    try {
      const amount = Number(amountInput) || 0;
      const res = await fetch(`/api/events/${eventId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          members: names.map((name) => ({ name, amount, gender: collectGender ? gender : undefined })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(t.errGeneric);
        setLoading(false);
        return;
      }
      onUpdated(data.event);
      onClose();
    } catch {
      setError(t.errGeneric);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={t.addMemberModalTitle}
      subtitle={t.quickAddLabel}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <textarea
            rows={3}
            autoFocus
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder={t.quickAddPlaceholder}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        {collectGender && <GenderSelect value={gender} onChange={setGender} />}

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {t.memberAmountPlaceholder}
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value.replace(/[^\d]/g, ""))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold tabular-nums focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={loading || !nameInput.trim()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            {t.add}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* 5. Organizer Edit Event Details Modal */
export function EditEventModal({
  open,
  event,
  onClose,
  onUpdated,
}: {
  open: boolean;
  event: EventDTO;
  onClose: () => void;
  onUpdated: (event: EventDTO) => void;
}) {
  const { t } = useI18n();
  const [title, setTitle] = useState(event.title);
  const [eventDate, setEventDate] = useState(event.eventDate);
  const [eventTime, setEventTime] = useState(event.eventTime);
  const [location, setLocation] = useState(event.location);
  const [locationUrl, setLocationUrl] = useState(event.locationUrl);
  const [description, setDescription] = useState(event.description);
  const [coverIcon, setCoverIcon] = useState<EventCoverId>(event.coverIcon);
  const [customCover, setCustomCover] = useState(event.customCover);
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const [theme, setTheme] = useState<EventTheme>(event.theme);
  const [allowSelfCheckIn, setAllowSelfCheckIn] = useState(event.allowSelfCheckIn);
  const [collectGender, setCollectGender] = useState(event.collectGender);
  const [hideAmounts, setHideAmounts] = useState(event.hideAmounts);
  const [currency, setCurrency] = useState<CurrencyCode>(event.currency);
  const [defaultAmount, setDefaultAmount] = useState(String(event.defaultAmount));
  const [bankInfo, setBankInfo] = useState(event.bankInfo);
  const [paypayInfo, setPaypayInfo] = useState(event.paypayInfo);
  const [paymentNote, setPaymentNote] = useState(event.paymentNote);
  const [lineUrl, setLineUrl] = useState(event.lineUrl);
  const [lineNote, setLineNote] = useState(event.lineNote);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTitle(event.title);
      setEventDate(event.eventDate);
      setEventTime(event.eventTime);
      setLocation(event.location);
      setLocationUrl(event.locationUrl);
      setDescription(event.description);
      setCoverIcon(event.coverIcon);
      setCustomCover(event.customCover);
      setTheme(event.theme);
      setAllowSelfCheckIn(event.allowSelfCheckIn);
      setCollectGender(event.collectGender);
      setHideAmounts(event.hideAmounts);
      setCurrency(event.currency);
      setDefaultAmount(String(event.defaultAmount));
      setBankInfo(event.bankInfo);
      setPaypayInfo(event.paypayInfo);
      setPaymentNote(event.paymentNote);
      setLineUrl(event.lineUrl);
      setLineNote(event.lineNote);
      setError(null);
    }
  }, [open, event]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(t.errTitleRequired);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${event.id}`, {
        method: "PATCH",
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
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(t.errGeneric);
        setLoading(false);
        return;
      }
      onUpdated(data.event);
      onClose();
    } catch {
      setError(t.errGeneric);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell open={open} onClose={onClose} title={t.editEventModalTitle}>
      <form onSubmit={handleSave} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {t.eventNameLabel}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {t.eventDateLabel}
            </label>
            <LocalizedDatePicker
              value={eventDate}
              onChange={setEventDate}
              compact
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {t.eventTimeLabel}
            </label>
            <input
              type="text"
              value={eventTime}
              onChange={(e) => setEventTime(e.target.value)}
              placeholder={t.eventTimePlaceholder}
              maxLength={60}
              className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {t.locationLabel}
          </label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder={t.locationPlaceholder}
            maxLength={200}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {t.locationUrlLabel}
          </label>
          <input
            type="url"
            value={locationUrl}
            onChange={(e) => setLocationUrl(e.target.value)}
            placeholder={t.locationUrlPlaceholder}
            maxLength={500}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            {t.coverSectionLabel}
          </label>
          <div className="grid grid-cols-4 gap-1.5">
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
                  className={`flex flex-col items-center gap-1 rounded-xl border p-1 text-[10px] font-semibold transition ${
                    active
                      ? "border-indigo-500 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-500/20"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {meta.imageUrl ? (
                    <img
                      src={meta.imageUrl}
                      alt={t.covers[cid]}
                      className="h-9 w-full rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-full items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                      —
                    </div>
                  )}
                  <span className="w-full truncate text-center">{t.covers[cid]}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100/70">
              <Upload className="h-3.5 w-3.5" />
              <span>{t.uploadCoverButton}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setError(null);
                  setPendingCoverFile(file);
                }}
                className="hidden"
              />
            </label>

            {customCover && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50/70 p-1 pr-2">
                <img
                  src={customCover}
                  alt={t.customCoverBadge}
                  className="h-7 w-7 rounded-md object-cover"
                />
                <span className="text-[11px] font-bold text-indigo-800">
                  {t.customCoverBadge}
                </span>
                <button
                  type="button"
                  onClick={() => setCustomCover("")}
                  className="rounded-full p-0.5 text-slate-500 hover:bg-white hover:text-rose-600"
                  aria-label={t.removeUploadedCover}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {t.descriptionLabel}
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.descriptionPlaceholder}
            maxLength={1000}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {t.defaultFeeLabel}
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={defaultAmount}
              onChange={(e) =>
                setDefaultAmount(e.target.value.replace(/[^\d]/g, ""))
              }
              className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-right text-sm tabular-nums focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {t.currencyLabel}
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-xl border border-slate-200 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="JPY">JPY (¥)</option>
              <option value="KRW">KRW (₩)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            {t.themeSectionLabel}
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {THEME_LIST.map((th) => {
              const active = theme === th;
              return (
                <button
                  key={th}
                  type="button"
                  onClick={() => setTheme(th)}
                  className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? "border-indigo-500 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-500/20"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-md border border-black/10"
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
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
          <div>
            <div className="text-xs font-bold text-slate-800">
              {t.hideAmountsLabel}
            </div>
            <div className="text-[11px] text-slate-500">{t.hideAmountsDesc}</div>
          </div>
          <input
            type="checkbox"
            checked={hideAmounts}
            onChange={(e) => setHideAmounts(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
        </label>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {t.bankInfoLabel}
          </label>
          <textarea
            rows={2}
            value={bankInfo}
            onChange={(e) => setBankInfo(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {t.paypayInfoLabel}
          </label>
          <input
            type="text"
            value={paypayInfo}
            onChange={(e) => setPaypayInfo(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {t.paymentNoteLabel}
          </label>
          <input
            type="text"
            value={paymentNote}
            onChange={(e) => setPaymentNote(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {t.lineUrlLabel}
            </label>
            <input
              type="text"
              value={lineUrl}
              onChange={(e) => setLineUrl(e.target.value)}
              placeholder={t.lineUrlPlaceholder}
              maxLength={500}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#06C755] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {t.lineNoteLabel}
            </label>
            <input
              type="text"
              value={lineNote}
              onChange={(e) => setLineNote(e.target.value)}
              placeholder={t.lineNotePlaceholder}
              maxLength={300}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#06C755] focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Settings className="h-4 w-4" />
            {t.save}
          </button>
        </div>
      </form>
      <CoverCropModal
        file={pendingCoverFile}
        onCancel={() => setPendingCoverFile(null)}
        onConfirm={(dataUrl) => {
          setCustomCover(dataUrl);
          setPendingCoverFile(null);
        }}
      />
    </ModalShell>
  );
}
