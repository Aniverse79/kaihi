import { useEffect, useRef, useState } from "react";
import { ArrowRight, RotateCw, Undo2, X } from "lucide-react";
import { rotateSeats, type Plan, type SeatMove } from "@/lib/seating";
import { seatLabels } from "@/lib/seatLabels";
import { useI18n } from "./I18nProvider";

type Props = {
  plan: Plan;
  names: Map<number,string>;
  apply: (tables: number[][]) => void;
  undo: (() => void) | null;
};

export function RotationPanel({plan, names, apply, undo}: Props) {
  const {locale,t} = useI18n();
  const s = seatLabels(locale);
  const [count,setCount] = useState(1);
  const [random,setRandom] = useState(false);
  const [fixed,setFixed] = useState(true);
  const [failed,setFailed] = useState(false);
  const [moves,setMoves] = useState<SeatMove[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (moves.length) dialog.current?.showModal();
  }, [moves]);

  function start() {
    const result = rotateSeats(plan,count,random,fixed);
    setFailed(!result);
    if (!result) return;
    apply(result.tables);
    setMoves(result.moves);
  }

  function restore() {
    dialog.current?.close();
    setFailed(false);
    undo?.();
  }

  const back = <button type="button" disabled={!undo} onClick={restore}
    className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold disabled:opacity-40">
    <Undo2 size={15}/>{s.undo}</button>;

  return <div className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50/60 p-4" onChange={() => setFailed(false)}>
    <h3 className="flex items-center gap-2 text-sm font-extrabold text-teal-900"><RotateCw size={16}/>{s.rotation}</h3>
    <label className="flex items-center justify-between gap-2 text-xs font-semibold">{s.perMove}
      <input className="w-16 rounded-lg border border-teal-200 bg-white p-2 text-center text-base" type="number"
        min={1} max={Math.min(...plan.tables.map(row => row.length))} value={count || ""}
        onChange={e => setCount(Number(e.target.value))}/>
    </label>
    <select className="w-full rounded-lg border border-teal-200 bg-white p-2 text-xs font-semibold"
      aria-label={s.rotation} value={random?"random":"next"} onChange={e => setRandom(e.target.value==="random")}>
      <option value="next">{s.clockwise}</option><option value="random">{s.randomMove}</option>
    </select>
    <label className="flex items-center gap-2 text-xs font-semibold">
      <input type="checkbox" className="size-4 accent-teal-700" checked={fixed} onChange={e => setFixed(e.target.checked)}/>
      {s.fixPairs}
    </label>
    {failed && <p role="alert" className="text-xs leading-5 text-rose-700">{s.noMove}</p>}
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={start} className="flex-1 rounded-xl bg-teal-700 px-2 py-3 text-xs font-bold text-white hover:bg-teal-800">{s.startMove}</button>
      {back}
    </div>
    <dialog ref={dialog} aria-labelledby="moves-title"
      className="fixed inset-0 m-auto max-h-[88dvh] w-[94vw] max-w-3xl rounded-3xl bg-white text-slate-900 shadow-xl backdrop:bg-slate-950/65">
      <div className="sticky top-0 flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white p-5">
        <h2 id="moves-title" className="mr-auto text-xl font-extrabold">{s.moves} · {moves.length}</h2>
        {back}
        <button aria-label={t.close} onClick={() => dialog.current?.close()} className="rounded-full bg-slate-100 p-2"><X size={19}/></button>
      </div>
      <ul className="divide-y divide-slate-100 px-5">
        {moves.map(m => <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-4 text-lg font-bold sm:text-2xl">
          <span className="break-all">{names.get(m.id)} :</span>
          <span className="flex items-center gap-2 tabular-nums">
            <span className="text-slate-500">Table {m.from+1}</span><ArrowRight aria-label="→"/>
            <span className="rounded-xl bg-teal-100 px-3 py-2 text-teal-900">Table {m.to+1}</span>
          </span>
        </li>)}
      </ul>
    </dialog>
  </div>;
}
