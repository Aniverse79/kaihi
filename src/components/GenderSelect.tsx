import { Check, UserRound, UserRoundMinus } from "lucide-react";
import type { Gender } from "@/lib/types";
import { useI18n } from "./I18nProvider";

export function genderTone(value: Gender = "") {
  if (value === "male") return "bg-blue-100 text-blue-700";
  if (value === "female") return "bg-pink-100 text-pink-700";
  return "bg-slate-100 text-slate-600";
}

export function GenderIcon({ value }: { value?: Gender }) {
  return value
    ? <UserRound aria-hidden className="size-4 fill-current" />
    : <UserRoundMinus aria-hidden className="size-4" />;
}

export function GenderSelect({ value = "", onChange, compact = false, disabled }: {
  value?: Gender;
  onChange: (value: Gender) => void;
  compact?: boolean;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={t.genderHint} className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
      {!compact && <span>{t.genderHint}</span>}
      <div className="flex flex-wrap gap-2">
        {(["male", "female", ""] as const).map(option => (
          <button
            type="button"
            key={option}
            disabled={disabled}
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className={`inline-flex min-h-9 items-center gap-1 rounded-xl px-2.5 font-semibold transition hover:brightness-95 aria-pressed:ring-2 aria-pressed:ring-current disabled:opacity-60 ${genderTone(option)}`}
          >
            <GenderIcon value={option} />
            {option ? t[option] : t.unspecified}
            {option === value && <Check aria-hidden className="size-3.5" />}
          </button>
        ))}
      </div>
    </div>
  );
}
