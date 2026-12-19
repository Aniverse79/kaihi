import { parseGender, type Gender } from "@/lib/types";
import { useI18n } from "./I18nProvider";

export function GenderSelect({ value, onChange }: {
  value?: Gender;
  onChange: (value: Gender) => void;
}) {
  const { t } = useI18n();
  return (
    <label className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
      {t.genderHint}
      <select
        className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-slate-900"
        value={value ?? ""}
        onChange={e => onChange(parseGender(e.target.value))}
      >
        <option value="">{t.unspecified}</option>
        <option value="male">{t.male}</option>
        <option value="female">{t.female}</option>
      </select>
    </label>
  );
}
