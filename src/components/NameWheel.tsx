"use client";

import { PlayerPicker, useWinners, WinnerSettings } from "./WinnerSettings";

import Link from "next/link";
import { memo, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { GameFrame } from "./GameFrame";
import { WinnerPopup } from "./WinnerPopup";
import { useI18n } from "./I18nProvider";
import { displayGameName } from "@/lib/gameNames";
import { loadSurvivors } from "@/lib/gameSurvivors";
import { rouletteAudio } from "@/lib/rouletteAudio";
import type { EventDTO } from "@/lib/types";

const words = {
  ko: { title:"원판 룰렛", spin:"돌리기", busy:"회전 중", back:"이벤트로", reset:"처음부터", exclude:"이전 당첨자 제외", empty:"추첨할 참가자가 없습니다", sound:"효과음", result:"당첨", players:"참가자" },
  ja: { title:"名前ルーレット", spin:"回す", busy:"回転中", back:"イベントへ", reset:"リセット", exclude:"当選者を除外", empty:"抽選対象者がいません", sound:"効果音", result:"当選", players:"参加者" },
  en: { title:"Name Wheel", spin:"Spin", busy:"Spinning", back:"Back to event", reset:"Reset", exclude:"Exclude past winners", empty:"No eligible players", sound:"Sound", result:"Winner", players:"Players" }
};
type Players = EventDTO["members"];
const palette = ["#4338ca","#0e7490","#be185d","#6d28d9","#047857","#c2410c"];

function pointer(angle: number, count: number) {
  const sector = Math.floor(angle * count / 360);
  return count - 1 - sector % count;
}

const Disc = memo(function Disc({ players }: { players: Players }) {
  const step = 360 / players.length;
  const colors = players.map((_,i) => {
    const color = i && i === players.length - 1 && i % palette.length === 0 ? "#9f1239" : palette[i % palette.length];
    return color+" "+i*step+"deg "+(i+1)*step+"deg";
  });
  return <div className="size-full rounded-full" style={{ background:players.length===1 ? palette[0] : "conic-gradient("+colors.join(",")+")" }}>
    <svg viewBox="0 0 600 600" className="size-full" aria-hidden>
      {players.map((member,i)=>{
        const angle = (i+0.5)*step;
        const name = displayGameName(member.name);
        const label = players.length>72 ? String(i+1) : name;
        const size = Math.min(22, 840/players.length, 170/Array.from(label).length);
        const width = Math.max(50,Array.from(label).length*size+14);
        const height = size*1.4;
        return <g key={member.id} transform={"rotate("+angle+" 300 300)"}>
          <rect x={300-height/2} y={21} width={height} height={width} rx={height/3} fill="#020617" fillOpacity=".92" stroke={palette[i%palette.length]} strokeWidth="1.5"/>
          <text transform={angle<180?"translate(300 28) rotate(90)":"translate(300 28) rotate(-90)"}
            textAnchor={angle<180?"start":"end"} dominantBaseline="central" fill="white" fontWeight="800" fontSize={size}>{label}</text>
          <g transform={"rotate("+(-step/2)+" 300 300)"}>
            <path d="M300 0V300" stroke="white" strokeOpacity=".32" strokeWidth="2"/>
            <circle cx="300" cy="10" r="4" fill="#fef3c7"/>
          </g>
        </g>;
      })}
    </svg>
  </div>;
});

const glideMs = 3000;
const glideDegrees = 90;

// Match angular velocity at the transition, then coast to rest under constant friction.
function wheelAngle(start: number, target: number, elapsed: number, fastMs: number) {
  const remaining = Math.max(0, fastMs + glideMs - elapsed);
  if (remaining <= glideMs) {
    return target - glideDegrees * (remaining / glideMs) ** 2;
  }
  const entrySpeed = 2 * glideDegrees / glideMs;
  const fastRemaining = fastMs - elapsed;
  const brakingDistance = target - start - glideDegrees - entrySpeed * fastMs;
  return target - glideDegrees - entrySpeed * fastRemaining
    - brakingDistance * (fastRemaining / fastMs) ** 2;
}

export function NameWheel({event}: {event:EventDTO}) {
  const {locale} = useI18n();
  const shared = useWinners(event);
  const t = words[locale];
  const [pool,setPool] = useState(event.members);
  const [disc,setDisc] = useState(event.members);
  const [history,setHistory] = useState<Players>([]);
  const [skills,setSkills] = useState(false);
  const [speed,setSpeed] = useState(1);
  const [muted,setMuted] = useState(false);
  const [busy,setBusy] = useState(false);
  const [index,setIndex] = useState(0);
  const wheel = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const rotation = useRef(0);

  useEffect(()=>{
    if(new URLSearchParams(location.search).get("from")==="survivors"){
      const names = loadSurvivors(event.id);
      if(names){
        const people = event.members.filter(member=>names.includes(member.name));
        setPool(people);
        setDisc(people);
      }
    }
    return ()=>cancelAnimationFrame(frame.current);
  },[event]);

  const eligible = pool.filter(member=>shared.eligible.includes(member));
  const winner = !busy && history.at(-1);
  const displayed = busy || winner ? disc : eligible;
  function spin(){
    if(frame.current || !eligible.length) return;
    const count = eligible.length;
    const chosen = Math.floor(Math.random()*count);
    const start = rotation.current % 360;
    const target = 360*(skills ? 8+Math.floor(Math.random()*5) : 7) - (chosen+0.5)*360/count;
    const fastMs = 3100 / speed;
    const began = performance.now();
    let previous = Math.floor(start*count/360);
    setDisc(eligible);
    setBusy(true);
    setIndex(pointer(start,count));
    rouletteAudio.setEnabled(!muted);
    rouletteAudio.playLauncher();
    function animate(now:number){
      const elapsed = Math.max(0, now - began);
      const p = Math.min(1, elapsed / (fastMs + glideMs));
      const angle = wheelAngle(start, target, elapsed, fastMs);
      rotation.current = angle;
      if(wheel.current) wheel.current.style.transform = "rotate("+angle+"deg)";
      const sector = Math.floor(angle*count/360);
      if(previous!==sector){
        previous=sector;
        setIndex(pointer(angle,count));
        rouletteAudio.playPegClink(0.45+p*0.5);
      }
      if(p<1){
        frame.current=requestAnimationFrame(animate);
        return;
      }
      frame.current=0;
      setIndex(chosen);
      shared.save([String(eligible[chosen].id)]);
      setHistory(old=>[...old,eligible[chosen]]);
      setBusy(false);
      rouletteAudio.playWinnerFanfare();
    }
    frame.current=requestAnimationFrame(animate);
  }
  function reset(){
    setHistory([]);
    setDisc(pool);
    setIndex(0);
    rotation.current=0;
    if(wheel.current) wheel.current.style.transform="rotate(0deg)";
  }
  return <GameFrame muted={muted} setMuted={setMuted} history={shared} id={event.id} current="wheel" busy={busy} speed={speed} setSpeed={setSpeed}
    controls={{skills,setSkills,count:eligible.length,start:spin,disabled:!shared.ready,settings:<>
      <WinnerSettings history={shared} onReset={reset}/>
      <p className="text-sm">{{ko:"능력 버전에서는 회전 수가 매번 달라집니다.",ja:"能力ONで回転数がランダムになります。",en:"Abilities randomize the number of turns."}[locale]}</p>
      <PlayerPicker history={shared} players={pool}/>
    </>}}>
    <div className="wheel-shell overflow-hidden rounded-3xl bg-slate-950 p-2 text-white shadow-xl sm:p-6">
      <header className="flex items-center justify-between gap-3">
        <div><Link className="text-xs text-cyan-200" href={"/e/"+event.id}>← {t.back}</Link>
          <h1 className="text-2xl font-black">{t.title}</h1>
          <p className="break-all text-sm text-slate-300">{event.title}</p>
        </div>
        <button aria-label={t.sound} aria-pressed={!muted} onClick={()=>{rouletteAudio.setEnabled(muted);setMuted(!muted)}} className="rounded-2xl bg-slate-800 p-3">{muted?<VolumeX/>:<Volume2/>}</button>
      </header>
      <div className="wheel-layout mt-5 flex flex-col items-center gap-6">
        <div className="wheel-disc relative mx-auto aspect-square w-full max-w-[min(84dvh,1120px)] rounded-full border-[7px] border-amber-300 bg-slate-800 p-1 shadow-[0_0_50px_#6366f155]">
          <div ref={wheel} className="size-full will-change-transform">{displayed.length>0 && <Disc players={displayed}/>}</div>
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 border-x-[15px] border-t-[34px] border-x-transparent border-t-amber-300 drop-shadow-lg"/>
          <button disabled={busy||!eligible.length} onClick={spin} className="absolute top-1/2 left-1/2 grid aspect-square w-[23%] -translate-1/2 place-items-center rounded-full border-4 border-white bg-amber-300 text-sm font-black text-slate-950 shadow-xl disabled:bg-slate-200 sm:text-xl">{busy?"•••":t.spin}</button>
        </div>
        <div className="wheel-info w-full min-w-0 max-w-3xl space-y-4">
          <div className="rounded-2xl border border-white/15 bg-white/5 p-4 text-center">
            <p className="text-sm font-bold text-amber-200">{busy?t.busy:winner?"🏆 "+t.result:t.players}</p>
            <p aria-live={busy?"off":"polite"} className="game-name mt-1 break-all" data-focus={Boolean(winner)}>{winner?displayGameName(winner.name):busy && disc[index]?displayGameName(disc[index].name):eligible.length}</p>
          </div>
          {!eligible.length && <p>{t.empty}</p>}
          <details>
            <summary className="cursor-pointer text-sm text-slate-300">{t.players} · {displayed.length}</summary>
            <ol className="mt-2 max-h-44 overflow-auto text-sm">{displayed.map((m,i)=><li key={m.id} className={i===index && (busy||winner)?"text-amber-300":""}>{i+1}. {displayGameName(m.name)}</li>)}</ol>
          </details>
          {history.length>0 && <button disabled={busy} className="text-sm underline" onClick={reset}>{t.reset}</button>}
        </div>
      </div>
    </div>
    {winner && <WinnerPopup history={shared} event={event} game="wheel" replay={eligible.length ? spin : undefined} winners={history.map(m=>m.name)}/>}
  </GameFrame>;
}
