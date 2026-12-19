"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize, Minimize, Minus, Plus, Gamepad2 } from "lucide-react";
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

export function GameFrame({children, speed, setSpeed, ...props}: Props & {
  children: ReactNode; speed: number; setSpeed: (speed:number)=>void
}) {
  const {locale} = useI18n();
  const t = labels[locale];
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
  const fitLadder = full && props.current === "ladder";
  const control = "rounded-lg bg-slate-100 px-2 py-2 text-xs font-bold hover:bg-indigo-100 disabled:opacity-40";
  return <div ref={root} className={full ? "fixed inset-0 z-[9999] flex h-dvh w-screen flex-col overflow-hidden bg-slate-100 p-2" : "relative left-1/2 w-[calc(100vw-1rem)] max-w-5xl -translate-x-1/2"}>
    <div className="mb-2 flex flex-wrap items-center justify-between gap-1 rounded-2xl border border-slate-200 bg-white p-2 text-slate-900 shadow-sm">
      <GameSwitch {...props}/>
      <label className="text-xs font-bold">{t[4+games.length]} <select className={control} disabled={props.busy} value={speed} onChange={e=>setSpeed(+e.target.value)}>
        {[0.75,1,1.5,2].map(n=><option value={n} key={n}>{n}×</option>)}
      </select></label>
      <div className="flex items-center gap-1">
        <button aria-label="−" className={control} disabled={zoom<=75} onClick={()=>setZoom(zoom-25)}><Minus size={16}/></button>
        <button className={control} onClick={()=>setZoom(100)}>{zoom}%</button>
        <button aria-label="+" className={control} disabled={zoom>=200} onClick={()=>setZoom(zoom+25)}><Plus size={16}/></button>
      </div>
      <button className="flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white" onClick={toggle}>
        {full?<Minimize size={16}/>:<Maximize size={16}/>}{t[full?2:1]}
      </button>
    </div>
    <div className={full?"min-h-0 flex-1 overflow-auto":"overflow-auto"}>
      <div className={fitLadder ? "ladder-screen" : "mx-auto space-y-3 pb-3"}
        style={fitLadder ? {"--course-zoom":zoom/100} as React.CSSProperties : {zoom:zoom/100, width:Math.max(100,zoom)+"%"}}>
        {children}
      </div>
    </div>
  </div>;
}
