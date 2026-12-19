"use client";

import { Fireworks } from "./WinnerPopup";
import { GameSwitch } from "./GameFrame";
import { GameResultActions } from "./GameResultActions";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Matter from "matter-js";
import {
  ArrowLeft,
  Check,
  Crown,
  Dices,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Settings,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
  X,
} from "lucide-react";
import { useI18n } from "./I18nProvider";
import {
  ROULETTE_DICTIONARIES,
  type MemberFilter,
  type RouletteMapId,
  type WinMode,
} from "@/lib/rouletteI18n";
import { rouletteAudio } from "@/lib/rouletteAudio";
import {
  buildCourse,
  MARBLE_RADIUS,
  WALL_LEFT,
  WALL_RIGHT,
  WORLD_WIDTH,
  type BuiltCourse,
  type ObstaclePlugin,
} from "@/lib/rouletteMaps";
import type { EventDTO } from "@/lib/types";
import { loadSurvivors } from "@/lib/gameSurvivors";
import {
  createSkillState,
  drawSkills,
  updateSkills,
  type SkillState,
} from "@/lib/pinballSkills";

const MARBLE_PALETTE = [
  "#ef4444", // red
  "#3b82f6", // blue
  "#10b981", // emerald
  "#f59e0b", // amber
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#f97316", // orange
  "#84cc16", // lime
  "#6366f1", // indigo
  "#14b8a6", // teal
  "#e11d48", // rose
  "#0ea5e9", // sky
  "#eab308", // yellow
  "#a855f7", // purple
  "#22c55e", // green
  "#d946ef", // fuchsia
  "#fb7185", // soft rose
  "#38bdf8", // light sky
  "#fbbf24", // gold
];

interface RosterEntry {
  key: string;
  name: string;
  status: "unpaid" | "reported" | "confirmed" | "guest";
  selected: boolean;
  count: number;
  color: string;
}

interface ActiveMarble {
  id: string;
  name: string;
  color: string;
  body: Matter.Body;
  trail: Array<{ x: number; y: number }>;
  finishedRank: number | null;
  stuckTicks: number;
}

interface LeaderboardItem {
  id: string;
  name: string;
  color: string;
  rank: number;
  finished: boolean;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vrot: number;
  life: number;
}

type RacePhase = "idle" | "countdown" | "racing" | "finished";
type QualityLevel = "standard" | "high" | "ultra";

function getBodyMeta(body: Matter.Body): Partial<ObstaclePlugin> {
  return (body as Matter.Body & { plugin?: Partial<ObstaclePlugin> }).plugin || {};
}

export function MarbleRoulette({ event, all = false }: { event: EventDTO; all?: boolean }) {
  const { locale } = useI18n();
  const rt = ROULETTE_DICTIONARIES[locale];

  // Roster state seeded from Kaihi event members
  const [roster, setRoster] = useState<RosterEntry[]>(() =>
    event.members.map((m, idx) => ({
      key: `m-${m.id}`,
      name: m.name,
      status: m.status,
      selected: true,
      count: 1,
      color: MARBLE_PALETTE[idx % MARBLE_PALETTE.length],
    }))
  );
  const rosterNameRef = useRef(new Map<string, string>());
  useEffect(() => { rosterNameRef.current = new Map(roster.map(entry => [entry.key, entry.name])); }, [roster]);
  const [memberFilter, setMemberFilter] = useState<MemberFilter>("all");
  const [guestName, setGuestName] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  // Survivors handed over from a previous mini-game (?from=survivors)
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("from") !== "survivors") return;
      const names = loadSurvivors(event.id);
      if (!names || names.length === 0) return;
      const keep = new Set(names);
      setRoster((prev) => prev.map((r) => ({ ...r, selected: keep.has(r.name) })));
    } catch {
      // ignore
    }
  }, [event.id]);
  // Pinball ability mode (false = Simple, true = 能力あり). Persisted in localStorage.
  const [skillMode, setSkillModeState] = useState(false);
  const skillModeRef = useRef(false);
  const skillStateRef = useRef<SkillState>(createSkillState());
  useEffect(() => {
    try {
      if (window.localStorage.getItem("kaihi-roulette-skillmode") === "1") {
        skillModeRef.current = true;
        setSkillModeState(true);
      }
    } catch {
      // ignore
    }
  }, []);
  const setSkillMode = (on: boolean) => {
    skillModeRef.current = on;
    setSkillModeState(on);
    skillStateRef.current = createSkillState();
    try {
      window.localStorage.setItem("kaihi-roulette-skillmode", on ? "1" : "0");
    } catch {
      // ignore
    }
  };
  const [overrides, setGenders] = useState<Record<string, "m" | "f">>({});
  const genders = useMemo(() => {
    const result = { ...overrides };
    for (const member of event.members) {
      if (member.gender === "male" || member.gender === "female") result["m-" + member.id] = member.gender === "male" ? "m" : "f";
    }
    return result;
  }, [event.members, overrides]);
  const [genderFilter, setGenderFilter] = useState<"all" | "m" | "f">("all");
  const genderStorageKey = `kaihi-gender-${event.id}`;
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(genderStorageKey);
      const saved = JSON.parse(raw || "{}");
      setGenders(saved && typeof saved === "object" ? saved : {});
    } catch {
      // ignore
    }
  }, [genderStorageKey]);
  const setGender = (key: string, g: "m" | "f") => {
    setGenders((prev) => {
      const next = { ...prev };
      if (next[key] === g) delete next[key];
      else next[key] = g;
      try {
        window.localStorage.setItem(genderStorageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };
  const [excludeWinners, setExcludeWinners] = useState(!all);
  const [wonKeys, setWonKeys] = useState<string[]>([]);
  const [allWinners, setAllWinners] = useState<LeaderboardItem[]>([]);
  const selectWinners = () => {
    setExcludeWinners(false);
    setMemberFilter("all");
    setGenderFilter("all");
    setRoster(prev => prev.map(r => ({...r, selected: wonKeys.includes(r.key)})));
  };

  // Game configuration
  const [mapId, setMapId] = useState<RouletteMapId>("pinball");
  const [winMode, setWinMode] = useState<WinMode>("first");
  const [customRank, setCustomRank] = useState<number>(1);
  const [quality, setQuality] = useState<QualityLevel>("high");
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Runtime UI state
  const [phase, setPhase] = useState<RacePhase>("idle");
  const [countdownNum, setCountdownNum] = useState<number | null>(null);
  const [slowMoActive, setSlowMoActive] = useState(false);
  const [raceProgressPct, setRaceProgressPct] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [winner, setWinner] = useState<LeaderboardItem | null>(null);
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isCssFullscreen, setIsCssFullscreen] = useState(false);

  // Refs for 60fps canvas + Matter.js world
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const courseRef = useRef<BuiltCourse | null>(null);
  const marblesRef = useRef<ActiveMarble[]>([]);
  const bumperFlashRef = useRef<Map<number, number>>(new Map());
  const confettiRef = useRef<ConfettiParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const phaseRef = useRef<RacePhase>("idle");
  const winModeRef = useRef<WinMode>(winMode);
  const targetRankRef = useRef<number>(1);
  const gateOpenRef = useRef<boolean>(false);
  const finishedCountRef = useRef<number>(0);
  const winnerTriggeredRef = useRef<boolean>(false);
  const slowMoRef = useRef<boolean>(false);
  const cameraRef = useRef({ x: WORLD_WIDTH / 2, y: 340, zoom: 1 });
  const lastHudSyncRef = useRef<number>(0);

  const effectiveFullscreen = isFullscreen || isCssFullscreen;

  useEffect(() => {
    rouletteAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    winModeRef.current = winMode;
  }, [winMode]);

  // Listen to native fullscreen changes & Escape key for CSS fullscreen fallback
  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) {
        setIsCssFullscreen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCssFullscreen) {
        setIsCssFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isCssFullscreen]);

  // Lock body scroll during CSS fullscreen
  useEffect(() => {
    if (!isCssFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isCssFullscreen]);

  // Filtered roster display
  const visibleRoster = useMemo(() => {
    return roster.filter((r) => {
      if (genderFilter !== "all" && genders[r.key] !== genderFilter) return false;
      if (r.status === "guest") return true;
      if (memberFilter === "all") return true;
      if (memberFilter === "confirmed") return r.status === "confirmed";
      if (memberFilter === "paid")
        return r.status === "confirmed" || r.status === "reported";
      if (memberFilter === "unpaid") return r.status === "unpaid";
      return true;
    });
  }, [roster, memberFilter, genderFilter, genders]);

  // Expand selected entries by count into actual marble specs
  const activeMarbleSpecs = useMemo(() => {
    const specs: Array<{ id: string; name: string; color: string }> = [];
    for (const entry of visibleRoster) {
      if (excludeWinners && wonKeys.includes(entry.key)) continue;
      if (!entry.selected || entry.count <= 0) continue;
      for (let i = 0; i < entry.count; i++) {
        specs.push({
          id: `${entry.key}_${i}`,
          name: entry.count > 1 ? `${entry.name} #${i + 1}` : entry.name,
          color: entry.color,
        });
      }
    }
    return specs;
  }, [visibleRoster, excludeWinners, wonKeys]);

  const totalMarbles = activeMarbleSpecs.length;

  const effectiveTargetRank = useMemo(() => {
    if (totalMarbles <= 0) return 1;
    if (winMode === "first") return 1;
    if (winMode === "last" || winMode === "everyone") return totalMarbles;
    return Math.min(Math.max(1, customRank), totalMarbles);
  }, [winMode, customRank, totalMarbles]);

  useEffect(() => {
    if (phase === "idle") targetRankRef.current = effectiveTargetRank;
  }, [effectiveTargetRank, phase]);

  // Keep customRank clamped when marble count changes
  useEffect(() => {
    if (totalMarbles > 0 && customRank > totalMarbles) {
      setCustomRank(totalMarbles);
    }
  }, [totalMarbles, customRank]);

  // Helper: destroy current physics world
  const cleanupPhysics = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (engineRef.current) {
      Matter.World.clear(engineRef.current.world, false);
      Matter.Engine.clear(engineRef.current);
      engineRef.current = null;
    }
    marblesRef.current = [];
    bumperFlashRef.current.clear();
    confettiRef.current = [];
    finishedCountRef.current = 0;
    winnerTriggeredRef.current = false;
    gateOpenRef.current = false;
    slowMoRef.current = false;
    setSlowMoActive(false);
    setRaceProgressPct(0);
  }, []);

  // Build preview / ready world whenever map or marble specs change while idle
  const setupWorld = useCallback(
    (
      specs: Array<{ id: string; name: string; color: string }>,
      chosenMap: RouletteMapId,
      shuffleOrder: boolean
    ) => {
      cleanupPhysics();

      const engine = Matter.Engine.create({
        gravity: { x: 0, y: 0.94, scale: 0.001 },
        positionIterations: 8,
        velocityIterations: 6,
      });

      const course = buildCourse(chosenMap);
      Matter.Composite.add(engine.world, [
        ...course.staticBodies,
        course.gateBody,
        ...course.spinners.map((s) => s.body),
      ]);

      const ordered = shuffleOrder
        ? [...specs].sort(() => Math.random() - 0.5)
        : [...specs];

      const usableWidth = WALL_RIGHT - WALL_LEFT - MARBLE_RADIUS * 4.5;
      const cols = Math.min(Math.max(4, Math.ceil(Math.sqrt(ordered.length * 1.8))), 12);
      const colStep = cols > 1 ? usableWidth / (cols - 1) : 0;

      const spawned: ActiveMarble[] = ordered.map((spec, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const jitterX = (Math.random() - 0.5) * 18;
        const jitterY = (Math.random() - 0.5) * 10;
        const x =
          cols > 1
            ? WALL_LEFT + MARBLE_RADIUS * 2.25 + col * colStep + jitterX
            : WORLD_WIDTH / 2 + jitterX;
        const y = Math.max(45, 250 - row * (MARBLE_RADIUS * 2.35) + jitterY);

        const body = Matter.Bodies.circle(x, y, MARBLE_RADIUS, {
          restitution: 0.54,
          friction: 0.008,
          frictionAir: 0.0038,
          density: 0.004,
          label: `marble:${spec.id}`,
        });

        Matter.Composite.add(engine.world, body);
        return {
          id: spec.id,
          name: spec.name,
          color: spec.color,
          body,
          trail: [],
          finishedRank: null,
          stuckTicks: 0,
        };
      });

      // Collision listener for bumpers, super-bumpers, launchers & sound effects
      Matter.Events.on(engine, "collisionStart", (evt) => {
        if (phaseRef.current !== "racing") return;
        for (const pair of evt.pairs) {
          const { bodyA, bodyB } = pair;
          const metaA = getBodyMeta(bodyA);
          const metaB = getBodyMeta(bodyB);

          let obstacleBody: Matter.Body | null = null;
          let obstacleMeta: Partial<ObstaclePlugin> | null = null;
          let marbleBody: Matter.Body | null = null;

          if (bodyB.label.startsWith("marble:") && metaA.kind) {
            obstacleBody = bodyA;
            obstacleMeta = metaA;
            marbleBody = bodyB;
          } else if (bodyA.label.startsWith("marble:") && metaB.kind) {
            obstacleBody = bodyB;
            obstacleMeta = metaB;
            marbleBody = bodyA;
          }

          if (!obstacleBody || !obstacleMeta || !marbleBody) continue;

          if (obstacleMeta.kind === "superBumper") {
            bumperFlashRef.current.set(obstacleBody.id, performance.now());
            const dx = marbleBody.position.x - obstacleBody.position.x;
            const dy = marbleBody.position.y - obstacleBody.position.y;
            const len = Math.hypot(dx, dy) || 1;
            // Big dramatic upward-biased bounce (Image 3!) so leaders can rocket sky-high!
            const kick = 25.5;
            const vx = (dx / len) * kick + (Math.random() - 0.5) * 4.5;
            const rawVy = (dy / len) * kick - 7.5;
            const vy = Math.max(-29, Math.min(rawVy, dy < 10 ? -16 : 14));
            Matter.Body.setVelocity(marbleBody, { x: vx, y: vy });
            rouletteAudio.playSuperBounce();
          } else if (obstacleMeta.kind === "launcher") {
            bumperFlashRef.current.set(obstacleBody.id, performance.now());
            const lvx = (obstacleMeta.launchVx ?? 0) + (Math.random() - 0.5) * 2.2;
            const lvy = obstacleMeta.launchVy ?? -32;
            Matter.Body.setVelocity(marbleBody, { x: lvx, y: lvy });
            rouletteAudio.playLauncher();
          } else if (obstacleMeta.kind === "bumper") {
            bumperFlashRef.current.set(obstacleBody.id, performance.now());
            const dx = marbleBody.position.x - obstacleBody.position.x;
            const dy = marbleBody.position.y - obstacleBody.position.y;
            const len = Math.hypot(dx, dy) || 1;
            const kick = 14.5;
            Matter.Body.setVelocity(marbleBody, {
              x: (dx / len) * kick + (Math.random() - 0.5) * 2.5,
              y: (dy / len) * kick - 2.2,
            });
            rouletteAudio.playBumperBounce();
          } else if (
            obstacleMeta.kind === "peg" ||
            obstacleMeta.kind === "spinner" ||
            obstacleMeta.kind === "diamond"
          ) {
            const relSpeed = Math.hypot(
              bodyA.velocity.x - bodyB.velocity.x,
              bodyA.velocity.y - bodyB.velocity.y
            );
            if (relSpeed > 2.0) {
              rouletteAudio.playPegClink(Math.min(1, relSpeed / 12));
            }
          }
        }
      });

      engineRef.current = engine;
      courseRef.current = course;
      marblesRef.current = spawned;
      skillStateRef.current = createSkillState();
      cameraRef.current = { x: WORLD_WIDTH / 2, y: 340, zoom: 1 };

      setLeaderboard(
        spawned.map((m, i) => ({
          id: m.id,
          name: m.name,
          color: m.color,
          rank: i + 1,
          finished: false,
        }))
      );
    },
    [cleanupPhysics]
  );

  // Keep idle preview synchronized with selected participants & course
  useEffect(() => {
    if (phase === "idle") {
      setupWorld(activeMarbleSpecs, mapId, false);
    }
  }, [phase, activeMarbleSpecs, mapId, setupWorld]);

  // Spawn celebratory confetti burst
  const spawnConfetti = useCallback((cx: number, cy: number) => {
    const items: ConfettiParticle[] = [];
    for (let i = 0; i < 160; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 14;
      items.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 8,
        size: 7 + Math.random() * 8,
        color: MARBLE_PALETTE[i % MARBLE_PALETTE.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1,
      });
    }
    confettiRef.current = items;
  }, []);

  // Main 60fps render & physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let running = true;

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const baseDpr = window.devicePixelRatio || 1;
      const dpr =
        quality === "ultra"
          ? Math.max(baseDpr, 2.5)
          : quality === "high"
          ? Math.min(Math.max(baseDpr, 1.5), 2)
          : 1;
      const targetW = Math.max(300, Math.floor(rect.width * dpr));
      const targetH = Math.max(300, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const drawBody = (body: Matter.Body, nowMs: number) => {
      const meta = getBodyMeta(body);
      const kind = meta.kind;
      const color = meta.color || "#475569";

      if (kind === "gate" && gateOpenRef.current) return;

      if (kind === "peg") {
        const r = body.circleRadius || 13;
        ctx.save();
        ctx.beginPath();
        ctx.arc(body.position.x, body.position.y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(
          body.position.x - r * 0.28,
          body.position.y - r * 0.28,
          r * 0.28,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fill();
        ctx.restore();
        return;
      }

      if (kind === "superBumper") {
        const r = body.circleRadius || 42;
        const flashAt = bumperFlashRef.current.get(body.id) || 0;
        const flashProgress = Math.max(0, 1 - (nowMs - flashAt) / 280);
        const drawR = r * (1 + flashProgress * 0.22);

        ctx.save();
        // Expanding golden shockwave ring on hit!
        if (flashProgress > 0.05) {
          ctx.beginPath();
          ctx.arc(
            body.position.x,
            body.position.y,
            r * (1.2 + (1 - flashProgress) * 0.85),
            0,
            Math.PI * 2
          );
          ctx.strokeStyle = `rgba(253, 224, 71, ${flashProgress * 0.8})`;
          ctx.lineWidth = 4;
          ctx.stroke();
        }

        // Hollow glowing golden double-ring look (just like Image 3!)
        ctx.shadowColor = "#facc15";
        ctx.shadowBlur = 18 + flashProgress * 26;
        ctx.beginPath();
        ctx.arc(body.position.x, body.position.y, drawR, 0, Math.PI * 2);
        ctx.fillStyle =
          flashProgress > 0.25
            ? "rgba(254, 240, 138, 0.75)"
            : "rgba(250, 204, 21, 0.16)";
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = flashProgress > 0.2 ? "#ffffff" : color;
        ctx.stroke();

        // Inner concentric golden ring
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(body.position.x, body.position.y, drawR * 0.64, 0, Math.PI * 2);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "rgba(254, 240, 138, 0.75)";
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (kind === "bumper") {
        const r = body.circleRadius || 38;
        const flashAt = bumperFlashRef.current.get(body.id) || 0;
        const flashProgress = Math.max(0, 1 - (nowMs - flashAt) / 220);
        const drawR = r * (1 + flashProgress * 0.16);

        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 16 + flashProgress * 24;
        ctx.beginPath();
        ctx.arc(body.position.x, body.position.y, drawR, 0, Math.PI * 2);
        ctx.fillStyle = flashProgress > 0.2 ? "#ffffff" : color;
        ctx.fill();

        ctx.lineWidth = 5;
        ctx.strokeStyle = flashProgress > 0.2 ? color : "rgba(255,255,255,0.8)";
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(body.position.x, body.position.y, drawR * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.fill();
        ctx.restore();
        return;
      }

      // Compound or polygon bodies (ramps, spinners, diamonds, launchers, walls, gate)
      const parts = body.parts.length > 1 ? body.parts.slice(1) : [body];
      const flashAt = bumperFlashRef.current.get(body.id) || 0;
      const flashProgress =
        kind === "launcher" ? Math.max(0, 1 - (nowMs - flashAt) / 260) : 0;

      ctx.save();
      if (kind === "spinner" || kind === "diamond" || kind === "launcher") {
        ctx.shadowColor = color;
        ctx.shadowBlur = kind === "diamond" ? 20 : 14 + flashProgress * 20;
      }
      for (const part of parts) {
        const verts = part.vertices;
        ctx.beginPath();
        ctx.moveTo(verts[0].x, verts[0].y);
        for (let i = 1; i < verts.length; i++) {
          ctx.lineTo(verts[i].x, verts[i].y);
        }
        ctx.closePath();

        if (kind === "wall") {
          ctx.fillStyle = "#1e293b";
          ctx.fill();
        } else if (kind === "gate") {
          ctx.fillStyle = "#f59e0b";
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "#fef3c7";
          ctx.stroke();
        } else if (kind === "diamond") {
          ctx.fillStyle = color;
          ctx.fill();
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = "rgba(224, 242, 254, 0.9)";
          ctx.stroke();
        } else if (kind === "launcher") {
          ctx.fillStyle = flashProgress > 0.2 ? "#ffffff" : color;
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = "#cffafe";
          ctx.stroke();
        } else {
          ctx.fillStyle = color;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = "rgba(255,255,255,0.38)";
          ctx.stroke();
        }
      }
      if (kind === "spinner" || kind === "diamond") {
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(body.position.x, body.position.y, kind === "diamond" ? 12 : 9, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      } else if (kind === "launcher") {
        // Animated upward chevron indicator on launcher pads
        ctx.shadowBlur = 0;
        const pulse = Math.sin(nowMs / 160) * 4;
        ctx.fillStyle = "#083344";
        ctx.font = "900 18px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("▲▲", body.position.x, body.position.y + pulse * 0.4);
      }
      ctx.restore();
    };

    const drawMarbleBody = (m: ActiveMarble, isTargetLeader: boolean) => {
      const { x, y } = m.body.position;

      // Motion trail
      if (m.trail.length > 1) {
        for (let i = 0; i < m.trail.length - 1; i++) {
          const alpha = ((i + 1) / m.trail.length) * 0.28;
          const radius = MARBLE_RADIUS * (0.38 + (i / m.trail.length) * 0.52);
          ctx.beginPath();
          ctx.arc(m.trail[i].x, m.trail[i].y, radius, 0, Math.PI * 2);
          ctx.fillStyle = m.color;
          ctx.globalAlpha = alpha;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Glossy 3D sphere
      ctx.save();
      if (isTargetLeader) {
        ctx.shadowColor = "#fde047";
        ctx.shadowBlur = 22;
      }
      const grad = ctx.createRadialGradient(
        x - MARBLE_RADIUS * 0.35,
        y - MARBLE_RADIUS * 0.35,
        MARBLE_RADIUS * 0.12,
        x,
        y,
        MARBLE_RADIUS
      );
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.28, m.color);
      grad.addColorStop(1, "#0f172a");

      ctx.beginPath();
      ctx.arc(x, y, MARBLE_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = isTargetLeader ? 4 : 2.5;
      ctx.strokeStyle = isTargetLeader ? "#fde047" : "rgba(255,255,255,0.9)";
      ctx.stroke();

      // Big crisp center initials
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";
      ctx.font =
        '800 16px "Inter", "Hiragino Sans", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(m.name.slice(0, 2), x, y + 1);
      ctx.restore();
    };

    // Draw all name tags on a separate pass ABOVE all marbles so names are never hidden behind another marble!
    const drawMarbleLabel = (m: ActiveMarble, isTargetLeader: boolean) => {
      const { x, y } = m.body.position;
      ctx.save();
      const label = m.name.length > 16 ? m.name.slice(0, 15) + "…" : m.name;
      ctx.font =
        '800 22px "Inter", "Hiragino Sans", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      const textW = ctx.measureText(label).width;
      const pillW = Math.max(66, textW + 24);
      const pillH = 34;
      const pointerH = 7;
      const pillX = x - pillW / 2;
      const pillY = y - MARBLE_RADIUS - pillH - pointerH - 4;

      // Subtle shadow for instant contrast over bright obstacles
      ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;

      // Speech-bubble pill
      ctx.fillStyle = isTargetLeader
        ? "rgba(250, 204, 21, 0.98)"
        : "rgba(2, 6, 23, 0.92)";
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 12);
      ctx.fill();

      // Small downward pointer triangle
      ctx.beginPath();
      ctx.moveTo(x - 6, pillY + pillH - 1);
      ctx.lineTo(x + 6, pillY + pillH - 1);
      ctx.lineTo(x, pillY + pillH + pointerH);
      ctx.closePath();
      ctx.fill();

      // Glowing border matching marble color
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.lineWidth = isTargetLeader ? 3 : 2.5;
      ctx.strokeStyle = isTargetLeader ? "#fef08a" : m.color;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 12);
      ctx.stroke();

      // Crisp high-contrast text
      ctx.fillStyle = isTargetLeader ? "#0f172a" : "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, pillY + pillH / 2 + 1);
      ctx.restore();
    };

    const tick = (nowMs: number) => {
      if (!running) return;
      rafRef.current = window.requestAnimationFrame(tick);

      const engine = engineRef.current;
      const course = courseRef.current;
      const marbles = marblesRef.current;
      if (!engine || !course) return;

      const curPhase = phaseRef.current;
      let timeScale = 1;

      // Determine slow-mo & decisive marble during racing
      let focusMarble: ActiveMarble | null = null;
      const unfinished = marbles.filter((m) => m.finishedRank === null);

      if (curPhase === "racing" || curPhase === "finished") {
        const byLead = [...unfinished].sort(
          (a, b) => b.body.position.y - a.body.position.y
        );

        const targetRank = targetRankRef.current;
        const isLastMode = winModeRef.current === "last" || winModeRef.current === "everyone";

        if (byLead.length > 0) {
          focusMarble = isLastMode ? byLead[byLead.length - 1] : byLead[0];
        }

        // Dramatic slow-mo when the decisive marble plunges into the final finish chute
        const decisiveApproaching =
          curPhase === "racing" &&
          !winnerTriggeredRef.current &&
          finishedCountRef.current === targetRank - 1 &&
          byLead.length > 0 &&
          byLead[0].body.position.y >= course.finishY - 290 &&
          byLead[0].body.position.y < course.finishY + 25;

        if (decisiveApproaching) {
          timeScale = 0.28;
          focusMarble = byLead[0];
          if (!slowMoRef.current) {
            slowMoRef.current = true;
            setSlowMoActive(true);
          }
        } else if (curPhase === "finished") {
          timeScale = 0.35;
        } else if (slowMoRef.current) {
          slowMoRef.current = false;
          setSlowMoActive(false);
        }

        // Rotate spinners
        for (const s of course.spinners) {
          Matter.Body.rotate(s.body, s.speed * timeScale);
        }

        // Step physics
        if (
          skillModeRef.current &&
          curPhase === "racing" &&
          !winnerTriggeredRef.current
        ) {
          updateSkills(
            skillStateRef.current,
            marbles,
            (1000 / 60) * timeScale,
            course.finishY,
            MARBLE_RADIUS
          );
        }
        Matter.Engine.update(engine, (1000 / 60) * timeScale);

        // Update trails, anti-stuck nudges, and finish line checks
        for (const m of marbles) {
          const pos = m.body.position;
          const speed = Math.hypot(m.body.velocity.x, m.body.velocity.y);

          if (speed > 2.5) {
            m.trail.push({ x: pos.x, y: pos.y });
            if (m.trail.length > 7) m.trail.shift();
          } else if (m.trail.length > 0) {
            m.trail.shift();
          }

          if (m.finishedRank === null && curPhase === "racing") {
            // Anti-stuck rescue
            if (speed < 0.6) {
              m.stuckTicks += 1;
              if (m.stuckTicks > 72) {
                Matter.Body.setVelocity(m.body, {
                  x: (Math.random() > 0.5 ? 1 : -1) * (3.2 + Math.random() * 2.5),
                  y: -2.8,
                });
                m.stuckTicks = 0;
              }
            } else {
              m.stuckTicks = 0;
            }

            // Finish line crossed!
            if (pos.y >= course.finishY) {
              finishedCountRef.current += 1;
              m.finishedRank = finishedCountRef.current;

              if (
                !winnerTriggeredRef.current &&
                m.finishedRank === targetRankRef.current
              ) {
                winnerTriggeredRef.current = true;
                phaseRef.current = "finished";
                setPhase("finished");
                setSlowMoActive(false);
                setRaceProgressPct(100);
                rouletteAudio.playWinnerFanfare();
                spawnConfetti(pos.x, pos.y);

                const winItem: LeaderboardItem = {
                  id: m.id,
                  name: m.name,
                  color: m.color,
                  rank: m.finishedRank,
                  finished: true,
                };
                setWinner(winItem);
                const results = winModeRef.current === "everyone"
                  ? [...marbles].sort((a,b) => a.finishedRank! - b.finishedRank!)
                  : [winItem];
                const keys = new Set<string>();
                const unique: LeaderboardItem[] = [];
                for (const result of results) {
                  const key = result.id.replace(/_\d+$/, "");
                  if (keys.has(key)) continue;
                  keys.add(key);
                  unique.push({id:result.id, color:result.color, name: rosterNameRef.current.get(key) ?? result.name, rank:unique.length+1, finished:true});
                }
                setAllWinners(unique);
                setWonKeys(prev => Array.from(new Set([...prev,...keys])));
                window.setTimeout(() => {
                  setShowWinnerModal(true);
                }, 900);
              } else {
                rouletteAudio.playFinishTick();
              }
            }
          }
        }
      } else if (curPhase === "countdown") {
        for (const s of course.spinners) {
          Matter.Body.rotate(s.body, s.speed * 0.6);
        }
        Matter.Engine.update(engine, 1000 / 60);
      } else {
        for (const s of course.spinners) {
          Matter.Body.rotate(s.body, s.speed * 0.45);
        }
      }

      // Sync live leaderboard & progress % ~8 times/sec
      if (nowMs - lastHudSyncRef.current > 120 && marbles.length > 0) {
        lastHudSyncRef.current = nowMs;
        const sorted = [...marbles].sort((a, b) => {
          if (a.finishedRank !== null && b.finishedRank !== null) {
            return a.finishedRank - b.finishedRank;
          }
          if (a.finishedRank !== null) return -1;
          if (b.finishedRank !== null) return 1;
          return b.body.position.y - a.body.position.y;
        });
        setLeaderboard(
          sorted.map((m, idx) => ({
            id: m.id,
            name: m.name,
            color: m.color,
            rank: m.finishedRank ?? idx + 1,
            finished: m.finishedRank !== null,
          }))
        );
        if (curPhase === "racing" && focusMarble) {
          const pct = Math.max(
            0,
            Math.min(
              99,
              Math.round(((focusMarble.body.position.y - 250) / (course.finishY - 250)) * 100)
            )
          );
          setRaceProgressPct(pct);
        }
      }

      // Camera target
      const cam = cameraRef.current;
      let targetCamX = WORLD_WIDTH / 2;
      let targetCamY = 360;
      let targetZoom = 1;

      if (curPhase === "racing" && focusMarble) {
        targetCamY = Math.max(
          300,
          Math.min(course.finishY - 40, focusMarble.body.position.y + 80)
        );
        if (slowMoRef.current) {
          targetCamX = focusMarble.body.position.x;
          targetZoom = 1.42;
        }
      } else if (curPhase === "finished") {
        const winMarble = marbles.find((m) => m.finishedRank === targetRankRef.current);
        if (winMarble) {
          targetCamX = winMarble.body.position.x;
          targetCamY = winMarble.body.position.y;
          targetZoom = 1.38;
        }
      }

      cam.x += (targetCamX - cam.x) * 0.085;
      cam.y += (targetCamY - cam.y) * 0.085;
      cam.zoom += (targetZoom - cam.zoom) * 0.065;

      // Render frame
      const cw = canvas.width;
      const ch = canvas.height;

      const bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
      bgGrad.addColorStop(0, "#0b1120");
      bgGrad.addColorStop(1, "#111c36");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cw, ch);

      // Landscape-optimized framing: fills wide horizontal screens cleanly so marbles & labels stay BIG
      const isLandscapeCanvas = cw > ch;
      const baseScale = isLandscapeCanvas
        ? Math.min(cw / (WORLD_WIDTH * 1.02), ch / 760)
        : cw / (WORLD_WIDTH * 1.03);
      const scale = baseScale * cam.zoom;

      ctx.save();
      ctx.translate(cw / 2, ch * 0.48);
      ctx.scale(scale, scale);
      ctx.translate(-cam.x, -cam.y);

      // Subtle arena grid + depth milestone markers every 1000px
      ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
      ctx.lineWidth = 1.5;
      for (let gx = WALL_LEFT + 100; gx < WALL_RIGHT; gx += 100) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, course.worldHeight);
        ctx.stroke();
      }
      for (let gy = 250; gy < course.worldHeight; gy += 250) {
        ctx.beginPath();
        ctx.moveTo(WALL_LEFT, gy);
        ctx.lineTo(WALL_RIGHT, gy);
        ctx.stroke();
      }

      // Milestone depth lines (25%, 50%, 75%) so the long course feels exciting!
      for (const frac of [0.25, 0.5, 0.75]) {
        const my = Math.round(310 + (course.finishY - 310) * frac);
        ctx.save();
        ctx.setLineDash([14, 10]);
        ctx.strokeStyle = "rgba(99, 102, 241, 0.35)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(WALL_LEFT, my);
        ctx.lineTo(WALL_RIGHT, my);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(165, 180, 252, 0.55)";
        ctx.font = "800 22px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`${Math.round(frac * 100)}%`, WALL_LEFT + 18, my - 10);
        ctx.restore();
      }

      // Checkered Finish Line Banner
      const sq = 28;
      const colsCheck = Math.ceil((WALL_RIGHT - WALL_LEFT) / sq);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < colsCheck; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#f8fafc" : "#0f172a";
          ctx.fillRect(WALL_LEFT + c * sq, course.finishY + r * sq, sq, sq);
        }
      }
      ctx.fillStyle = "rgba(74, 222, 128, 0.24)";
      ctx.fillRect(WALL_LEFT, course.finishY - 16, WALL_RIGHT - WALL_LEFT, 16);

      // Draw all static obstacles & spinners
      for (const b of course.staticBodies) {
        drawBody(b, nowMs);
      }
      drawBody(course.gateBody, nowMs);
      for (const s of course.spinners) {
        drawBody(s.body, nowMs);
      }

      const showSkillFx = skillModeRef.current && curPhase === "racing";
      if (showSkillFx) {
        drawSkills(skillStateRef.current, ctx, marbles, "under", MARBLE_RADIUS);
      }

      // Pass 1: Draw all marble bodies
      for (const m of marbles) {
        const isFocus = focusMarble?.id === m.id && curPhase === "racing";
        drawMarbleBody(m, isFocus);
      }

      // Pass 2: Draw all big name labels on top (focus marble last so it's always topmost)
      for (const m of marbles) {
        if (focusMarble?.id === m.id && curPhase === "racing") continue;
        drawMarbleLabel(m, false);
      }
      if (focusMarble && curPhase === "racing") {
        drawMarbleLabel(focusMarble, true);
      }

      if (showSkillFx) {
        drawSkills(skillStateRef.current, ctx, marbles, "over", MARBLE_RADIUS);
      }

      // Draw & step confetti particles
      const confetti = confettiRef.current;
      for (let i = confetti.length - 1; i >= 0; i--) {
        const p = confetti[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24;
        p.rot += p.vrot;
        p.life -= 0.009;
        if (p.life <= 0) {
          confetti.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }

      ctx.restore();

      // Left-edge vertical Minimap Progress Track (screen space)
      if (marbles.length > 0) {
        const pxScale = cw / (canvas.clientWidth || 1);
        const trackX = 16 * pxScale;
        const trackTop = ch * 0.14;
        const trackH = ch * 0.72;
        const trackW = 7 * pxScale;

        ctx.save();
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.beginPath();
        ctx.roundRect(trackX, trackTop, trackW, trackH, 999);
        ctx.fill();

        for (const m of marbles) {
          const ratio = Math.max(0, Math.min(1, m.body.position.y / course.finishY));
          const py = trackTop + ratio * trackH;
          ctx.beginPath();
          ctx.arc(trackX + trackW / 2, py, trackW * 0.9, 0, Math.PI * 2);
          ctx.fillStyle = m.color;
          ctx.fill();
          ctx.lineWidth = 1.5 * pxScale;
          ctx.strokeStyle = "#ffffff";
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      running = false;
      ro.disconnect();
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [quality, spawnConfetti]);

  // Cleanup physics on unmount
  useEffect(() => {
    return () => {
      cleanupPhysics();
    };
  }, [cleanupPhysics]);

  const startRace = () => {
    if (activeMarbleSpecs.length < 2) return;
    setShowWinnerModal(false);
    setWinner(null);
    setRaceProgressPct(0);
    setAllWinners([]);
    targetRankRef.current = effectiveTargetRank;
    winModeRef.current = winMode;
    setupWorld(activeMarbleSpecs, mapId, true);

    phaseRef.current = "countdown";
    setPhase("countdown");
    setCountdownNum(3);
    rouletteAudio.playCountdown(3);

    countdownTimerRef.current = window.setTimeout(() => {
      setCountdownNum(2);
      rouletteAudio.playCountdown(2);
      countdownTimerRef.current = window.setTimeout(() => {
        setCountdownNum(1);
        rouletteAudio.playCountdown(1);
        countdownTimerRef.current = window.setTimeout(() => {
          setCountdownNum(0);
          rouletteAudio.playCountdown(0);

          if (engineRef.current && courseRef.current) {
            Matter.Composite.remove(
              engineRef.current.world,
              courseRef.current.gateBody
            );
            gateOpenRef.current = true;
          }
          phaseRef.current = "racing";
          setPhase("racing");

          countdownTimerRef.current = window.setTimeout(() => {
            setCountdownNum(null);
          }, 550);
        }, 650);
      }, 650);
    }, 650);
  };

  const resetRace = () => {
    setShowWinnerModal(false);
    setWinner(null);
    setCountdownNum(null);
    setRaceProgressPct(0);
    phaseRef.current = "idle";
    setPhase("idle");
    setupWorld(activeMarbleSpecs, mapId, false);
  };

  const shakeMarbles = () => {
    if (phaseRef.current !== "racing") return;
    for (const m of marblesRef.current) {
      if (m.finishedRank !== null) continue;
      Matter.Body.setVelocity(m.body, {
        x: m.body.velocity.x + (Math.random() - 0.5) * 11,
        y: m.body.velocity.y - (4.0 + Math.random() * 5.0),
      });
    }
    rouletteAudio.playBumperBounce();
  };

  const toggleFullscreen = async () => {
    const el = arenaRef.current;
    if (!el) return;

    if (effectiveFullscreen) {
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // ignore
        }
      }
      setIsCssFullscreen(false);
      return;
    }

    // Try native Fullscreen API first (Desktop Chrome/Edge/Firefox + Android Chrome)
    if (typeof el.requestFullscreen === "function") {
      try {
        await el.requestFullscreen();
        // Best-effort landscape orientation lock on mobile browsers that support it
        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (o: string) => Promise<void>;
        };
        if (orientation?.lock) {
          orientation.lock("landscape").catch(() => {});
        }
        return;
      } catch {
        // Fallback to CSS viewport fullscreen below
      }
    }

    // Fallback for iOS Safari / browsers where div.requestFullscreen is unavailable
    setIsCssFullscreen(true);
  };

  // Roster actions
  const toggleEntry = (key: string) => {
    setRoster((prev) =>
      prev.map((r) => (r.key === key ? { ...r, selected: !r.selected } : r))
    );
  };

  const adjustEntryCount = (key: string, delta: number) => {
    setRoster((prev) =>
      prev.map((r) =>
        r.key === key
          ? {
              ...r,
              selected: true,
              count: Math.max(1, Math.min(5, r.count + delta)),
            }
          : r
      )
    );
  };

  const removeGuest = (key: string) => {
    setRoster((prev) => prev.filter((r) => r.key !== key));
  };

  const selectAllVisible = (selected: boolean) => {
    const visibleKeys = new Set(visibleRoster.map((v) => v.key));
    setRoster((prev) =>
      prev.map((r) => (visibleKeys.has(r.key) ? { ...r, selected } : r))
    );
  };

  const shuffleRoster = () => {
    setRoster((prev) => [...prev].sort(() => Math.random() - 0.5));
  };

  const addGuest = (e: React.FormEvent) => {
    e.preventDefault();
    const name = guestName.trim().slice(0, 40);
    if (!name) return;
    setRoster((prev) => [
      ...prev,
      {
        key: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        status: "guest",
        selected: true,
        count: 1,
        color: MARBLE_PALETTE[prev.length % MARBLE_PALETTE.length],
      },
    ]);
    setGuestName("");
  };

  const isRunning = phase === "countdown" || phase === "racing";

  const winnerSubtitle =
    winMode === "everyone" ? rt.winEveryone : winMode === "first"
      ? rt.winnerSubtitleFirst
      : winMode === "last"
      ? rt.winnerSubtitleLast
      : rt.winnerSubtitleCustom(effectiveTargetRank);

  const skillToggle = (compact: boolean) => (
    <div className={compact ? "" : "space-y-2"}>
      <div
        className={`inline-flex rounded-2xl p-1 ${
          compact ? "bg-slate-900/85 ring-1 ring-white/20 backdrop-blur-sm" : "bg-slate-100"
        }`}
        role="group"
        aria-label={rt.skillModeLabel}
      >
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
                : compact
                ? "text-slate-300 hover:text-white"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {on && <Zap className="h-3.5 w-3.5 fill-current" />}
            {on ? rt.skillOn : rt.skillOff}
          </button>
        ))}
      </div>
      {!compact && (
        <p className="text-[11px] leading-relaxed text-slate-500">
          {isRunning ? rt.skillLockedHint : skillMode ? rt.skillDescOn : rt.skillDescOff}
        </p>
      )}
    </div>
  );

  const setupPanel = (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Course & Win Rule */}
        <section className="space-y-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-5">
          {/* Course Selection */}
          <div>
            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              {rt.courseLabel}
            </h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {(["pinball", "lucky", "superbounce", "spiral"] as RouletteMapId[]).map((id) => {
                const active = mapId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={isRunning}
                    onClick={() => setMapId(id)}
                    className={`w-full rounded-2xl border p-3 text-left transition disabled:opacity-50 ${
                      active
                        ? "border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/15"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900">
                        {rt.maps[id].name}
                      </span>
                      {active && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {rt.maps[id].desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-slate-100" />

          <div>
            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              {rt.skillModeLabel}
            </h2>
            {skillToggle(false)}
          </div>

          <hr className="border-slate-100" />

          {/* Winning Rule */}
          <div>
            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              {rt.winRuleLabel}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  { id: "first", label: rt.winFirst },
                  { id: "last", label: rt.winLast },
                  { id: "custom", label: rt.winCustom },
                  { id: "everyone", label: rt.winEveryone },
                ] as Array<{ id: WinMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setWinMode(opt.id)}
                  className={`rounded-xl border px-2 py-2 text-xs font-bold transition disabled:opacity-50 ${
                    winMode === opt.id
                      ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {winMode === "custom" && (
              <div className="mt-2.5 flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/50 px-3 py-2">
                <span className="text-xs font-semibold text-indigo-900">
                  {rt.winCustom}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isRunning || customRank <= 1}
                    onClick={() => setCustomRank((r) => Math.max(1, r - 1))}
                    className="h-7 w-7 rounded-lg bg-white text-sm font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-40"
                  >
                    -
                  </button>
                  <span className="min-w-[3rem] text-center text-sm font-extrabold text-indigo-700 tabular-nums">
                    {effectiveTargetRank}
                    {rt.winRankSuffix}
                  </span>
                  <button
                    type="button"
                    disabled={isRunning || customRank >= Math.max(1, totalMarbles)}
                    onClick={() =>
                      setCustomRank((r) => Math.min(Math.max(1, totalMarbles), r + 1))
                    }
                    className="h-7 w-7 rounded-lg bg-white text-sm font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Participant Selector from Kaihi */}
        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-indigo-600" />
              {rt.participantsTitle}
            </h2>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-extrabold text-indigo-700 tabular-nums">
              {totalMarbles} {rt.selectedMarblesUnit}
            </span>
          </div>

          {all ? (
            <div className="mt-4">
              <strong className="text-xs text-indigo-600">FREE FOR ALL</strong>
              <div className="mt-3 flex max-h-80 flex-wrap gap-2 overflow-auto">
                {roster.map(r => <span key={r.key} className="rounded-full bg-slate-100 px-3 py-1 text-xs">{r.name}</span>)}
              </div>
            </div>
          ) : <>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: rt.filterAll },
                { id: "confirmed", label: rt.filterConfirmed },
                { id: "paid", label: rt.filterPaid },
                { id: "unpaid", label: rt.filterUnpaid },
              ] as Array<{ id: MemberFilter; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                disabled={isRunning}
                onClick={() => setMemberFilter(f.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                  memberFilter === f.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Quick Selection Utilities */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isRunning}
              onClick={() => selectAllVisible(true)}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              {rt.selectAll}
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={() => selectAllVisible(false)}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              {rt.clearAll}
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={shuffleRoster}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <Shuffle className="h-3 w-3" />
              {rt.shuffle}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/60 px-3 py-2">
            <span className="mr-1 text-xs font-bold text-sky-900">{rt.genderLabel}</span>
            {(
              [
                { id: "all", label: rt.genderAll },
                { id: "m", label: `♂ ${rt.genderMale}` },
                { id: "f", label: `♀ ${rt.genderFemale}` },
              ] as Array<{ id: "all" | "m" | "f"; label: string }>
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                disabled={isRunning}
                aria-pressed={genderFilter === g.id}
                onClick={() => setGenderFilter(g.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-extrabold transition disabled:opacity-50 ${
                  genderFilter === g.id
                    ? g.id === "m"
                      ? "bg-sky-500 text-white"
                      : g.id === "f"
                      ? "bg-pink-500 text-white"
                      : "bg-slate-900 text-white"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                }`}
              >
                {g.label}
              </button>
            ))}
            <span className="w-full text-[11px] text-sky-800/80">{event.isOrganizer ? rt.genderHint : rt.privateGenderHint}</span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-amber-900">
              <input
                type="checkbox"
                checked={excludeWinners}
                disabled={isRunning}
                onChange={(e) => setExcludeWinners(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
              {rt.noRepeatWinners}
              {wonKeys.length > 0 && (
                <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] tabular-nums">
                  {wonKeys.length}
                </span>
              )}
            </label>
            {wonKeys.length > 0 && (
              <button type="button" disabled={isRunning} onClick={selectWinners}
                className="rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs font-bold text-amber-900">
                {rt.selectWinners}
              </button>
            )}
            {wonKeys.length > 0 && (
              <button
                type="button"
                disabled={isRunning}
                onClick={() => setWonKeys([])}
                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
              >
                {rt.resetWinners}
              </button>
            )}
          </div>

          {/* Participant Chips with ×N weight stepper */}
          <div className="mt-3 max-h-60 space-y-1.5 overflow-y-auto pr-1">
            {visibleRoster.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                {rt.noMembersInFilter}
              </div>
            ) : (
              visibleRoster.map((entry) => (
                <div
                  key={entry.key}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
                    excludeWinners && wonKeys.includes(entry.key)
                      ? "border-[#b5e48c] bg-[#edfbe0] opacity-70"
                      : entry.selected
                      ? "border-indigo-200 bg-indigo-50/40"
                      : "border-slate-200/80 bg-slate-50/50 opacity-60"
                  }`}
                >
                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => toggleEntry(entry.key)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white shadow-xs"
                      style={{
                        backgroundColor: entry.selected ? entry.color : "#cbd5e1",
                      }}
                    >
                      {entry.selected && <Check className="h-3 w-3" />}
                    </span>
                    <span className="truncate text-sm font-bold text-slate-900">
                      {entry.name}
                    </span>
                    {wonKeys.includes(entry.key) && (
                      <span className="shrink-0 rounded-full bg-[#d2f4b5] px-2 py-0.5 text-[10px] font-extrabold text-[#1e5c15]">
                        🏆 {rt.wonBadge}
                      </span>
                    )}
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    {(["m", "f"] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        aria-pressed={genders[entry.key] === g}
                        disabled={isRunning || event.members.some(m => "m-"+m.id === entry.key && !!m.gender)}
                        onClick={() => setGender(entry.key, g)}
                        className={`h-6 w-6 rounded-md text-xs font-black transition disabled:opacity-40 ${
                          genders[entry.key] === g
                            ? g === "m"
                              ? "bg-sky-500 text-white"
                              : "bg-pink-500 text-white"
                            : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                        }`}
                      >
                        {g === "m" ? "♂" : "♀"}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={isRunning || !entry.selected || entry.count <= 1}
                      onClick={() => adjustEntryCount(entry.key, -1)}
                      className="h-6 w-6 rounded-md border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                    >
                      -
                    </button>
                    <span className="w-7 text-center text-xs font-extrabold text-slate-700 tabular-nums">
                      ×{entry.count}
                    </span>
                    <button
                      type="button"
                      disabled={isRunning || entry.count >= 5}
                      onClick={() => adjustEntryCount(entry.key, 1)}
                      className="h-6 w-6 rounded-md border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                    >
                      +
                    </button>
                    {entry.status === "guest" && (
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => removeGuest(entry.key)}
                        className="ml-1 rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Remove guest"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Add Temporary Guest Marble */}
          <form onSubmit={addGuest} className="mt-3 flex gap-2">
            <input
              type="text"
              disabled={isRunning}
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder={rt.addGuestPlaceholder}
              maxLength={40}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isRunning || !guestName.trim()}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              {rt.addGuestButton}
            </button>
          </form>
          </>}

          {totalMarbles < 2 && (
            <p className="mt-2.5 text-xs font-medium text-amber-700">
              {rt.minMarblesHint}
            </p>
          )}
        </section>
      </div>
  );

  return (
    <div className="relative left-1/2 w-[calc(100vw-1rem)] max-w-[1440px] -translate-x-1/2 space-y-4 px-1 sm:w-[calc(100vw-2rem)] sm:px-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-indigo-100 bg-gradient-to-r from-white to-indigo-50 px-4 py-4 shadow-md sm:px-5">
        <div className="min-w-0">
          <Link
            href={`/e/${event.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {rt.backToEvent}
          </Link>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <h1 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              <Dices className="h-5 w-5 text-indigo-600" />
              {rt.pageTitle}
            </h1>
            <span className="truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {event.title}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <GameSwitch current={all ? "roulette?mode=all" : "roulette"} id={event.id} busy={isRunning}/>
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-indigo-600" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            )}
            <span className="hidden sm:inline">
              {soundEnabled ? rt.soundOn : rt.soundOff}
            </span>
          </button>

          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value as QualityLevel)}
            aria-label={rt.resolutionLabel}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="standard">{rt.resStandard}</option>
            <option value="high">{rt.resHigh}</option>
            <option value="ultra">{rt.resUltra}</option>
          </select>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
          >
            {effectiveFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span>
              {effectiveFullscreen ? rt.exitFullscreen : rt.fullscreen}
            </span>
          </button>
        </div>
      </div>

      {/* Arena Stage (Widescreen + Universal Native/CSS Fullscreen) */}
      <div
        ref={arenaRef}
        className={`overflow-hidden bg-slate-950 shadow-xl ${
          isCssFullscreen
            ? "fixed inset-0 z-50 h-[100dvh] w-[100vw] rounded-none border-none"
            : isFullscreen
            ? "relative h-screen w-screen rounded-none border-none"
            : "relative h-[72vh] min-h-[500px] max-h-[820px] rounded-3xl border border-slate-800"
        }`}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        {/* Top-Left Live Status + Progress Overlay */}
        <div className="pointer-events-none absolute left-6 top-3.5 z-10 flex flex-wrap items-center gap-2">
          <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 px-3.5 py-1.5 text-xs font-bold text-white ring-1 ring-white/15 backdrop-blur-sm sm:text-sm">
            <Sparkles className="h-4 w-4 text-amber-400" />
            {rt.maps[mapId].name}
          </span>

          <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-indigo-600/95 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs backdrop-blur-sm sm:text-sm">
            <Trophy className="h-4 w-4 text-amber-300" />
            {winMode === "everyone" ? rt.winEveryone : winMode === "first"
              ? rt.winFirst
              : winMode === "last"
              ? rt.winLast
              : `${effectiveTargetRank}${rt.winRankSuffix}`}
          </span>

          {(phase === "racing" || phase === "finished") && (
            <span className="rounded-full bg-slate-900/85 px-3 py-1.5 text-xs font-extrabold text-emerald-300 tabular-nums ring-1 ring-emerald-400/30 backdrop-blur-sm sm:text-sm">
              {raceProgressPct}%
            </span>
          )}

          {slowMoActive && (
            <span className="animate-pulse rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-md sm:text-sm">
              ⚡ {rt.slowMoBadge}
            </span>
          )}
        </div>

        {/* Top-Right Live Leaderboard Overlay (Bigger, readable on TV/Laptop) */}
        {leaderboard.length > 0 && (
          <div className="absolute right-3.5 top-3.5 z-10 w-48 rounded-2xl bg-slate-900/80 p-3 text-white ring-1 ring-white/15 backdrop-blur-md sm:w-60">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-300">
              <span>{rt.leaderboardTitle}</span>
              <span className="tabular-nums text-indigo-300">
                {leaderboard.length}
              </span>
            </div>
            <div className="max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
              {leaderboard.slice(0, 12).map((item) => {
                const isTarget = winMode === "everyone" ? item.finished : item.rank === effectiveTargetRank;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-xs sm:text-sm ${
                      isTarget
                        ? "bg-amber-400/25 ring-1 ring-amber-400/70"
                        : "bg-white/5"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`w-5 shrink-0 text-center text-xs font-extrabold tabular-nums ${
                          isTarget ? "text-amber-300" : "text-slate-400"
                        }`}
                      >
                        {item.rank}
                      </span>
                      <span
                        className="h-3 w-3 shrink-0 rounded-full ring-1 ring-white/70"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-bold text-white">
                        {item.name}
                      </span>
                    </div>
                    {item.finished ? (
                      <span className="shrink-0 rounded bg-emerald-500/90 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                        {rt.finishedTag}
                      </span>
                    ) : isTarget ? (
                      <span className="shrink-0 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                        {rt.targetRankTag}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Center Countdown Overlay */}
        {countdownNum !== null && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-slate-950/35 backdrop-blur-[1px]">
            <div className="animate-bounce text-8xl font-black tracking-tight text-white drop-shadow-[0_6px_24px_rgba(99,102,241,0.85)] sm:text-9xl">
              {countdownNum === 0 ? "GO!" : countdownNum}
            </div>
          </div>
        )}

        {/* Bottom Floating Action Bar inside Arena */}
        <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2">
          {!isRunning && (
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-900/85 px-4 py-3 text-xs font-bold text-white ring-1 ring-white/20 backdrop-blur-sm hover:bg-slate-800 sm:text-sm"
            >
              <Settings className="h-4 w-4" />
              <span>{rt.settingsButton}</span>
            </button>
          )}
          {phase === "idle" && skillToggle(true)}

          {phase === "idle" && (
            <button
              type="button"
              disabled={totalMarbles < 2}
              onClick={startRace}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-7 py-3.5 text-base font-extrabold text-white shadow-lg shadow-indigo-600/40 transition hover:bg-indigo-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Play className="h-5 w-5 fill-current" />
              {rt.startRace}
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs tabular-nums">
                {totalMarbles}
              </span>
            </button>
          )}

          {phase === "racing" && (
            <>
              <button
                type="button"
                onClick={shakeMarbles}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-400 active:scale-95"
              >
                <Zap className="h-4 w-4 fill-current" />
                {rt.shakeButton}
              </button>
              <button
                type="button"
                onClick={resetRace}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-800/90 px-4 py-3 text-sm font-bold text-white ring-1 ring-white/20 backdrop-blur-sm transition hover:bg-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
                {rt.stopReset}
              </button>
            </>
          )}

          {phase === "finished" && !showWinnerModal && (
            <button
              type="button"
              onClick={startRace}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white shadow-lg transition hover:bg-indigo-500"
            >
              <Play className="h-4 w-4 fill-current" />
              {rt.restartRace}
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-900/85 px-4 py-3 text-xs font-bold text-white ring-1 ring-white/20 backdrop-blur-sm hover:bg-slate-800 sm:text-sm"
            title={effectiveFullscreen ? rt.exitFullscreen : rt.fullscreen}
          >
            {effectiveFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" />
                <span>{rt.exitFullscreen}</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" />
                <span className="hidden sm:inline">{rt.fullscreen}</span>
              </>
            )}
          </button>
        </div>

        {/* In-game settings drawer (works in Fullscreen too) */}
        {showSettings && (
          <div className="absolute inset-0 z-40 overflow-y-auto bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5">
            <div className="mx-auto max-w-5xl space-y-3 rounded-3xl bg-slate-50 p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <Settings className="h-4 w-4 text-indigo-600" />
                  {rt.settingsTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-500"
                >
                  <X className="h-3.5 w-3.5" />
                  {rt.closeSettings}
                </button>
              </div>
              {setupPanel}
            </div>
          </div>
        )}

        {/* Winner Celebration Modal inside Arena (works in Fullscreen too!) */}
        {showWinnerModal && winner && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
            <Fireworks/>
            <div className="max-h-[92%] w-full max-w-lg overflow-y-auto rounded-3xl border border-amber-300/40 bg-white p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 shadow-inner">
                <Crown className="h-8 w-8" />
              </div>
              <p className="mt-3 text-xs font-extrabold uppercase tracking-widest text-indigo-600">
                {rt.winnerTitle}
              </p>
              {winMode === "everyone" ? (
                <p className="mt-2 text-xl font-black text-indigo-700">{rt.winEveryone} · {allWinners.length}</p>
              ) : <>
              <div className="mt-2 inline-flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-2.5">
                <span
                  className="h-5 w-5 rounded-full shadow-xs ring-2 ring-white"
                  style={{ backgroundColor: winner.color }}
                />
                <span className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                  {winner.name}
                </span>
              </div>
              <p className="mt-2 text-xs font-medium text-slate-500">
                {winnerSubtitle}
              </p>
              </>}

              {/* Final Standings */}
              <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 text-left">
                <div className="mb-2 text-[11px] font-bold text-slate-500">
                  {rt.finalStandings}
                </div>
                <div className="max-h-40 space-y-1 overflow-y-auto">
                  {(winMode === "everyone" ? allWinners : leaderboard).map((row) => (
                    <div
                      key={row.id}
                      className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-sm ${
                        winMode === "everyone" || row.id === winner.id
                          ? "bg-[#edfbe0] font-bold text-[#1e5c15] ring-1 ring-[#b5e48c]"
                          : "bg-white text-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 text-center font-extrabold tabular-nums">
                          {row.rank}
                        </span>
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: row.color }}
                        />
                        <span>{row.name}</span>
                      </div>
                      {(winMode === "everyone" || row.id === winner.id) && (
                        <span className="rounded-full bg-[#d2f4b5] px-2 py-0.5 text-[10px] font-extrabold text-[#1e5c15]">
                          🏆 {rt.targetRankTag}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <GameResultActions event={event} game={all ? "all" : "roulette"} winners={allWinners.map(row => row.name)} />
              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetRace();
                    setShowSettings(true);
                  }}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  {rt.changeSettings}
                </button>
                <button
                  type="button"
                  onClick={() => { if (activeMarbleSpecs.length < 2) { selectWinners(); resetRace(); setShowSettings(true); } else startRace(); }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-700"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {activeMarbleSpecs.length < 2 ? rt.selectWinners : rt.playAgain}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {setupPanel}
    </div>
  );
}
