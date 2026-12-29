"use client";

import { WinnerToggle, type ExclusionState } from "./WinnerSettings";
import "./gameNames.css";
import "./gameLandscape.css";
import { rouletteAudio } from "@/lib/rouletteAudio";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Settings, Play, Zap, Maximize, Minimize, Minus, Plus, Gamepad2 } from "lucide-react";
import { useI18n } from "./I18nProvider";

const games = ["roulette","roulette?mode=all","slot","ladder","race","wheel"] as const;
type Props = { id: string; current: typeof games[number]; busy: boolean };
const labels = {
  ko: ["게임 이동","전체화면","화면 복귀","현재 게임을 종료하고 이동할까요?", "마블 룰렛","FREE FOR ALL","스톱 슬롯","사다리 타기","달리기","원판 룰렛","속도"],
  ja: ["ゲーム切替","全画面","全画面終了","プレイを終了して移動しますか？","マーブルルーレット","FREE FOR ALL","ストップスロット","あみだくじ","かけっこ","名前ルーレット","速度"],
  en: ["Switch game","Full screen","Exit full screen","Leave this round?","Marble Roulette","FREE FOR ALL","Stop Slot","Ladder Draw","Sprint","Name Wheel","Speed"]
};

export function GameSwitch({id,current,busy}: Props) {
  const {locale} = useI18n();
  const t = labels[locale];
  return <label className="relative inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-500 focus-within:ring-2">
    <Gamepad2 size={17}/>{t[0]} ▾
    <select aria-label={t[0]} className="absolute inset-0 w-full cursor-pointer text-slate-900 opacity-0" value="" onChange={e=>{
      const next = e.target.value;
      if (next && (!busy || window.confirm(t[3]))) location.assign("/e/"+id+"/"+next);
    }}>
      <option value="" disabled>{t[0]}</option>
      {games.map((game,i)=>game!==current && <option key={game} value={game}>{t[i+4]}</option>)}
    </select>
  </label>;
}

export function GameFrame({muted,setMuted,history, children, speed, setSpeed, controls, ...props}: Props & {
  muted:boolean; setMuted:(value:boolean)=>void;
  history: ExclusionState;
  controls: {
    settings: ReactNode; count: number; start: ()=>void; disabled?: boolean;
    skills:boolean; setSkills:(on:boolean)=>void;
  };
  children: ReactNode; speed: number; setSpeed: (speed:number)=>void
}) {
  const {locale} = useI18n();
  const t = labels[locale];
  const ui = {
    ko:["설정","심플","능력 버전","시작","닫기","게임 설정","진행 중"],
    ja:["設定","シンプル","能力ON","スタート","閉じる","ゲーム設定","進行中"],
    en:["Settings","Simple","Abilities","Start","Close","Game settings","Running"]
  }[locale];
  const dialog=useRef<HTMLDialogElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [full,setFull] = useState(false);
  const [zoom,setZoom] = useState(100);
  useEffect(()=>{
    const sync = ()=>setFull(document.fullscreenElement===root.current);
    const escape = (e:KeyboardEvent)=>{ if(e.key==="Escape" && !document.fullscreenElement && !root.current?.querySelector("dialog[open]")) setFull(false); };
    document.addEventListener("fullscreenchange",sync);
    window.addEventListener("keydown",escape);
    return ()=>{
      document.removeEventListener("fullscreenchange",sync);
      window.removeEventListener("keydown",escape);
    };
  },[]);
  useEffect(()=>{
    if(!full) return;
    const old = document.body.style.overflow;
    document.body.style.overflow="hidden";
    return ()=>{ document.body.style.overflow=old; };
  },[full]);

  async function toggle(){
    if(full){
      if(document.fullscreenElement) await document.exitFullscreen();
      setFull(false);
      return;
    }
    try { await root.current!.requestFullscreen(); }
    catch { setFull(true); }
  }
  useEffect(()=>{
    const viewport=root.current?.querySelector(".game-board");
    if(full && viewport) viewport.scrollTo(0,0);
  },[full,props.busy]);
  const fitLadder = full && props.current === "ladder";
  const control = "rounded-lg bg-slate-100 px-2 py-2 text-xs font-bold hover:bg-indigo-100 disabled:opacity-40";
  return <div ref={root} data-busy={props.busy} className={full ? "game-wide fixed inset-0 z-[9999] flex h-dvh w-screen flex-col overflow-hidden bg-slate-100 p-2" : "relative left-1/2 w-[calc(100vw-1rem)] max-w-5xl -translate-x-1/2"}>
    <div className="game-tools mb-2 flex flex-wrap items-center justify-between gap-1 rounded-2xl border border-slate-200 bg-white p-2 text-slate-900 shadow-sm">
      <GameSwitch {...props}/>
      <button className="wide-mute rounded-lg bg-slate-700 text-xs font-bold" aria-pressed={!muted} onClick={()=>{rouletteAudio.setEnabled(muted);setMuted(!muted)}}>{muted?"🔇 OFF":"🔊 ON"}</button>
      <WinnerToggle history={history} disabled={props.busy}/>

      <div className="flex items-center gap-1">
        <button aria-label="−" className={control} disabled={zoom<=75} onClick={()=>setZoom(zoom-25)}><Minus size={16}/></button>
        <button className={control} onClick={()=>setZoom(100)}>{zoom}%</button>
        <button aria-label="+" className={control} disabled={zoom>=200} onClick={()=>setZoom(zoom+25)}><Plus size={16}/></button>
      </div>

    </div>
    <dialog ref={dialog} aria-label={ui[5]} className="fixed inset-0 m-auto max-h-[90dvh] w-[min(94vw,740px)] overflow-y-auto rounded-3xl bg-slate-50 p-4 text-slate-900 shadow-2xl backdrop:bg-slate-950/80 backdrop:backdrop-blur-sm">
      <div className="sticky top-0 z-20 mb-4 flex items-center justify-between bg-slate-50 py-2">
        <h2 className="flex items-center gap-2 font-black"><Settings size={18}/>{ui[5]}</h2>
        <button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white" onClick={()=>dialog.current?.close()}>{ui[4]}</button>
      </div>
      <label className="text-sm font-bold">{t[4+games.length]} <select className={control} value={speed} onChange={e=>setSpeed(+e.target.value)}>
        {[0.75,1,1.5,2].map(n=><option value={n} key={n}>{n}×</option>)}
      </select></label>
      {controls.settings}
    </dialog>
    <div className={full?"game-board min-h-0 flex-1 overflow-auto":"overflow-auto"}>
      <div className={fitLadder ? "ladder-screen" : "mx-auto space-y-3 pb-3"}
        style={fitLadder ? {"--course-zoom":zoom/100} as React.CSSProperties : {zoom:zoom/100, width:Math.max(100,zoom)+"%"}}>
        {children}
      </div>
    </div>
    <div className="game-controls sticky bottom-0 z-30 mt-2 flex shrink-0 flex-wrap items-center justify-center gap-2 rounded-2xl bg-slate-950/95 p-2 text-xs font-bold text-white shadow-lg backdrop-blur sm:text-sm">
      <button type="button" disabled={props.busy} onClick={()=>dialog.current?.showModal()} className="flex items-center gap-1.5 rounded-2xl border border-white/20 px-3 py-3 disabled:opacity-50"><Settings size={16}/>{ui[0]}</button>
      <div className="flex rounded-2xl border border-white/20 p-1">
        {[false,true].map(on=><button type="button" key={String(on)} disabled={props.busy} aria-pressed={controls.skills===on} onClick={()=>controls.setSkills(on)}
          className={"flex items-center gap-1 rounded-xl px-2 py-2 "+(controls.skills!==on?"text-slate-300":on?"bg-fuchsia-600":"bg-indigo-600")}>
          {on && <Zap size={14} fill="currentColor"/>}{ui[on?2:1]}</button>)}
      </div>
      <button type="button" disabled={props.busy || controls.disabled || !controls.count} onClick={controls.start}
        className="flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-base font-black shadow-lg shadow-indigo-600/40 hover:bg-indigo-500 disabled:opacity-50">
        <Play size={17} fill="currentColor"/>{ui[props.busy?6:3]}<span className="rounded-full bg-white/20 px-2 text-xs">{controls.count}</span>
      </button>
      <button type="button" className="flex items-center gap-1.5 rounded-2xl border border-white/20 px-3 py-3" onClick={toggle}>
        {full?<Minimize size={16}/>:<Maximize size={16}/>}{t[full?2:1]}
      </button>
    </div>
  </div>;
}
