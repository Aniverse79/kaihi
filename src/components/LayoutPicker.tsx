import styles from "./RoundTables.module.css";
import { useState } from "react";
import { useI18n } from "./I18nProvider";
import { seatLabels } from "@/lib/seatLabels";
import type { FloorLayout } from "@/lib/seating";

export type LayoutProps = {
  layout?: FloorLayout;
  setLayout: (layout?: FloorLayout) => void;
  disabled?: boolean;
};

export function LayoutPicker({layout,setLayout,total,disabled}: LayoutProps & {total:number}) {
  const {locale}=useI18n();
  const s=seatLabels(locale);
  const [mode,setMode]=useState<FloorLayout["axis"]>("rows");
  const axis=layout?.axis ?? mode;
  const max=Math.min(total,9999);
  function choose(count:number) {
    if(Number.isInteger(count) && count>=1 && count<=max) setLayout({axis,count});
  }
  return <fieldset disabled={disabled} aria-label={s.layout}
    className={styles.picker+" flex min-w-0 flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-semibold text-slate-700"}>
    <select aria-label={s.layout} value={axis} className="rounded-lg bg-white px-1 py-2"
      onChange={e=>{
        const next=e.target.value==="columns"?"columns":"rows";
        setMode(next);
        setLayout({axis:next,count:Math.min(max,layout?.count ?? 3)});
      }}>
      <option value="rows">{s.rows}</option>
      <option value="columns">{s.columns}</option>
    </select>
    <button type="button" aria-pressed={!layout} onClick={()=>setLayout(undefined)}>{s.autoGrid}</button>
    {[3,4,5].map(n=><button type="button" key={n} disabled={n>max} aria-pressed={layout?.count===n}
      onClick={()=>choose(n)}>{n}</button>)}
    <input type="number" className="w-14 rounded-lg bg-white px-1 py-2 text-center" aria-label={s.customGrid}
      key={axis+":"+layout?.count} min={1} max={max} defaultValue={layout?.count??""} placeholder="…"
      onBlur={e=>{
        const n=e.currentTarget.valueAsNumber;
        if (Number.isInteger(n)&&n>=1&&n<=max) choose(n);
        else e.currentTarget.value=String(layout?.count??"");
      }}
      onKeyDown={e=>{if(e.key==="Enter") e.currentTarget.blur();}}/>
  </fieldset>;
}
