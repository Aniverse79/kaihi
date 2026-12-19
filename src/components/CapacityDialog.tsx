import { useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useI18n } from "./I18nProvider";
import { seatLabels } from "@/lib/seatLabels";

type Props = {
  index: number;
  current: number;
  occupied: number;
  close: () => void;
  apply: (value:number) => void;
};

export function CapacityDialog({ index, current, occupied, close, apply }: Props) {
  const {locale,t} = useI18n();
  const s = seatLabels(locale);
  const dialog = useRef<HTMLDialogElement>(null);
  const [value,setValue] = useState(String(current));
  const n = Number(value);
  const min = Math.max(1,occupied);
  const valid = Number.isInteger(n) && n >= min && n <= 9999;
  const step = "grid size-11 place-items-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700 disabled:opacity-35";
  useEffect(() => {
    dialog.current?.showModal();
    dialog.current?.querySelector("input")?.select();
  }, []);
  return <dialog ref={dialog} onCancel={close} aria-labelledby="capacity-title"
    className="fixed inset-0 m-auto w-[min(90vw,360px)] rounded-3xl p-6 shadow-xl backdrop:bg-slate-950/50">
    <form onSubmit={e=>{ e.preventDefault(); if(valid) apply(n); }}>
      <h2 id="capacity-title" className="text-lg font-bold">Table {String(index+1).padStart(2,"0")} · {s.capacityTitle}</h2>
      <p className="mt-1 text-sm text-slate-500">{s.occupied} · {occupied}</p>
      <div className="my-5 flex items-center justify-center gap-3">
        <button type="button" aria-label="−1" className={step} disabled={n<=min} onClick={()=>setValue(String(n-1))}><Minus size={18}/></button>
        <input type="number" min={min} max={9999} aria-label={s.per} value={value} onChange={e=>setValue(e.target.value)}
          className="w-24 rounded-xl border border-slate-200 py-2 text-center text-2xl font-bold outline-indigo-500"/>
        <button type="button" aria-label="+1" className={step} disabled={n>=9999} onClick={()=>setValue(String(Math.max(min,n+1)))}><Plus size={18}/></button>
      </div>
      {value && n<occupied && <p role="alert" className="mb-4 text-xs text-rose-700">{s.tooSmall}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={close} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-bold">{t.cancel}</button>
        <button type="submit" disabled={!valid} className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white disabled:opacity-40">{s.apply}</button>
      </div>
    </form>
  </dialog>;
}
