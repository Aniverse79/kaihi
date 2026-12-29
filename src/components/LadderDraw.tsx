"use client";

import { PlayerPicker, useWinners, WinnerSettings } from "./WinnerSettings";

import "./ladder.css";
import { GameFrame } from "./GameFrame";
import { WinnerPopup } from "./WinnerPopup";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "./I18nProvider";
import { displayGameName } from "@/lib/gameNames";
import { loadSurvivors } from "@/lib/gameSurvivors";
import { rouletteAudio } from "@/lib/rouletteAudio";
import type { EventDTO } from "@/lib/types";

export const ladderLabels = {
  ko: {title:"사다리 타기", desc:"조별 사다리를 따라 결과를 확인하세요", back:"이벤트로", simple:"심플", skill:"능력 ON", group:"조", start:"START", win:"당첨", lose:"꽝", penalty:"벌칙", bomb:"💣 가로줄 폭탄", swap:"🔀 경로 교차", next:"상위 인원으로 다음 게임 →", count:"다음 게임 인원", pending:"모든 조를 진행하면 다음 게임으로 넘어갈 수 있습니다.", empty:"참가자가 없습니다.", again:"다시 시작"},
  ja: {title:"あみだくじ", desc:"グループごとにルートをたどって結果を発表", back:"イベントへ", simple:"シンプル", skill:"能力ON", group:"組", start:"START", win:"当たり", lose:"はずれ", penalty:"罰ゲーム", bomb:"💣 横線ボム", swap:"🔀 ルート交換", next:"上位の参加者で次のゲームへ →", count:"次のゲームの人数", pending:"全グループの結果が出ると次のゲームに進めます。", empty:"参加者がいません。", again:"もう一度"},
  en: {title:"Ladder Draw", desc:"Follow the ladder to reveal each group's results", back:"Back to event", simple:"Simple", skill:"Abilities on", group:"Group", start:"START", win:"Winner", lose:"Miss", penalty:"Forfeit", bomb:"💣 Rung bomb", swap:"🔀 Route swap", next:"Send top players to next game →", count:"Players advancing", pending:"Finish every group to continue to the next game.", empty:"No participants.", again:"Play again"},
};

type Member = EventDTO["members"][number];
type Rung = { y: number; lane: number; bomb?: boolean };
type Point = { t: number; lane: number; y: number };
type Round = { first:number; ticks:number[]; bombTime:number; swapTime:number; rungs: Rung[]; paths: Point[][]; finish: number[]; ranks: number[]; swap?: [number, number] };

const colors = ["#2563eb", "#db2777", "#0f766e", "#b45309", "#7c3aed", "#0369a1"];
const duration = 5800;
const bombAt = 0.44;
const swapAt = 0.76;

function makeRound(count: number, abilities: boolean, dense: boolean): Round {
  const rungs: Rung[] = [];
  const rows = dense ? 24 : 10;
  for (let row=1; row<=rows && count>1; row++) {
    const y = row/(rows+1);
    if (abilities && (Math.abs(y-bombAt)<0.015 || Math.abs(y-swapAt)<0.015)) continue;
    // Leave one lane between neighboring bridges so every turn is unambiguous.
    for (let lane=count===2 ? 0 : Math.floor(Math.random()*2); lane<count-1;) {
      rungs.push({y,lane});
      lane += Math.random()<0.72 ? 2 : 3;
    }
  }
  if (abilities && count > 1) {
    rungs.push({ y: bombAt, lane: Math.floor(Math.random() * (count - 1)), bomb: true });
  }
  const swapLane = Math.floor(Math.random() * (count - 1));
  const swap: Round["swap"] = abilities && count > 1 ? [swapLane, swapLane + 1] : undefined;
  const turns = rungs.map(r => ({ y: r.y, a: r.lane, b: r.lane + 1 }));
  if (swap) turns.push({ y: swapAt, a: swap[0], b: swap[1] });
  turns.sort((a, b) => a.y - b.y);
  const finish: number[] = [];
  const paths = Array.from({ length: count }, (_, start) => {
    let lane = start;
    const points = [{ t: 0, lane, y: 0 }];
    for (const {y,a,b} of turns) {
      if (lane !== a && lane !== b) continue;
      points.push({ t: y, lane, y });
      lane = lane === a ? b : a;
      points.push({ t: y, lane, y });
    }
    finish.push(lane);
    points.push({ t: 1, lane, y: 1 });
    return points;
  });
  const center = (count-1)/2;
  const ticks: number[] = [];
  let bombTime = Infinity;
  let swapTime = Infinity;
  const arrivals = paths.map((path,i)=>{
    const pace = 0.8 + Math.random()*0.45;
    for (let j=1; j<path.length; j++) {
      const from = path[j-1];
      const to = path[j];
      const crossing = from.lane !== to.lane;
      const length = crossing ? 0.05 : to.y-from.y;
      const segmentSpeed = pace * (0.65+Math.random()*0.7);
      to.t = from.t + length/segmentSpeed;
      if (crossing) {
        ticks.push(from.t);
        if (from.y===bombAt) bombTime = Math.min(bombTime,from.t);
        if (from.y===swapAt) swapTime = Math.min(swapTime,from.t);
      }
    }
    const merge = path[path.length-1].t + 0.18/pace;
    const arrival = merge + 0.16/(0.7+Math.random()*0.65);
    path.push({t:merge,lane:center,y:1.25},{t:arrival,lane:center,y:1.5});
    return {lane:finish[i],arrival};
  }).sort((a,b)=>a.arrival-b.arrival);
  const ranks: number[] = [];
  arrivals.forEach(({lane},rank)=>{ranks[lane]=rank;});
  return { rungs, paths, finish, ranks, swap, ticks, bombTime, swapTime,
    first:arrivals[0].arrival };
}

function position(path: Point[], progress: number) {
  const index = path.findIndex(point => point.t >= progress);
  if (index <= 0) return path[index === 0 ? 0 : path.length - 1];
  const a = path[index - 1];
  const b = path[index];
  const k = (progress - a.t) / (b.t - a.t);
  return { lane: a.lane + (b.lane - a.lane) * k, y: a.y + (b.y - a.y) * k };
}

export function LadderDraw({ event }: { event: EventDTO }) {
  const { locale } = useI18n();
  const shared = useWinners(event);
  const [speed,setSpeed] = useState(1);
  const t = ladderLabels[locale];
  const [incoming, setIncoming] = useState<string[] | null>(null);
  const [lastGroup,setLastGroup] = useState(0);
  const [group, setGroup] = useState(0);
  const [skills, setSkills] = useState(false);
  const [muted, setMuted] = useState(false);
  const [rounds, setRounds] = useState<Record<number, Round>>({});
  const [active, setActive] = useState<Round | null>(null);
  const [follow,setFollow] = useState<number | null>(null);
  const [dense,setDense] = useState(true);
  const [progress, setProgress] = useState(0);
  const [advance, setAdvance] = useState<number | null>(null);
  const frame = useRef(0);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("from") === "survivors") {
      setIncoming(loadSurvivors(event.id));
    }
    return () => cancelAnimationFrame(frame.current);
  }, [event.id]);

  const [frozen,setFrozen] = useState<EventDTO["members"] | null>(null);
  const available = frozen ?? shared.eligible;
  const groups = useMemo(() => {
    const members = incoming === null ? available : available.filter(m => incoming.includes(m.name));
    const number = Math.ceil(members.length / 12);
    // Distribute the remainder so a nearly full last group does not leave a single player alone.
    return Array.from({length: number}, (_, i) =>
      members.slice(Math.floor(i * members.length / number), Math.floor((i + 1) * members.length / number)));
  }, [available, incoming]);
  const members = groups[group] ?? [];
  useEffect(()=>{if(group>=groups.length && group!==0) setGroup(0);},[group,groups.length]);
  const board = active ?? rounds[group];
  const time = active ? progress : board ? board.first : 0;
  const complete = groups.length > 0 && groups.every((_, i) => Boolean(rounds[i]));
  const ranking = groups.flatMap((people, i) => {
    const round = rounds[i];
    return round ? people.map((member, lane) => ({ member, rank: round.ranks[round.finish[lane]] })) : [];
  }).sort((a,b) => a.rank - b.rank);
  const nextGroup = groups.findIndex((_,i)=>!rounds[i]);
  const count = Math.min(ranking.length, advance ?? groups.length);
  const x = (lane: number) => (lane + 0.5) * 100 / members.length;

  const start = () => {
    if (active || rounds[group] || !members.length) return;
    const round = makeRound(members.length, skills, dense);
    rouletteAudio.setEnabled(!muted);
    rouletteAudio.playCountdown(3);
    setFrozen(available);
    setActive(round);
    setProgress(0);
    const began = performance.now();
    let lastStep = 0;
    const animate = (now: number) => {
      const next = Math.min(round.first, (now - began) * speed / duration);
      setProgress(next);
      if (round.ticks.some(t=>t>lastStep && t<=next)) rouletteAudio.playPegClink(0.55);
      if (round.swap && lastStep < round.bombTime && next >= round.bombTime) rouletteAudio.playSuperBounce();
      if (round.swap && lastStep < round.swapTime && next >= round.swapTime) rouletteAudio.playLauncher();
      lastStep = next;
      if (next < round.first) {
        frame.current = requestAnimationFrame(animate);
      } else {
        rouletteAudio.playWinnerFanfare();
        const winner = round.finish.indexOf(round.ranks.indexOf(0));
        shared.save([String(members[winner].id)]);
        setLastGroup(group);
        setRounds(previous => ({ ...previous, [group]: round }));
        setActive(null);
      }
    };
    frame.current = requestAnimationFrame(animate);
  };

  const memberLabel = (member: Member) => displayGameName(member.name);
  const lines = useRef<HTMLDivElement>(null);
  const [trackHeight,setTrackHeight] = useState(416);
  useEffect(()=>{
    const node = lines.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry])=>setTrackHeight(entry.contentRect.height));
    observer.observe(node);
    return ()=>observer.disconnect();
  },[members.length]);
  const markers = members.map((member,i) => {
    const point = board ? position(board.paths[i], time) : {lane:i,y:0};
    return { member, i, point, offset:0 };
  });
  // Keep the dot on the path and stack nearby labels while players cross.
  const front = markers.reduce((best,m)=>m.point.y > best ? m.point.y : best,0);
  const closeUp = Boolean(active) && front >= 1;
  useEffect(()=>{
    if (!closeUp || !lines.current) return;
    const windowEl = lines.current.closest(".ladder-window");
    if (windowEl) windowEl.scrollLeft = (windowEl.scrollWidth-windowEl.clientWidth)/2;
    lines.current.querySelector(".ladder-goal")?.scrollIntoView({block:"nearest",inline:"center"});
  },[closeUp]);
  const placed: typeof markers = [];
  for (const marker of [...markers].sort((a,b)=>b.point.y-a.point.y)) {
    const nearby = placed.filter(other => Math.abs(other.point.lane - marker.point.lane) < 1);
    const spacing = Math.max(24, Math.min(40, trackHeight / 6));
    for (let step=0; step<=nearby.length*2+2; step++) {
      const offset = (step%2 ? -1 : 1) * Math.ceil(step/2) * spacing;
      const labelY = marker.point.y * trackHeight + offset;
      if (labelY < 0 || labelY > trackHeight * 1.5) continue;
      const clear = nearby.every(other =>
        Math.abs((marker.point.y-other.point.y)*trackHeight + offset-other.offset) >= spacing-1
      );
      if (clear) {
        marker.offset = offset;
        break;
      }
    }
    placed.push(marker);
  }
  const status = board?.swap && time >= board.bombTime && time < board.bombTime + 0.19 ? t.bomb
    : board?.swap && time >= board.swapTime && time < board.swapTime + 0.19 ? t.swap : "";

  return (
    <GameFrame muted={muted} setMuted={setMuted} history={shared} id={event.id} current="ladder" busy={Boolean(active)} speed={speed} setSpeed={setSpeed}
      controls={{skills,setSkills,count:members.length,disabled:!shared.ready || Boolean(rounds[group]),start,
        settings:<><WinnerSettings history={shared}/>
                    <label className="flex items-center gap-2 text-sm font-bold text-indigo-800">
            <input type="checkbox" disabled={Boolean(active)} checked={dense} onChange={e=>setDense(e.target.checked)}/>
            {{ko:"초복잡 사다리 · 24단",ja:"超複雑コース · 24段",en:"Expert ladder · 24 levels"}[locale]}
          </label>

          <PlayerPicker history={shared} locked={Boolean(frozen)} players={event.members.filter(m=>!incoming || incoming.includes(m.name))}/>
        </>}}>
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-gradient-to-r from-slate-900 to-indigo-900 p-5 text-white">
        <div>
          <Link href={"/e/" + event.id} className="text-sm text-sky-200">← {t.back}</Link>
          <h1 className="text-2xl font-black">{t.title}</h1>
          <p className="text-sm text-slate-300">{event.title}</p>
        </div>
        <div className="flex flex-wrap gap-2">

          <button type="button" aria-pressed={muted} onClick={() => { rouletteAudio.setEnabled(muted); setMuted(!muted); }} className="rounded-xl bg-slate-700 px-4 py-2 font-bold">{muted ? "🔇 OFF" : "🔊 ON"}</button>
        </div>
      </header>

      {!members.length ? <p className="rounded-xl bg-white p-5">{t.empty}</p> : (
        <div className="ladder-panel space-y-3 rounded-3xl border border-indigo-100 bg-white p-3 shadow-sm sm:p-5">
          <div className="ladder-options space-y-1">
          <nav className="flex flex-wrap gap-2">
            {groups.map((people,i) => (
              <button key={i} type="button" disabled={Boolean(active)} aria-pressed={i === group} onClick={() => { setGroup(i); setFollow(null); }}
                className={i === group ? "rounded-lg bg-indigo-700 px-3 py-2 text-sm font-bold text-white" : "rounded-lg bg-indigo-50 px-3 py-2 text-sm font-bold text-indigo-900"}>
                {locale === "en" ? t.group + " " + (i + 1) : (i + 1) + t.group} · {people.length}{rounds[i] ? " ✓" : ""}
              </button>
            ))}
          </nav>
          </div>
          <p className="text-xs text-slate-600">{{ko:"이름을 누르면 경로가 강조됩니다.",ja:"名前を押すとコマが光ります。",en:"Tap a name to highlight its marker."}[locale]}</p>
          <div className="ladder-window overflow-x-auto rounded-2xl border border-indigo-100 bg-gradient-to-b from-sky-50 via-white to-amber-50 p-3">
            <div className="ladder-course" style={{ "--lanes": members.length } as React.CSSProperties}>
              <div className="ladder-names grid items-end" style={{ gridTemplateColumns: "repeat(" + members.length + ", minmax(0,1fr))" }}>
                {members.map((m,i) => <button type="button" key={m.id} aria-pressed={follow===i} onClick={()=>setFollow(follow===i ? null : i)} className="break-all rounded-lg px-1 py-1 text-center text-xs font-bold hover:bg-sky-100 aria-pressed:bg-amber-200" style={{ color: colors[i % colors.length] }}>{memberLabel(m)}</button>)}
              </div>
              <div ref={lines} data-close={closeUp} className="ladder-lines relative mt-8 mb-[15rem] h-[416px]">
                <svg aria-hidden className="absolute top-full h-1/2 w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {members.map((m,i)=><line key={m.id} x1={x(i)} y1="0" x2="50" y2="50" stroke={colors[i%colors.length]} strokeOpacity=".55" strokeWidth="4" vectorEffect="non-scaling-stroke"/>)}
                  <path d="M50 50 V100" stroke="#4f46e5" strokeWidth="6" vectorEffect="non-scaling-stroke"/>
                </svg>
                <div className="ladder-goal absolute left-1/2 top-[150%] h-3 w-32 -translate-1/2 rounded-sm" style={{background:"repeating-conic-gradient(#0f172a 0 25%,white 0 50%) 0 0/12px 12px"}}/>
                {members.map((m,i) => <div key={m.id} className="absolute inset-y-0 w-1 -translate-x-1/2 rounded-full opacity-50" style={{ background:colors[i%colors.length], left: x(i) + "%" }} />)}
                {board?.rungs.filter(r => !r.bomb || time >= board.bombTime).map(r => <div key={r.y+"-"+r.lane} className={"absolute h-1 -translate-y-1/2 rounded-full " + (r.bomb ? "bg-amber-500 shadow-[0_0_10px_#f59e0b]" : "bg-slate-400")} style={{ top: r.y * 100 + "%", left: x(r.lane) + "%", width: 100 / members.length + "%" }} />)}
                {board?.swap && time >= board.swapTime && <div className="absolute h-0 border-t-2 border-dashed border-fuchsia-500" style={{ top: swapAt * 100 + "%", left: x(board.swap[0]) + "%", width: 100 / members.length + "%" }} />}
                {markers.map(({member,i,point,offset}) => {
                  const won = board && time >= board.first && board.ranks[board.finish[i]] === 0;
                  const highlight = won || follow === i || (closeUp && point.y === front);
                  const name = memberLabel(member);
                  const color = colors[i % colors.length];
                  return (
                    <div key={member.id} className="absolute" style={{
                      left:x(point.lane)+"%", top:point.y*100+"%",
                      zIndex:won ? 18 : highlight ? 16 : 10,
                      opacity:highlight || follow===null ? 1 : 0.45
                    }}>
                      {offset !== 0 && <>
                        <span className="absolute w-0.5" style={{top:Math.min(0,offset),height:Math.abs(offset),background:color}}/>
                        <span className="absolute size-2 -translate-1/2 rounded-full" style={{background:color}}/>
                      </>}
                      <button type="button" title={name} aria-pressed={follow===i}
                        onClick={()=>setFollow(follow===i ? null : i)}
                        className="game-name ladder-marker w-max max-w-[110px] -translate-1/2"
                        data-focus={highlight}
                        style={{top:offset, borderColor:color,
                          fontSize:"clamp(11px, min(" + 85 / Math.max(3,Array.from(name).length) + "px, " + 26 / members.length + "cqw), 22px)"}}>
                        <span className="line-clamp-2 break-all leading-tight">{name}</span>
                      </button>
                    </div>
                  );
                })}
                {status && <p role="status" className="pointer-events-none absolute inset-x-0 top-2 z-20 mx-auto w-fit rounded-full bg-amber-300 px-4 py-1 font-black text-slate-900 shadow">{status}</p>}
              </div>
              <div className="text-center text-sm font-black text-indigo-800">🏁 {board && time>=board.first ? memberLabel(members[board.finish.indexOf(board.ranks.indexOf(0))]) : "FINISH"}</div>
            </div>
          </div>

          {rounds[group] && <ul className="flex flex-wrap gap-2">{ranking.filter(row => members.some(m => m.id === row.member.id)).map(({member,rank}) =>
            <li key={member.id} className="break-all rounded-lg bg-slate-100 px-2 py-1 text-sm font-semibold">{rank + 1}. {memberLabel(member)} · {rank===0?t.win:rank===members.length-1?t.penalty:t.lose}</li>)}</ul>}
        </div>
      )}

      {!active && !complete && Object.keys(rounds).length > 0 && (
        <WinnerPopup history={shared} key={Object.keys(rounds).length} event={event} game="ladder" nextGroup
          winners={ranking.filter(row=>row.rank===0 && groups[lastGroup].includes(row.member)).map(row=>row.member.name)}
          standings={ranking.filter(row=>groups[lastGroup].includes(row.member)).map(row=>row.member.name)}
          replay={()=>{setFollow(null);setGroup(nextGroup);}}/>
      )}
      {complete ? (
        <footer className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-indigo-50 p-4">
          <label className="flex items-center gap-2 text-sm font-bold">{t.count}
            <input type="number" min={1} max={ranking.length} value={count} onChange={e => setAdvance(Math.max(1, Math.min(ranking.length, Number(e.target.value))))} className="w-20 rounded-lg border px-2 py-1" />
          </label>
          <WinnerPopup history={shared} event={event} game="ladder" replay={()=>{setFrozen(null);setRounds({});setGroup(0);setFollow(null);setAdvance(null);}} winners={ranking.filter(row => row.rank === 0).map(row => row.member.name)} advancing={ranking.slice(0,count).map(row => row.member.name)} />
          <button type="button" onClick={() => { setFrozen(null);setRounds({}); setGroup(0); setAdvance(null); }} className="rounded-xl border border-indigo-200 px-3 py-2 text-sm font-bold">{t.again}</button>
        </footer>
      ) : members.length > 0 && <p className="text-sm text-slate-600">{t.pending}</p>}
    </GameFrame>
  );
}
