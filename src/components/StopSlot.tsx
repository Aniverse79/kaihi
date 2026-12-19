"use client";

import { GameFrame } from "./GameFrame";
import { WinnerPopup } from "./WinnerPopup";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Crown, Play, RotateCcw, Sparkles, Users, Zap } from "lucide-react";
import { useI18n } from "./I18nProvider";
import { SLOT_DICTIONARIES } from "@/lib/slotI18n";
import { loadSurvivors } from "@/lib/gameSurvivors";
import { rouletteAudio } from "@/lib/rouletteAudio";
import { displayGameName } from "@/lib/gameNames";
import type { EventDTO } from "@/lib/types";

const ROW_H = 72;
const BASE_SPEED = 17; // names per second
const REACH_SPEED = 4.5;
const SLIP_CHANCE = 0.35;
const REVIVE_CHANCE = 0.25;
const MAX_REELS = 5;

interface StopPlan {
  from: number;
  to: number;
  final: number;
  start: number;
  dur: number;
  slip: boolean;
}

interface Reel {
  list: string[];
  pos: number;
  speed: number;
  targetSpeed: number;
  phase: "spinning" | "stopping" | "stopped";
  stop?: StopPlan;
  finalName?: string;
  slipAt?: number;
  autoStopAt?: number;
}

type GamePhase = "setup" | "playing" | "revive" | "result";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

function makeReel(names: string[], speed = BASE_SPEED): Reel {
  const list = shuffle(names);
  return {
    list,
    pos: Math.random() * list.length,
    speed,
    targetSpeed: speed,
    phase: "spinning",
  };
}

/** Plans where a spinning reel will land, skipping names already reserved by other reels. */
function planStop(
  r: Reel,
  reserved: Set<string>,
  now: number,
  dur: number,
  slip: boolean
) {
  const dist = (r.speed * dur) / 2;
  let final = Math.ceil(r.pos + dist) + (slip ? 1 : 0);
  let guard = 0;
  while (reserved.has(r.list[mod(final, r.list.length)]) && guard++ < r.list.length) {
    final++;
  }
  const to = slip ? final - 1 : final;
  r.stop = { from: r.pos, to, final, start: now, dur, slip };
  r.phase = "stopping";
  r.finalName = r.list[mod(final, r.list.length)];
  reserved.add(r.finalName);
}

export function StopSlot({ event }: { event: EventDTO }) {
  const { locale } = useI18n();
  const [speed,setSpeed] = useState(1);
  const st = SLOT_DICTIONARIES[locale];

  const allNames = useMemo(() => event.members.map((m) => m.name), [event.members]);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(allNames));
  const [survivorsFrom, setSurvivorsFrom] = useState<number | null>(null);
  const [winnersCount, setWinnersCount] = useState(3);
  const [excludePrev, setExcludePrev] = useState(true);
  const [history, setHistory] = useState<string[]>([]);
  const [skillMode, setSkillModeState] = useState(false);
  const [phase, setPhase] = useState<GamePhase>("setup");
  const [, setFrame] = useState(0);
  const [results, setResults] = useState<Array<{ name: string; revived: boolean }>>([]);
  const [auto,setAuto] = useState(false);
  const [reachOn, setReachOn] = useState(false);
  const [muted, setMuted] = useState(false);
  const tickRef = useRef(0);
  const settledAt = useRef<number | null>(null);
  const replacement = useRef(-1);
  const pendingChange = useRef(false);

  const reelsRef = useRef<Reel[]>([]);
  const reviveRef = useRef<Reel | null>(null);
  const nextStopRef = useRef(0);
  const reservedRef = useRef<Set<string>>(new Set());
  const phaseRef = useRef<GamePhase>("setup");
  const skillRef = useRef(false);
  const nowRef = useRef(0);
  const finishedRef = useRef(false);
  const poolRef = useRef<string[]>([]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Load persisted skill mode + incoming survivors
  useEffect(() => {
    try {
      if (window.localStorage.getItem("kaihi-slot-skillmode") === "1") {
        skillRef.current = true;
        setSkillModeState(true);
      }
    } catch {
      // ignore
    }
    try {
      if (new URLSearchParams(window.location.search).get("from") === "survivors") {
        const names = loadSurvivors(event.id);
        if (names && names.length) {
          const valid = names.filter((n) => allNames.includes(n));
          if (valid.length) {
            setSelected(new Set(valid));
            setSurvivorsFrom(valid.length);
          }
        }
      }
    } catch {
      // ignore
    }
  }, [event.id, allNames]);

  const setSkillMode = (on: boolean) => {
    skillRef.current = on;
    setSkillModeState(on);
    try {
      window.localStorage.setItem("kaihi-slot-skillmode", on ? "1" : "0");
    } catch {
      // ignore
    }
  };

  const pool = useMemo(
    () =>
      allNames.filter(
        (n) => selected.has(n) && !(excludePrev && history.includes(n))
      ),
    [allNames, selected, excludePrev, history]
  );
  const reelCount = Math.min(winnersCount, MAX_REELS);
  const canStart = pool.length >= reelCount && pool.length >= 1;
  const isRunning = phase === "playing" || phase === "revive";

  const finishGame = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const winners: Array<{ name: string; revived: boolean }> = reelsRef.current.map((r) => ({
      name: r.finalName || "",
      revived: false,
    }));
    const rv = reviveRef.current;
    if (rv?.finalName) winners[replacement.current] = { name: rv.finalName, revived: true };
    setResults(winners);
    setHistory((h) => [...h, ...winners.map((w) => w.name).filter((n) => !h.includes(n))]);
    rouletteAudio.playWinnerFanfare();
    phaseRef.current = "result";
    setReachOn(false);
    setPhase("result");
  }, [event.id]);

  const startRevive = useCallback(() => {
    const winnerNames = new Set(reelsRef.current.map((r) => r.finalName));
    const rest = poolRef.current.filter((n) => !winnerNames.has(n));
    if (rest.length === 0) {
      finishGame();
      return;
    }
    replacement.current = Math.floor(Math.random() * reelsRef.current.length);
    const rv = makeReel(rest, 14);
    rv.autoStopAt = nowRef.current + 1800;
    reviveRef.current = rv;
    phaseRef.current = "revive";
    setPhase("revive");
    rouletteAudio.playCountdown(2);
  }, [finishGame]);

  // Animation loop
  useEffect(() => {
    if (phase !== "playing" && phase !== "revive") return;
    let raf = 0;
    let last = performance.now();
    const stepReel = (r: Reel, dt: number, now: number): boolean => {
      // returns true when the reel has just stopped
      if (r.phase === "spinning") {
        r.speed += (r.targetSpeed - r.speed) * Math.min(1, dt * 6);
        r.pos += r.speed * dt;
      } else if (r.phase === "stopping" && r.stop) {
        const s = r.stop;
        const t = (now - s.start) / 1000;
        if (t < s.dur) {
          const k = t / s.dur;
          r.pos = s.from + (s.to - s.from) * (1 - (1 - k) * (1 - k));
        } else if (s.slip) {
          r.pos = s.to;
          if (t < s.dur + 0.3) return false;
          if (!r.slipAt) {
            r.slipAt = now;
            rouletteAudio.playSuperBounce();
          }
          const k = Math.min(1, (now - r.slipAt) / 180);
          r.pos = s.to + (s.final - s.to) * (k * k * (3 - 2 * k));
          if (k >= 1) {
            r.pos = s.final;
            r.phase = "stopped";
            return true;
          }
        } else {
          r.pos = s.final;
          r.phase = "stopped";
          return true;
        }
      }
      return false;
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      nowRef.current = now;

      let justStopped = false;
      for (const r of reelsRef.current) {
        if (stepReel(r, dt, now)) justStopped = true;
      }
      const rv = reviveRef.current;
      if (rv) {
        if (rv.phase === "spinning" && rv.autoStopAt && now >= rv.autoStopAt) {
          const reserved = new Set<string>(reelsRef.current.map((x) => x.finalName || ""));
          planStop(rv, reserved, now, 0.65, false);
        }
        if (stepReel(rv, dt, now)) justStopped = true;
      }
      if (justStopped) rouletteAudio.playFinishTick();
      if (justStopped && skillRef.current && reelsRef.current.filter(r=>r.phase==="spinning").length===1) rouletteAudio.playLauncher();
      if (now - tickRef.current > 95 && (rv?.phase === "spinning" || reelsRef.current.some(r => r.phase === "spinning"))) {
        tickRef.current = now;
        rouletteAudio.playPegClink(0.2);
      }

      if (phaseRef.current === "playing") {
        const lastOnly = skillRef.current && reelsRef.current.length > 1 && reelsRef.current.at(-1)?.phase === "spinning" && reelsRef.current.slice(0, -1).every(r => r.phase === "stopped");
        setReachOn(Boolean(lastOnly));
        const allStopped =
          reelsRef.current.length > 0 && reelsRef.current.every((r) => r.phase === "stopped");
        if (allStopped && settledAt.current === null) {
          pendingChange.current = skillRef.current && poolRef.current.length > reelsRef.current.length && Math.random() < REVIVE_CHANCE;
          settledAt.current = now + (pendingChange.current ? 1000 : 0);
        }
        if (allStopped && settledAt.current !== null && now >= settledAt.current) {
          if (pendingChange.current) {
            startRevive();
          } else {
            finishGame();
          }
        }
      } else if (phaseRef.current === "revive" && rv?.phase === "stopped") {
        finishGame();
      }

      setFrame((f) => (f + 1) % 1_000_000);
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, startRevive, finishGame]);

  const startGame = () => {
    if (!canStart) return;
    rouletteAudio.setEnabled(!muted);
    settledAt.current = null;
    pendingChange.current = false;
    poolRef.current = pool;
    reelsRef.current = Array.from({ length: reelCount }, () => makeReel(pool, BASE_SPEED * speed));
    reviveRef.current = null;
    nextStopRef.current = 0;
    reservedRef.current = new Set();
    finishedRef.current = false;
    setResults([]);
    setReachOn(false);
    phaseRef.current = "playing";
    setPhase("playing");
    rouletteAudio.playCountdown(3);
  };

  const pressStop = useCallback(() => {
    if (phaseRef.current !== "playing") return;
    const idx = nextStopRef.current;
    const reels = reelsRef.current;
    if (idx >= reels.length) return;
    if (skillRef.current && idx === reels.length - 1 && reels.slice(0, idx).some(reel => reel.phase !== "stopped")) return;
    const r = reels[idx];
    if (r.phase !== "spinning") return;
    const slip = skillRef.current && Math.random() < SLIP_CHANCE;
    planStop(
      r,
      reservedRef.current,
      performance.now(),
      0.4 + Math.random() * 0.4,
      slip
    );
    rouletteAudio.playBumperBounce();
    nextStopRef.current = idx + 1;

    // Reach: slow down the final reel for suspense
    const next = reels[idx + 1];
    if (skillRef.current && next && idx + 1 === reels.length - 1 && reels.length > 1) {
      next.targetSpeed = REACH_SPEED;
      rouletteAudio.playCountdown(2);
    } else if (idx + 1 >= reels.length) {
      setReachOn(false);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.target instanceof HTMLSelectElement) && !e.repeat && e.code === "Space" && phaseRef.current === "playing") {
        e.preventDefault();
        pressStop();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pressStop]);

  useEffect(() => {
    if (!auto || phase !== "playing") return;
    const timer = window.setInterval(pressStop, 1450 / speed);
    return () => window.clearInterval(timer);
  }, [auto, phase, pressStop, speed]);

  const resetToSetup = () => {
    phaseRef.current = "setup";
    reelsRef.current = [];
    reviveRef.current = null;
    setReachOn(false);
    setPhase("setup");
  };


  const toggleName = (n: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });

  const nowTs = nowRef.current;

  const renderReel = (r: Reel, key: string, opts?: { highlight?: boolean; revive?: boolean }) => {
    const base = Math.floor(r.pos);
    const frac = r.pos - base;
    const spinningFast = r.phase === "spinning" && r.speed > 8;
    const rows = [];
    for (let i = -2; i <= 3; i++) {
      const y = (i - frac) * ROW_H;
      const dist = Math.abs(i - frac);
      const name = displayGameName(r.list[mod(base + i, r.list.length)]);
      rows.push(
        <div
          key={i}
          className="absolute inset-x-0 flex items-center justify-center px-2 [container-type:inline-size]"
          style={{
            height: ROW_H,
            top: `calc(50% - ${ROW_H / 2}px)`,
            transform: `translateY(${y}px)`,
            opacity: Math.max(0.12, 1 - dist * 0.38),
            filter: spinningFast ? "blur(1.6px)" : undefined,
          }}
        >
          <span
            className={`max-w-full break-all text-center font-black leading-tight tracking-tight ${
              dist < 0.5 ? "text-slate-900" : "text-slate-500"
            }`}
            style={{ fontSize: `clamp(0.56rem, ${155 / Math.max(4, Array.from(name).length)}cqw, ${dist < 0.5 ? 2 : 1.4}rem)` }}
          >
            {name}
          </span>
        </div>
      );
    }
    const stopped = r.phase === "stopped";
    return (
      <div key={key} className="relative min-w-0 flex-1">
        {r.slipAt && nowTs - r.slipAt < 1400 && (
          <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 animate-bounce rounded-full bg-amber-400 px-3 py-0.5 text-xs font-black text-slate-950 shadow">
            {st.slip}
          </div>
        )}
        <div
          className={`relative overflow-hidden rounded-2xl border-4 bg-white shadow-inner transition-colors ${
            stopped
              ? opts?.revive
                ? "border-fuchsia-400 bg-fuchsia-50"
                : "border-emerald-400 bg-[#edfbe0]"
              : opts?.highlight
              ? "border-rose-500 ring-2 ring-amber-300 shadow-amber-400/50"
              : "border-slate-300"
          }`}
          style={{ height: ROW_H * 3 }}
        >
          {rows}
          <div
            className="pointer-events-none absolute inset-x-0 border-y-2 border-indigo-400/70 bg-indigo-400/10"
            style={{ top: `calc(50% - ${ROW_H / 2}px)`, height: ROW_H }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/70 via-transparent to-white/70" />
        </div>
      </div>
    );
  };

  const reels = reelsRef.current;
  const stoppedCount = reels.filter((r) => r.phase !== "spinning").length;

  return (
    <GameFrame id={event.id} current="slot" busy={isRunning} speed={speed} setSpeed={setSpeed}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-indigo-100 bg-gradient-to-r from-white to-indigo-50 px-4 py-4 shadow-md">
        <div>
          <Link
            href={`/e/${event.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {st.back}
          </Link>
          <h1 className="mt-0.5 flex items-center gap-2 text-lg font-extrabold text-slate-900 sm:text-xl">
            <Sparkles className="h-5 w-5 text-rose-500" />
            {st.pageTitle}
            <span className="truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {event.title}
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={muted} onClick={() => { rouletteAudio.setEnabled(muted); setMuted(!muted); }} className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold">{muted ? "🔇 OFF" : "🔊 ON"}</button>
          <div className="inline-flex rounded-2xl bg-slate-100 p-1" role="group" aria-label={st.modeLabel}>
            {([false, true] as const).map((on) => (
              <button
                key={String(on)}
                type="button"
                disabled={isRunning}
                onClick={() => setSkillMode(on)}
                className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-extrabold transition disabled:opacity-50 sm:text-sm ${
                  skillMode === on
                    ? on
                      ? "bg-fuchsia-600 text-white shadow-xs"
                      : "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {on && <Zap className="h-3.5 w-3.5 fill-current" />}
                {on ? st.ability : st.simple}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="px-2 text-xs text-slate-500">
        {isRunning ? st.lockedHint : skillMode ? st.descAbility : st.descSimple}
      </p>

      <label className="flex w-fit items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-indigo-800">
        <input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/>
        {{ko:"자동 정지",ja:"自動ストップ",en:"Auto stop"}[locale]}
      </label>
      {/* Slot machine */}
      <div className="relative overflow-hidden rounded-3xl border border-violet-500 bg-gradient-to-br from-slate-950 via-indigo-950 to-fuchsia-950 p-4 shadow-xl sm:p-6">
        {reachOn && phase === "playing" && (
          <>
            <div className="pointer-events-none absolute inset-0 animate-pulse bg-rose-600/20" />
            <div className="pointer-events-none absolute inset-x-0 top-2 z-20 text-center">
              <span className="inline-block animate-bounce rounded-full bg-rose-600 px-5 py-1 text-xl font-black tracking-widest text-white shadow-lg ring-2 ring-white/60">
                {st.reach}
              </span>
            </div>
          </>
        )}

        {phase === "setup" ? (
          <div className="py-10 text-center text-slate-300">
            <div className="mb-4 flex justify-center gap-2">{["★","◆","★"].map((symbol,i)=><span key={i} className="grid h-20 w-16 place-items-center rounded-2xl border-4 border-amber-300 bg-white text-3xl text-rose-600 shadow-lg">{symbol}</span>)}</div>
            <p className="mt-2 text-sm font-semibold">
              {pool.length} {st.unit} / {reelCount} {st.unit}
            </p>
          </div>
        ) : (
          <div className="pt-4">
            <div className={`flex gap-2 sm:gap-3 ${reachOn ? "slot-shake" : ""}`}>
              {reels.map((r, i) =>
                renderReel(i === replacement.current && reviveRef.current ? reviveRef.current : r, `reel-${i}`, {
                  revive: i === replacement.current,
                  highlight: reachOn && i === reels.length - 1 && r.phase === "spinning",
                })
              )}
            </div>
            {phase === "revive" && <p role="status" className="mt-4 text-center font-black text-amber-300">⚡ CHANCE! {st.reviveTitle}</p>}
          </div>
        )}

        {phase === "playing" && (
          <div className="mt-5 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={pressStop}
              disabled={stoppedCount >= reels.length || (skillMode && reels.length > 1 && stoppedCount === reels.length - 1 && !reachOn)}
              className="rounded-full bg-gradient-to-b from-rose-500 to-rose-700 px-14 py-4 text-2xl font-black tracking-widest text-white shadow-[0_6px_0_#881337] transition active:translate-y-1 active:shadow-[0_2px_0_#881337] disabled:opacity-40"
            >
              {st.stop} ({Math.min(stoppedCount + 1, reels.length)}/{reels.length})
            </button>
            <p className="text-[11px] text-slate-300">{st.spinHint}</p>
          </div>
        )}
      </div>

      {/* Result */}
      {phase === "result" && (
        <div className="slot-pop relative overflow-hidden rounded-3xl border border-amber-300/60 bg-white p-5 text-center shadow-lg">
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">{Array.from({length: 28}, (_, i) => <i key={i} className="slot-confetti absolute left-1/2 top-12 h-2 w-2" style={{background: ["#f59e0b", "#ec4899", "#6366f1", "#10b981"][i % 4], "--dx": `${(i % 14 - 6.5) * 44}px`, "--dy": `${90 + (i * 23) % 170}px`, animationDelay: `${i % 5 * 0.035}s`} as React.CSSProperties} />)}</div>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <Crown className="h-7 w-7" />
          </div>
          <p className="mt-2 text-xs font-extrabold uppercase tracking-widest text-indigo-600">
            {st.resultTitle} ({results.length}
            {st.unit})
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {results.map((w, i) => (
              <span
                key={`${w.name}-${i}`}
                className={`inline-flex max-w-full items-center gap-1.5 rounded-2xl px-3 py-2 font-black ring-1 ${
                  w.revived
                    ? "bg-fuchsia-50 text-fuchsia-800 ring-fuchsia-300"
                    : "bg-[#edfbe0] text-[#1e5c15] ring-[#b5e48c]"
                }`}
              >
                🏆 <span className="min-w-0 break-all" style={{fontSize: `clamp(0.75rem, ${55 / Math.max(10, Array.from(displayGameName(w.name)).length)}vw, 1.5rem)`}}>{displayGameName(w.name)}</span>
                {w.revived && (
                  <span className="rounded-full bg-fuchsia-600 px-2 py-0.5 text-[10px] font-black text-white">
                    {st.reviveBadge}
                  </span>
                )}
              </span>
            ))}
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={resetToSetup}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              {st.again}
            </button>
            <WinnerPopup event={event} game="slot" replay={resetToSetup} winners={results.map(row => row.name)} />
          </div>
        </div>
      )}

      {/* Setup */}
      {phase === "setup" && (
        <div className="space-y-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
          {survivorsFrom !== null && (
            <div className="rounded-xl bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">
              {st.fromSurvivors(survivorsFrom)}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-bold text-slate-800">{st.winnersLabel}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWinnersCount((n) => Math.max(1, n - 1))}
                className="h-8 w-8 rounded-lg bg-slate-100 text-base font-bold text-slate-700 hover:bg-slate-200"
              >
                -
              </button>
              <span className="min-w-[2.5rem] text-center text-lg font-black tabular-nums text-indigo-700">
                {reelCount}
              </span>
              <button
                type="button"
                onClick={() => setWinnersCount((n) => Math.min(MAX_REELS, n + 1))}
                className="h-8 w-8 rounded-lg bg-slate-100 text-base font-bold text-slate-700 hover:bg-slate-200"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-amber-900">
              <input
                type="checkbox"
                checked={excludePrev}
                onChange={(e) => setExcludePrev(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
              {st.excludePrev}
              {history.length > 0 && (
                <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] tabular-nums">
                  {history.length}
                </span>
              )}
            </label>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistory([])}
                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
              >
                {st.resetHistory}
              </button>
            )}
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Users className="h-4 w-4 text-indigo-600" />
                {st.participants}
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700 tabular-nums">
                  {pool.length}
                </span>
              </h2>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelected(new Set(allNames))}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  {st.selectAll}
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(new Set())}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  {st.clearAll}
                </button>
              </div>
            </div>
            <div className="flex max-h-56 flex-wrap gap-1.5 overflow-y-auto">
              {allNames.map((n, i) => {
                const on = selected.has(n);
                const won = excludePrev && history.includes(n);
                return (
                  <button
                    key={`${n}-${i}`}
                    type="button"
                    onClick={() => toggleName(n)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      won
                        ? "bg-[#edfbe0] text-[#1e5c15] ring-1 ring-[#b5e48c] line-through"
                        : on
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>

          {!canStart && <p className="text-xs font-semibold text-amber-700">{st.notEnough}</p>}

          <button
            type="button"
            disabled={!canStart}
            onClick={startGame}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-base font-extrabold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Play className="h-5 w-5 fill-current" />
            {st.start}
          </button>
        </div>
      )}
      <style jsx global>{`
        @keyframes slot-shake { 25% { transform: translateX(-1.5px); } 75% { transform: translateX(1.5px); } }
        @keyframes slot-pop { from { opacity: 0; transform: scale(.94); } }
        @keyframes slot-confetti { 0% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), var(--dy)) rotate(520deg); } }
        @media (prefers-reduced-motion: no-preference) { .slot-shake { animation: slot-shake .2s infinite; } .slot-pop { animation: slot-pop .35s ease-out; } .slot-confetti { animation: slot-confetti 1.2s both; } }
        @media (prefers-reduced-motion: reduce) { .slot-confetti { display: none; } }
      `}</style>
    </GameFrame>
  );
}
