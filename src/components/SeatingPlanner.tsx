"use client";

import { CapacityDialog } from "./CapacityDialog";
import { SeatDrag } from "./SeatDrag";
import { LayoutPicker } from "./LayoutPicker";
import { RoundTables } from "./RoundTables";
import Link from "next/link";
import { RotationPanel } from "./RotationPanel";
import { useState, useEffect } from "react";
import { ArrowLeft, Maximize2, Download, LayoutGrid, List, Save, Shuffle, Users, Heart, Check } from "lucide-react";
import { moveSeats, movedGuests, arrange, dimensions, groupPeople, type Person, type Plan, type SeatGender } from "@/lib/seating";
import { seatLabels } from "@/lib/seatLabels";
import { useI18n } from "./I18nProvider";
import { GenderSelect, genderTone } from "./GenderSelect";

const panel = "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5";
const button = "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold transition hover:border-indigo-400 disabled:cursor-not-allowed disabled:opacity-40";
const primary = "inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-40";
const input = "min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-indigo-500";
const tab = "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold text-slate-600 aria-pressed:bg-white aria-pressed:text-indigo-700 aria-pressed:shadow-sm";
const toggle = "h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-slate-200 p-1 transition before:block before:size-4 before:rounded-full before:bg-white before:shadow before:transition checked:bg-indigo-600 checked:before:translate-x-5";

type Props = {
  id: string; title: string; admin: boolean; syncGender: boolean;
  roster: Person[]; initial: Plan;
};

export function SeatingPlanner({ id, title, admin, syncGender, roster, initial }: Props) {
  const { locale, t } = useI18n();
  const s = seatLabels(locale);
  const ids = new Set(roster.map(p => p.id));
  const [plan, setPlan] = useState<Plan>(() => ({
    ...initial,
    excluded: initial.excluded?.filter(i=>ids.has(i)),
    pairs: initial.pairs.filter(pair => pair.every(i => ids.has(i))),
    genders: Object.fromEntries(Object.entries(initial.genders).filter(([i]) => ids.has(+i))),
    tables: initial.tables.map(row => row.filter(i => ids.has(i)))
  }));
  const [highlight,setHighlight] = useState(true);
  const [previous, setPrevious] = useState<number[][] | null>(null);
  useEffect(() => {
    const leave = () => window.location.replace("/e/" + id);
    const verify = async () => {
      try {
        const response = await fetch("/api/events/" + id + "/seating", {cache:"no-store"});
        if (!response.ok) leave();
      } catch { leave(); }
    };
    void verify();
    const channel = "BroadcastChannel" in window ? new BroadcastChannel("kaihi-lock-" + id) : null;
    if (channel) channel.onmessage = leave;
    window.addEventListener("focus", verify);
    window.addEventListener("pageshow", verify);
    return () => {
      channel?.close();
      window.removeEventListener("focus", verify);
      window.removeEventListener("pageshow", verify);
    };
  }, [id]);
  const [members, setMembers] = useState(roster);
  const [editingTable,setEditingTable] = useState<number|null>(null);
  const [manual,setManual] = useState(false);
  const [projecting,setProjecting] = useState(false);
  useEffect(() => {
    const onExit = () => { if (!document.fullscreenElement) setProjecting(false); };
    document.addEventListener("fullscreenchange",onExit);
    return () => document.removeEventListener("fullscreenchange",onExit);
  }, []);
  function present() {
    setProjecting(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
  function exit() {
    setProjecting(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  const [list, setList] = useState(!admin);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [selected, select] = useState<number[]>([]);
  const [regenerated, setRegenerated] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const { pairs, tables, genders } = plan;
  const excluded = new Set(plan.excluded);
  const everyone = members.map(p => ({
    ...p, pairId: pairs.find(pair => pair.includes(p.id))?.[0] ?? null,
    gender: syncGender ? p.gender : genders[p.id] ?? "unknown"
  }));
  const people = everyone.filter(p=>!excluded.has(p.id));
  const byId = new Map(people.map(p => [p.id, p]));
  const seat = new Map(tables.flatMap((row,i) => row.map(key => [key,i] as const)));
  const movers = movedGuests(previous,tables);
  const marked = highlight ? movers : new Set<number>();
  const marker = movers.size > 0 ? (
    <button type="button" aria-pressed={highlight} onClick={()=>setHighlight(!highlight)}
      className="inline-flex items-center gap-2 rounded-xl border border-amber-400 bg-white px-3 py-2 text-xs font-bold text-amber-900 aria-pressed:bg-amber-100">
      <i aria-hidden className="size-3 rounded-full border-2 border-orange-500 bg-white shadow-[0_0_6px_#fb923c]"/>
      {s.markMoves} · {movers.size}
    </button>
  ) : null;
  const dims = dimensions(people.length, pairs.length, plan);
  const cap = dims?.capacity ?? 0;
  const limit = (i:number) => plan.capacities?.[i] ?? cap;
  const stale = !!tables.length && (seat.size !== people.length ||
    initial.tables.flat().some(i => !ids.has(i)) && !regenerated);
  const done = pairs.filter(([a,b]) => seat.has(a) && seat.get(a) === seat.get(b)).length;
  const m = people.filter(p => p.gender === "male").length;
  const w = people.filter(p => p.gender === "female").length;
  const sorted = people.filter(p => admin || seat.has(p.id)).sort((a,b) => a.name.localeCompare(b.name, locale, {numeric:true}));
  const matches = (p: Person, text: string) => p.name.normalize("NFKC").toLowerCase().includes(text.normalize("NFKC").trim().toLowerCase());

  function setLayout(layout?: Plan["layout"]) {
    setPlan(prev => ({...prev,layout}));
    setDirty(true);
  }

  function change(patch: Partial<Plan>, reset = true) {
    setPrevious(null);
    setPlan(prev => {
      const next = { ...prev, ...(reset ? { tables: [] } : {}), ...patch };
      const count = dimensions(members.length - (next.excluded?.length ?? 0), next.pairs.length, next)?.count;
      if ("size" in patch || "byCount" in patch || next.capacities?.length !== count) delete next.capacities;
      return next;
    });
    select([]);
    setDirty(true);
    setError("");
  }

  function toggleExcluded(id:number) {
    const removing = !excluded.has(id);
    const updated = new Set(excluded);
    if (removing) updated.add(id); else updated.delete(id);
    const links = pairs.filter(pair=>!pair.includes(id));
    const next = tables.map(row=>row.filter(key=>key!==id));
    const nextDims = dimensions(members.length-updated.size,links.length,plan);
    const room = (i:number) => plan.capacities?.[i] ?? nextDims?.capacity ?? 0;
    if (!removing) {
      const free = next.findIndex((row,i)=>row.length<room(i));
      if (free>=0) next[free].push(id);
    }
    const fits = nextDims && nextDims.count===next.length && next.every((row,i)=>row.length<=room(i))
      && next.flat().length===members.length-updated.size;
    change({excluded:[...updated],pairs:links,tables:fits ? next : []});
  }

  async function gender(person: Person, value: SeatGender) {
    if (!syncGender) {
      change({ genders: { ...genders, [person.id]: value } }, false);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/events/${id}/members/${person.id}`, {
        method:"PATCH", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({gender: value === "unknown" ? "" : value})
      });
      if (!response.ok) throw Error();
      setMembers(prev => prev.map(p => p.id === person.id ? { ...p, gender: value } : p));
    } catch { setError(s.changed); }
    finally { setBusy(false); }
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/events/${id}/seating`, {
        method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify(plan)
      });
      if (!res.ok) throw Error();
      setDirty(false);
    } catch { setError(s.changed); }
    finally { setBusy(false); }
  }

  function exportCsv() {
    const rows = sorted.map(p => [p.name, String((seat.get(p.id) ?? -1) + 1)]);
    const csv = [[t.memberNamePlaceholder, s.table], ...rows].map(row => row.map(cell =>
      '"' + (/^\s*[=+@-]|^[\t\r\n]/.test(cell) ? "'" : "") + cell.replaceAll('"','""') + '"'
    ).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF",csv], {type:"text/csv;charset=utf-8"}));
    link.download = "kaihi-seating-" + id + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),1000);
  }

  function applyMove(next: number[][]) {
    change({tables:next},false);
    setHighlight(true);
    setPrevious(tables);
  }

  function transfer(target: number, swap: number[] = []) {
    const from = seat.get(selected[0]);
    if (from === undefined || from===target) return;
    const next = moveSeats(plan,cap,{table:from,person:selected[0]}, {table:target,person:swap[0]});
    if (next) applyMove(next);
    else setError(s.dropHelp);
  }

  function run() {
    const next = arrange(people, plan);
    if (!next) return setError(s.invalid);
    setRegenerated(true);
    change({tables: next});
    setList(false);
    setManual(false);
    setEditing(false);
    setQuery("");
    if (window.innerWidth < 1024) document.getElementById("results")?.scrollIntoView();
  }

  return (
    <div className="seating-planner">
      {editingTable !== null && <CapacityDialog index={editingTable} current={limit(editingTable)}
        occupied={tables[editingTable].length} close={()=>setEditingTable(null)}
        apply={value=>{
          const capacities = tables.map((_,i)=>i===editingTable ? value : limit(i));
          change({capacities:capacities.every(n=>n===cap) ? undefined : capacities},false);
          setEditingTable(null);
        }}/>}
      {projecting && <RoundTables marked={marked} marker={marker} layout={plan.layout} setLayout={setLayout} disabled={busy} tables={tables} people={byId} capacity={cap} capacities={plan.capacities} title={title} projecting exit={exit}/>}
      <div inert={projecting} className="space-y-5">
      <header className="-mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Link href={`/e/${id}`} aria-label={s.back} className="rounded-lg border border-slate-200 p-2 text-slate-600"><ArrowLeft size={16}/></Link>
          <h1 className="max-w-full truncate text-base font-extrabold">{title}</h1>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">● Kaihi · {s.sync} ({members.length})</span>
        </div>
        {admin && <div className="flex flex-wrap items-center gap-2">
          {tables.length > 0 && <span className="text-xs text-slate-500">{dirty ? s.draft : s.saved}</span>}
          <button className={button} disabled={!tables.length || stale} onClick={exportCsv}><Download size={15}/> CSV</button>
          <button className={primary} disabled={!tables.length || busy || stale || !dirty} onClick={save}><Save size={16}/>{s.save}</button>
          <button className={primary} disabled={!tables.length || stale} onClick={present}><Maximize2 size={16}/>{s.project}</button>
        </div>}
      </header>
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      <div className={admin ? "grid items-start gap-5 lg:grid-cols-[298px_minmax(0,1fr)]" : ""}>
        {admin && <fieldset disabled={busy} className={"min-w-0 space-y-4"}>
          <div className={panel+" space-y-3"}>
          <h2 className="flex items-center gap-2 text-sm font-bold"><Users size={17}/> 1. Kaihi · {s.sync}
            <Check className="ml-auto text-teal-600" size={17}/></h2>
          <div className="grid grid-cols-2 gap-2">
            {[[s.total, people.length],[s.pairs,pairs.length],[t.male,m],[t.female,w]].map(([label,num],i) =>
              <div key={label} className={"rounded-xl p-3 " + ["bg-slate-50","bg-violet-50 text-violet-800","bg-blue-50 text-blue-800","bg-pink-50 text-pink-800"][i]}>
                <div className="text-xs font-medium">{label}</div><b className="text-xl">{num}</b>
              </div>)}
          </div>
          <button className={button+" w-full"} aria-expanded={editing} onClick={() => {
            setEditing(!editing);
            if (!editing && window.innerWidth < 1024) requestAnimationFrame(() => document.getElementById("results")?.scrollIntoView());
          }}><Heart size={14}/>{s.manage} · {s.exclude} {excluded.size}</button>
          </div>
          <div className={panel+" space-y-4"}>
          <h2 className="text-sm font-bold">2. {s.settings}</h2>
          <div className="space-y-2 border-t border-slate-100 pt-4">
            <div className="flex rounded-xl bg-slate-100 p-1">
              {[s.per,s.count].map((label,i) => <button key={label} className={tab} aria-pressed={!!i===plan.byCount}
                onClick={() => { if (!!i!==plan.byCount) change({byCount:!!i,size:i ? dims?.count ?? 1 : cap || 8}); }}>{label}</button>)}
            </div>
            <input type="number" min="1" max="9999" aria-label={plan.byCount?s.count:s.per} className={input+" w-full font-bold"}
              value={plan.size || ""} onChange={e => change({size:Number(e.target.value)})}/>
            <p className="text-xs text-slate-500">{!people.length ? s.noPeople : dims ? s.count+" "+dims.count+" · "+(plan.capacities ? s.customCap+" · "+plan.capacities.reduce((a,b)=>a+b,0) : s.per+" "+cap) : s.invalid}</p>
          </div>
          {(["balance","together"] as const).map(key => <label key={key} className="flex items-center justify-between gap-2 text-sm font-semibold">
            {s[key]}<input className={toggle} type="checkbox" checked={plan[key]} onChange={() => change({[key]:!plan[key]})}/>
          </label>)}
          {plan.together && <label className="flex items-center justify-between gap-2 text-sm font-semibold">
            {s.clusterPairs}<input type="checkbox" className={toggle} checked={!!plan.clusterPairs}
              onChange={e=>change({clusterPairs:e.target.checked},false)}/>
          </label>}
          {plan.together && pairs.length>0 && <p className="text-xs leading-5 text-slate-600">{s.pairSwap}</p>}
          <button className={primary+" w-full py-3.5"} disabled={!dims} onClick={run}><Shuffle size={16}/>{s.run}</button>
          </div>
          {tables.length > 0 && !stale && <RotationPanel plan={plan}
            names={new Map(people.map(p => [p.id,p.name]))}
            apply={next => {
              applyMove(next);
              setList(false);
              setEditing(false);
            }}
            undo={previous ? () => change({tables:previous},false) : null} />}
          <div className={panel+" space-y-3 text-xs text-slate-600"}>
            <div className="flex justify-between"><span className="flex items-center gap-2"><i className="grid size-7 place-items-center rounded-full after:size-4 after:rounded-full after:bg-white" style={{background:m+w ? "conic-gradient(#5284d7 "+100*m/(m+w)+"%,#ef8199 0)" : "#cbd5e1"}}/>{s.ratio}</span><b className="self-center">{m} : {w}</b></div>
            <div className="flex justify-between">{s.paired}<b>{done}/{pairs.length} · {pairs.length ? Math.round(100*done/pairs.length)+"%" : "—"}</b></div>
          </div>
          <p className="text-xs text-slate-500">{s.privacy}</p>
        </fieldset>}
        <div id="results" className="min-w-0 scroll-mt-20 space-y-4">
          {editing && admin && <fieldset disabled={busy} className={panel+" min-w-0 space-y-3"}>
            <div className="flex items-center justify-between gap-2"><h2 className="font-bold">{s.manage}</h2>
              <button className={button} onClick={() => setEditing(false)}>{t.close}</button></div>
            <p className="rounded-lg bg-indigo-50 p-3 text-xs leading-5 text-indigo-900">{s.exclusionInfo}</p>
            <p className="text-xs text-slate-500">{syncGender?s.synced:s.local}</p>
            <input type="search" placeholder={s.search} className={input+" w-full"} value={filter} onChange={e => setFilter(e.target.value)}/>
            <div className="max-h-96 divide-y divide-slate-100 overflow-auto p-1">
              {everyone.filter(p => matches(p,filter)).sort((a,b)=>a.name.localeCompare(b.name,locale,{numeric:true})).map(p => {
                const partner = pairs.find(pair => pair.includes(p.id))?.find(i => i !== p.id);
                return <div className="space-y-2 py-3" key={p.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <b className="break-all text-sm">{p.name} <small className="text-slate-400">#{p.id}</small></b>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <input type="checkbox" checked={excluded.has(p.id)} aria-label={p.name+" · "+s.exclude}
                        onChange={()=>toggleExcluded(p.id)} className="size-4 accent-indigo-600"/>
                      {s.exclude}
                    </label>
                    <select disabled={excluded.has(p.id)} aria-label={p.name+" · "+s.pairs} className={input+" max-w-full"} value={partner ?? ""}
                      onChange={e => {
                        const other = Number(e.target.value);
                        const next = pairs.filter(pair => !pair.includes(p.id));
                        if (other) next.push([p.id,other]);
                        const updated = dimensions(people.length,next.length,plan);
                        const invalid = !updated || updated.count !== tables.length ||
                          tables.some((row,i) => row.length > (plan.capacities?.[i] ?? updated.capacity)) ||
                          (!!other && plan.together && seat.get(p.id)!==seat.get(other));
                        change({pairs:next},invalid);
                      }}>
                      <option value="">{s.partner}</option>
                      {sorted.filter(q => q.id!==p.id && (!q.pairId || q.id===partner)).map(q =>
                        <option key={q.id} value={q.id}>♥ {q.name} #{q.id}</option>)}
                    </select>
                  </div>
                  <GenderSelect compact value={p.gender==="unknown"?"":p.gender} onChange={g => gender(p,g || "unknown")}/>
                </div>;
              })}
            </div>
          </fieldset>}
          <section className={panel}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold">{s.layout}</h2>
              {!!tables.length && !list && <LayoutPicker total={tables.length} disabled={busy} layout={plan.layout} setLayout={setLayout}/>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex w-full rounded-xl bg-slate-100 p-1 sm:w-72">
              <button className={tab} aria-pressed={!list} onClick={() => setList(false)}><LayoutGrid size={15}/>{s.floor}</button>
              <button className={tab} aria-pressed={list} onClick={() => {setList(true);select([]);}}><List size={16}/>{s.list}</button>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
              {marker}
              <span>{s.count} {tables.length}</span>
              <span>{seat.size} / {people.length}</span>
              {!list && <label className="flex items-center gap-2">{s.manual}<input type="checkbox" className={toggle} checked={manual} onChange={e=>{setManual(e.target.checked);select([]);}}/></label>}
            </div>
            </div>
            {stale && admin && <p className="mt-3 text-sm text-amber-800">{s.stale}</p>}
            {!tables.length ? <div className="flex min-h-56 flex-col items-center justify-center gap-4 text-center text-sm text-slate-500">
              <LayoutGrid className="rounded-2xl bg-indigo-50 p-3 text-indigo-500" size={56}/>
              {admin ? s.start : s.empty}
            </div> : list ? <>
              <input type="search" className={input+" my-4 w-full"} placeholder={s.search} value={query} onChange={e => setQuery(e.target.value)}/>
              {!sorted.some(p => matches(p,query)) && <p className="text-sm text-slate-500">{s.noResults}</p>}
              <ul className="divide-y divide-slate-100">
                {sorted.filter(p => matches(p,query)).map(p => <li key={p.id} className="flex items-center justify-between gap-2 py-3 text-sm">
                  <span className={"break-all font-semibold "+(marked.has(p.id) ? "rounded-lg bg-amber-100 px-2 py-1 ring-2 ring-orange-400":"")}>{p.name}</span>
                  <b className="shrink-0 rounded-lg bg-indigo-50 px-3 py-1.5 text-indigo-700">{seat.has(p.id)?s.table+" "+(seat.get(p.id)!+1):s.missing}</b>
                </li>)}
              </ul>
            </> : <>
              <SeatDrag plan={plan} people={byId} capacity={cap} disabled={busy || stale || projecting}
                apply={applyMove} undo={previous ? () => change({tables:previous},false) : null}>
              {!manual && <div className="hidden md:block">
                <RoundTables marked={marked} marker={marker} layout={plan.layout} setLayout={setLayout} disabled={busy} tables={tables} people={byId} capacity={cap} capacities={plan.capacities} title={title} projecting={false} onEdit={busy || stale ? undefined : setEditingTable} exit={exit}/>
              </div>}
              <div className={manual ? "" : "md:hidden"}>
              {admin && <div className="my-4 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                {s.hint}
                {!!selected.length && <button className={button} onClick={() => select([])}>{selected.map(i => byId.get(i)?.name).join(" ♥ ")} · {s.cancel}</button>}
              </div>}
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {tables.map((row,i) => {
                  const guests = row.map(k => byId.get(k)!);
                  const target = selected.length > 0 && !row.includes(selected[0]);
                  return <article data-seat-table={i} key={i} className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <button type="button" data-seat-grip="" disabled={busy || stale} onClick={()=>setEditingTable(i)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-bold" title={s.editCapacity}>
                        ⠿ {s.table} {String(i+1).padStart(2,"0")} ✎
                      </button>
                      {admin && <span className="text-xs font-bold text-slate-600">{row.length}/{limit(i)} {row.length>=limit(i) && s.full}</span>}
                    </div>
                    {admin && <div className="mt-1 flex flex-wrap gap-2 text-xs">
                      <span className="text-blue-700">{t.male} {guests.filter(p => p.gender==="male").length}</span>
                      <span className="text-pink-700">{t.female} {guests.filter(p => p.gender==="female").length}</span>
                      <span className="text-slate-500">{t.unspecified} {guests.filter(p => p.gender==="unknown").length}</span>
                    </div>}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {groupPeople(guests,true).map(group =>
                        <div key={group[0].id} className={"flex max-w-full flex-wrap items-center gap-1 rounded-xl "+(group.length===2?"bg-rose-50 p-1 ring-1 ring-rose-200":"")}>
                          {group.map((p,j) => {
                            const unit = plan.together ? group.map(q => q.id) : [p.id];
                            const active = selected.includes(p.id);
                            const swap = target && (unit.length===selected.length || (selected.length===2 && unit.length===1));
                            const tone = genderTone(p.gender==="unknown"?"":p.gender);
                            return <button data-seat-person={p.id} key={p.id} disabled={!admin || busy || stale || (target && !swap)}
                              aria-pressed={active} onClick={() => swap ? transfer(i,unit) : select(active?[]:unit)}
                              className={tone+(marked.has(p.id) ? " ring-2 ring-orange-500 shadow-md shadow-amber-200":"")+" max-w-full break-all rounded-lg px-2.5 py-2 text-xs font-bold aria-pressed:ring-2 aria-pressed:ring-indigo-600 enabled:hover:brightness-95"}>
                              {p.pairId && (!j || group.length===1) ? <span className="text-rose-600">♥{!plan.together ? pairs.findIndex(pair => pair.includes(p.id))+1 : ""} </span>:null}
                              {p.name}{swap && " · "+s.swap}
                            </button>;
                          })}
                        </div>)}
                    </div>
                    {target && <button className={button+" mt-4 w-full"} disabled={busy || row.length+selected.length>limit(i)} onClick={() => transfer(i)}>{s.move} → {s.table} {i+1}</button>}
                  </article>;
                })}
              </div>
              </div>
              </SeatDrag>
            </>}
          </section>
        </div>
      </div>
      </div>
    </div>
  );
}
