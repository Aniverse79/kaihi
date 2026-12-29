"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { EventDTO } from "@/lib/types";
import { useI18n } from "./I18nProvider";
import { displayGameName } from "@/lib/gameNames";

const copy = {
  ko:["모든 게임에서 이전 당첨자 제외","기록 초기화","이 이벤트의 당첨 기록을 모두 지울까요?","이전 게임에서 넘긴 명단을 위해 제외를 잠시 껐습니다."],
  ja:["全ゲームの当選者を除外","履歴をリセット","このイベントの当選履歴を消去しますか？","引き継いだ参加者のため除外を一時解除しました。"],
  en:["Exclude past winners across games","Clear history","Clear this event’s winner history?","Exclusion paused for players from the previous game."]
};
function readIds(key:string):string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(ids) ? ids.filter(id=>typeof id==="string") : [];
  } catch { return []; }
}

export function useWinners(event:EventDTO) {
  const key = "kaihi-winners-v1-"+event.id;
  const [ids,setIds] = useState<string[]>([]);
  const [enabled,setEnabled] = useState(true);
  const [handoff,setHandoff] = useState(false);
  const [omitted,setOmitted] = useState<number[]>([]);
  const [ready,setReady] = useState(false);
  useEffect(()=>{
    function load(){
      setIds(readIds(key));
      try { setEnabled(localStorage.getItem(key+"-enabled")!=="0"); } catch {}
    }
    load();
    setHandoff(new URLSearchParams(location.search).get("from")==="survivors");
    setReady(true);
    const sync = (e:StorageEvent)=>{if(e.key===key || e.key===key+"-enabled" || !e.key) load();};
    window.addEventListener("storage",sync);
    window.addEventListener("pageshow",load);
    return ()=>{
      window.removeEventListener("storage",sync);
      window.removeEventListener("pageshow",load);
    };
  },[key]);
  const save = useCallback((newIds:string[])=>{
    const stored = readIds(key);
    const next = newIds.length ? [...new Set([...stored,...newIds])] : [];
    try { localStorage.setItem(key,JSON.stringify(next)); } catch {}
    setIds(next);
  },[key]);
  const toggle = (on:boolean)=>{
    setHandoff(false);
    setEnabled(on);
    try { localStorage.setItem(key+"-enabled",on?"1":"0"); } catch {}
  };
  const winners = useMemo(()=>event.members.filter(m=>ids.includes(String(m.id))),[event.members,ids]);
  const exclude = enabled && !handoff;
  const eligible = useMemo(()=>event.members.filter(m=>!omitted.includes(m.id) && (!exclude || !ids.includes(String(m.id)))),[exclude,event.members,ids,omitted]);
  return {ready,winners,eligible,exclude,toggle,save,handoff,omitted,setOmitted,includeOnce:()=>setHandoff(true)};
}

export type ExclusionState = Pick<ReturnType<typeof useWinners>, "exclude" | "toggle" | "ready">;

export function WinnerToggle({history,disabled=false}:{history:ExclusionState; disabled?:boolean}) {
  const {locale}=useI18n();
  const label={ko:"당첨자 제외",ja:"当選者除外",en:"Exclude winners"}[locale];
  return (
    <button type="button" role="switch" aria-checked={history.exclude} aria-label={label}
      disabled={disabled || !history.ready} onClick={()=>history.toggle(!history.exclude)}
      className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-900 disabled:opacity-60">
      {label}
      <span className={"flex w-14 items-center justify-between rounded-full p-1 text-[11px] leading-none text-white "+
        (history.exclude ? "bg-indigo-600 pl-2" : "flex-row-reverse bg-slate-600 pr-2")}>
        {history.exclude ? "ON" : "OFF"}
        <span className="size-4 rounded-full bg-white shadow-sm"/>
      </span>
    </button>
  );
}

export function WinnerSettings({history,onReset,disabled=false}:{
  history:ReturnType<typeof useWinners>; onReset?:()=>void; disabled?:boolean
}) {
  const {locale}=useI18n();
  const t=copy[locale];
  return <fieldset disabled={disabled} className="my-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label className="flex items-center gap-2 font-bold"><input className="size-4 accent-indigo-600" type="checkbox" checked={history.exclude} onChange={e=>history.toggle(e.target.checked)}/>{t[0]} · {history.winners.length}</label>
      <button type="button" className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs font-bold" onClick={()=>{if(window.confirm(t[2])){history.save([]);onReset?.();}}}>{t[1]}</button>
    </div>
    {history.handoff && <p className="mt-2 text-xs">{t[3]}</p>}
    <div className="mt-1 max-h-20 overflow-auto break-all text-xs">{history.winners.map(m=>displayGameName(m.name)).join(" · ")}</div>
  </fieldset>;
}

export function PlayerPicker({history,players,locked=false}:{
  history:ReturnType<typeof useWinners>; players:EventDTO["members"]; locked?:boolean
}) {
  const {locale}=useI18n();
  const [title,all,clear,lock] = {
    ko:["참가자 선택","전체 선택","전체 해제","진행 중인 조 편성은 다음 회차에 변경됩니다."],
    ja:["参加者を選択","全員選択","全員解除","グループの変更は次の回に反映されます。"],
    en:["Participants","Select all","Clear selection","Group changes apply next round."]
  }[locale];
  const count=players.filter(m=>history.eligible.includes(m)).length;
  return <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-900">
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <strong className="mr-auto">{title} · {count}/{players.length}</strong>
      <button onClick={()=>history.setOmitted([])} className="rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800">{all}</button>
      <button onClick={()=>history.setOmitted(players.map(m=>m.id))} className="rounded-lg bg-slate-100 px-3 py-2 text-xs">{clear}</button>
    </div>
    {locked && <p className="mb-2 text-xs text-slate-600">{lock}</p>}
    <div className="flex max-h-64 flex-wrap gap-2 overflow-y-auto">
      {players.map(m=>{
        const winner=history.winners.includes(m);
        const selected=history.eligible.includes(m);
        return <button key={m.id} disabled={history.exclude && winner} aria-pressed={selected}
          onClick={()=>history.setOmitted(old=>old.includes(m.id)?old.filter(id=>id!==m.id):[...old,m.id])}
          className={"rounded-xl px-3 py-2 text-xs font-semibold disabled:line-through disabled:opacity-60 "+(selected?"bg-indigo-600 text-white":"bg-slate-100 text-slate-600")}>
          {winner && "🏆 "}{displayGameName(m.name)}
        </button>;
      })}
    </div>
  </section>;
}
