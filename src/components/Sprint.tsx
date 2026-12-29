"use client";

import { PlayerPicker, useWinners, WinnerSettings } from "./WinnerSettings";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "./I18nProvider";
import { GameFrame } from "./GameFrame";
import { WinnerPopup } from "./WinnerPopup";
import { displayGameName } from "@/lib/gameNames";
import { loadSurvivors } from "@/lib/gameSurvivors";
import { rouletteAudio } from "@/lib/rouletteAudio";
import type { EventDTO } from "@/lib/types";
import "./race.css";

const words = {
  ko: ["달리기", "이벤트로", "심플", "능력 ON", "상위 인원", "다시 달리기", "참가자가 없습니다", "순위", "출발"],
  ja: ["かけっこ", "イベントへ", "シンプル", "能力ON", "上位人数", "もう一度", "参加者がいません", "順位", "スタート"],
  en: ["Sprint", "Back to event", "Simple", "Skills on", "Top runners", "Race again", "No participants", "Rank", "Start"]
};
const colors = ["#4338ca","#be123c","#0369a1","#047857","#a21caf","#b45309"];

function Runner({ color, moving }: { color: string; moving: boolean }) {
  return <svg aria-hidden viewBox="0 0 48 48" width="54" height="54" className={moving ? "sprinting" : ""}>
    <ellipse cx="21" cy="44" rx="16" ry="2.5" fill="#422419" opacity=".2"/>
    {[0,1].map(i => <g key={i} className="stride" style={{animationDelay: i ? "-.36s" : "0s", transformOrigin:"22px 29px", transform:"rotate("+(i?35:-35)+"deg)"}}>
      <path d="M22 29 L22 37 L16 41" fill="none" stroke="#202a46" strokeWidth="5" strokeLinecap="round"/>
      <path d="M16 41 L19 44" stroke="white" strokeWidth="5" strokeLinecap="round"/>
    </g>)}
    <path d="M24 20 L15 19 L10 25 M25 21 L32 26 L39 21" fill="none" stroke="#ffe0b5" strokeWidth="5" strokeLinecap="round"/>
    <path d="M26 19 L22 29" stroke={color} strokeWidth="13" strokeLinecap="round"/>
    <path d="M21 23 L27 25" stroke="white" strokeWidth="3"/>
    <circle cx="29" cy="12" r="10" fill="#ffdbad"/>
    <path d="M18 15 Q14 2 28 1 Q38 0 40 9 L26 8 L24 15Z" fill="#212942"/>
    <path d="M17 8 L39 7 L44 9 L18 12Z" fill={color}/>
    <circle cx="34" cy="13" r="1.6" fill="#192238"/>
  </svg>;
}

function makeRun(skills: boolean, comeback: boolean) {
  const pace = 0.071 + Math.random() * 0.018;
  const at = 2 + Math.random() * 4;
  const factor = skills ? (Math.random() < 0.5 ? 0.12 : 1.95) : 1;
  const kick = 1 + Math.random() * (comeback ? 2.3 : 0.6);
  const distance = (s: number) => pace * (s + Math.min(1.2, Math.max(0,s-at))*(factor-1) + Math.max(0,s-8)*(kick-1));
  const finish = 8 + (1-distance(8))/(pace*kick);
  return { distance, finish, at, factor, kick };
}

export function Sprint({event}: {event: EventDTO}) {
  const {locale} = useI18n();
  const shared = useWinners(event);
  const [speed,setSpeed] = useState(1);
  const t = words[locale];
  const [pool,setPeople] = useState(event.members);
  const [racing,setRacing] = useState<EventDTO["members"] | null>(null);
  const eligible = pool.filter(p=>shared.eligible.includes(p));
  const people = racing ?? eligible;
  const [runAmount,setRunAmount] = useState(1);
  const [skills,setSkills] = useState(false);
  const [muted,setMuted] = useState(false);
  const [amount,setAmount] = useState(1);
  const [comeback,setComeback] = useState(false);
  const [photo,setPhoto] = useState(true);
  const [runs,setRuns] = useState<ReturnType<typeof makeRun>[]>([]);
  const [time,setTime] = useState(0);
  useEffect(() => {
    if (new URLSearchParams(location.search).get("from") === "survivors") {
      const incoming = loadSurvivors(event.id);
      if (incoming) setPeople(event.members.filter(p=>incoming.includes(p.name)));
    }
  },[event]);
  const lanes = useRef<HTMLDivElement>(null);
  const end = useMemo(()=>runs.length ? Math.min(...runs.map(r=>r.finish)) : 0,[runs]);
  const done = end > 0 && time >= end;
  const busy = runs.length > 0 && !done;
  useEffect(()=>{
    if (!runs.length || done) return;
    const start = performance.now();
    const focus = end-0.6;
    let frame = 0;
    let last = -3;
    function step(now: number) {
      const elapsed = (now-start)/1000-3;
      const clock = elapsed < 0 ? elapsed : elapsed * speed;
      const slowed = photo ? Math.min(2.4,Math.max(0,clock-focus))*0.65 : 0;
      const seconds = Math.min(end,clock-slowed);
      if (last < focus && seconds >= focus && photo) rouletteAudio.playLauncher();
      if (seconds > 0 && Math.floor(last*4) < Math.floor(seconds*4)) rouletteAudio.playPegClink(0.16);
      if (runs.some(r=>last<r.finish && seconds>=r.finish)) rouletteAudio.playFinishTick();
      if (seconds < 1 && Math.floor(seconds)>Math.floor(last)) rouletteAudio.playCountdown(-Math.floor(seconds));
      if (runs.some(r=>r.factor>1 && last<r.at && seconds>=r.at)) rouletteAudio.playBumperBounce();
      if (runs.some(r=>r.factor<1 && last<r.at && seconds>=r.at)) rouletteAudio.playSuperBounce();
      last = seconds;
      setTime(seconds);
      if (seconds < end) frame = requestAnimationFrame(step);
      else {
        const podium = runs.map((run,i)=>({finish:run.finish,id:people[i].id}))
          .sort((a,b)=>a.finish-b.finish).slice(0,runAmount);
        shared.save(podium.map(row=>String(row.id)));
        rouletteAudio.playWinnerFanfare();
      }
    }
    frame = requestAnimationFrame(step);
    return ()=>cancelAnimationFrame(frame);
  },[runs,end,speed,photo,done]);
  const order = people.map((person,i)=>({person,i,run:runs[i], progress:runs[i]?.distance(Math.max(time,0)) ?? 0}))
    .sort((a,b)=> done ? a.run.finish-b.run.finish : b.progress-a.progress);
  const leader = order[0];
  const focusLane = busy && time > 0 && leader ? leader.i : -1;
  useLayoutEffect(()=>{
    const viewport = lanes.current;
    if (!viewport || focusLane < 0) return;
    const lane = viewport.firstElementChild?.children[focusLane] as HTMLElement | undefined;
    if (!lane) return;
    viewport.scrollTop = lane.offsetTop + (lane.offsetHeight - viewport.clientHeight)/2;
    viewport.scrollIntoView({block:"nearest",behavior:"instant"});
  },[focusLane]);
  const winners = order.slice(0,runAmount).map(row=>row.person.name);
  function start() {
    rouletteAudio.setEnabled(!muted);
    rouletteAudio.playCountdown(3);
    if (lanes.current) lanes.current.scrollTop = 0;
    setTime(-3);
    setRacing(eligible);
    setRunAmount(Math.min(amount,eligible.length));
    setRuns(eligible.map(()=>makeRun(skills,comeback)));
  }
  return <GameFrame muted={muted} setMuted={setMuted} history={shared} id={event.id} current="race" busy={busy} speed={speed} setSpeed={setSpeed}
    controls={{skills,setSkills,count:eligible.length,start,disabled:!shared.ready,settings:<>
      <WinnerSettings history={shared}/>
      <div className="space-y-4">
                <label className="text-sm font-bold">{t[4]} <select disabled={busy} value={Math.min(amount,eligible.length)} onChange={e=>setAmount(+e.target.value)} className="rounded-lg bg-slate-100 p-2">{eligible.map((p,i)=><option key={p.id}>{i+1}</option>)}</select></label>
        <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" disabled={busy} checked={photo} onChange={e=>setPhoto(e.target.checked)}/>{{ko:"결승 슬로 모션",ja:"ゴール直前スロー",en:"Slow-motion finish"}[locale]}</label>
        <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" disabled={busy} checked={comeback} onChange={e=>setComeback(e.target.checked)}/>{{ko:"🔥 막판 역전",ja:"🔥 大逆転",en:"🔥 Final surge"}[locale]}</label>

        <PlayerPicker history={shared} players={pool}/>
      </div>
    </>}}>
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-slate-900 p-5 text-white">
      <div><Link href={"/e/"+event.id} className="text-sm text-teal-200">← {t[1]}</Link>
        <h1 className="text-2xl font-black">{t[0]}</h1><p className="text-sm">{event.title}</p></div>
      <div className="flex gap-2">

        <button aria-pressed={muted} className="rounded-xl bg-slate-700 px-3" onClick={()=>{rouletteAudio.setEnabled(muted);setMuted(!muted)}}>{muted?"🔇 OFF":"🔊 ON"}</button>
      </div>
    </header>
    {!people.length ? <p>{t[6]}</p> : <>
      <div className="race-clock flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3 shadow-sm">
        <strong className="tabular-nums">{time<0?Math.ceil(-time): time.toFixed(2)+" s"}</strong>

      </div>
      <div className="race-arena overflow-hidden rounded-2xl bg-slate-900 shadow-lg">
        <div className="race-leaders flex gap-3 overflow-x-auto p-3 text-sm font-bold text-white">
          {time<0 && <strong className="text-amber-300">{Math.ceil(-time)}</strong>}
          {time>0 ? order.slice(0,3).map(({person},i)=><span key={person.id}>{["🥇","🥈","🥉"][i]} {displayGameName(person.name)}</span>) : <span>🏁 {people.length} {skills && " · ⚡ ×1.95 · 🍌 ×0.12"}</span>}
        </div>
        <div ref={lanes} className="sprint-viewport max-h-[56dvh] overflow-x-clip overflow-y-auto">
          <div className="sprint-camera relative" style={{
            transformOrigin: Math.min(100,(leader?.progress ?? 0)*110)+"% " + (focusLane < 0 ? 50 : (focusLane+0.5)*100/people.length) + "%",
            transform: focusLane < 0 ? "none" : leader.progress >= 0.8 ? "scale(var(--race-zoom))" : "scale(1.12)"
          }}>
          {people.map((p,i)=>{
            const run=runs[i];
            const progress = run && time>=run.finish ? 1 : run ? Math.min(1,run.distance(Math.max(0,time))) : 0;
            const active = run && time>=run.at && time<run.at+1.2 && run.factor!==1;
            const name = displayGameName(p.name);
            const leading = time>0 && leader.i===i;
            return <div key={p.id} className="flex h-[102px] border-b border-white/70 bg-orange-200 even:bg-orange-100">
              <div className="grid w-9 shrink-0 place-items-center bg-slate-800 font-black text-teal-200">{i+1}</div>
              <div className="sprint-track relative mx-8 flex-1">
                {run && run.factor!==1 && time<run.at && <span className="absolute top-[70%] -translate-1/2" style={{left:run.distance(run.at)*100+"%"}}>{run.factor>1?"⚡":"🍌"}</span>}
                <div className="game-name sprint-name" data-focus={leading} title={name} style={{
                  left:progress*100+"%", transform:"translateX("+(-100*progress)+"%)",
                  borderColor:colors[i%colors.length],
                  "--tip":Math.max(10,Math.min(90,progress*100))+"%",
                  fontSize:Array.from(name).length>8 ? "15px" : "clamp(17px,4cqw,22px)"
                } as React.CSSProperties}><span className="line-clamp-1">{name}</span></div>
                <div className="absolute top-[70%] z-10 -translate-1/2" style={{left:progress*100+"%"}}>
                  <Runner color={colors[i%colors.length]} moving={busy && time>0 && progress<1}/>
                  {run && run.kick > 1.6 && time >= 8 && progress < 1 && <span className="absolute top-2 -left-3 animate-pulse">🔥</span>}
                  {active && <span className="absolute -top-1 -right-2 animate-bounce">{run.factor>1?"⚡":"🍌"}</span>}
                </div>
              </div>
            </div>;
          })}
          </div>
        </div>
      </div>
      {done && <div className="space-y-3 rounded-3xl bg-white p-4 shadow-md">
        <h2 className="text-lg font-black">🏆 {t[7]}</h2>
        <ol className="max-h-60 overflow-auto">{order.map(({person,run},i)=><li key={person.id} className={"flex justify-between rounded-lg p-2 tabular-nums "+(i<runAmount?"bg-amber-100 font-bold":"")}><span>{i+1}. {displayGameName(person.name)}</span><span>{run.finish.toFixed(3)} s</span></li>)}</ol>
        <WinnerPopup history={shared} event={event} game="race" replay={eligible.length ? start : undefined} standings={order.map(row=>row.person.name)} winners={winners}/>
      </div>}
    </>}
  </GameFrame>;
}
