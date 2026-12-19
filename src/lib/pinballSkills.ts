import Matter from "matter-js";

/**
 * Pinball "能力あり" (ability mode) skill system.
 * Pure add-on module: the roulette component only calls updateSkills()/drawSkills()
 * when skill mode is ON, so Simple mode physics stays 100% untouched.
 * Every force/velocity change is clamped so marbles never tunnel through walls.
 */

export type SkillKind = "webPull" | "shockwave" | "nitro" | "sticky";

export interface SkillMarble {
  id: string;
  name: string;
  color: string;
  body: Matter.Body;
  finishedRank: number | null;
}

interface Effect {
  kind: SkillKind;
  start: number;
  duration: number;
  casterId: string;
  targetId?: string;
  hitIds?: string[];
  trail?: Array<{ x: number; y: number }>;
  affected?: Set<string>;
  seed: number;
  origin?: { x: number; y: number };
}

interface Toast {
  text: string;
  marbleId: string;
  color: string;
  born: number;
  life: number;
}

export interface SkillState {
  t: number;
  nextFireAt: number;
  effects: Effect[];
  toasts: Toast[];
}

// ---- Tunables (all clamped for physics safety) ----
const MAX_SPEED = 20; // px per physics step, hard cap after any skill force
const MAX_DV_PER_TICK = 8; // cap for any single velocity delta
const MAX_CONCURRENT = 2;
const BASE_FRICTION_AIR = 0.0038;
const STICKY_FRICTION_AIR = 0.045;
const SHOCK_RADIUS_DIAMETERS = 3.5;
const FINAL_ZONE = 0.8; // leader progress after which cooldowns shrink
const FINAL_COOLDOWN_SCALE = 0.7; // -30%

const ALL_KINDS: SkillKind[] = ["webPull", "shockwave", "nitro", "sticky"];

const TOAST_LABEL: Record<SkillKind, string> = {
  webPull: "\uD83D\uDD78 Web Pull!",
  shockwave: "\u26A1 Shockwave!",
  nitro: "\uD83D\uDD25 Nitro Dash!",
  sticky: "\uD83E\uDDF2 Sticky Zone!",
};

const TOAST_COLOR: Record<SkillKind, string> = {
  webPull: "#e2e8f0",
  shockwave: "#fde047",
  nitro: "#fb923c",
  sticky: "#f472b6",
};

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function randomDelay() {
  return rand(3000, 5000);
}

export function createSkillState(): SkillState {
  return { t: 0, nextFireAt: randomDelay(), effects: [], toasts: [] };
}

function clampSpeed(body: Matter.Body, max = MAX_SPEED) {
  const sp = Math.hypot(body.velocity.x, body.velocity.y);
  if (sp > max) {
    const k = max / sp;
    Matter.Body.setVelocity(body, { x: body.velocity.x * k, y: body.velocity.y * k });
  }
}

/** Adds a (clamped) velocity delta to a body, then clamps total speed. */
function nudge(body: Matter.Body, dx: number, dy: number) {
  const mag = Math.hypot(dx, dy);
  if (mag > MAX_DV_PER_TICK) {
    const k = MAX_DV_PER_TICK / mag;
    dx *= k;
    dy *= k;
  }
  Matter.Body.setVelocity(body, { x: body.velocity.x + dx, y: body.velocity.y + dy });
  clampSpeed(body);
}

function rankedAlive(marbles: SkillMarble[]): SkillMarble[] {
  return marbles
    .filter((m) => m.finishedRank === null)
    .sort((a, b) => b.body.position.y - a.body.position.y);
}

function pushToast(state: SkillState, kind: SkillKind, caster: SkillMarble) {
  state.toasts.push({
    text: `${caster.name} ${TOAST_LABEL[kind]}`,
    marbleId: caster.id,
    color: TOAST_COLOR[kind],
    born: state.t,
    life: 1500,
  });
  if (state.toasts.length > 3) state.toasts.shift();
}

function weightedPick(list: SkillMarble[], weight: (idx: number) => number): SkillMarble {
  const ws = list.map((_, i) => weight(i));
  const total = ws.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < list.length; i++) {
    r -= ws[i];
    if (r <= 0) return list[i];
  }
  return list[list.length - 1];
}

function restoreFriction(effect: Effect, byId: Map<string, SkillMarble>) {
  if (!effect.affected) return;
  for (const id of effect.affected) {
    const m = byId.get(id);
    if (m) m.body.frictionAir = BASE_FRICTION_AIR;
  }
  effect.affected.clear();
}

function cast(state: SkillState, marbles: SkillMarble[], radius: number) {
  const ranked = rankedAlive(marbles);
  if (ranked.length < 2) return;

  const active = new Set(state.effects.map((e) => e.kind));
  const options = ALL_KINDS.filter((k) => !active.has(k));
  if (options.length === 0) return;
  const kind = options[Math.floor(Math.random() * options.length)];
  const seed = Math.random() * 1000;

  if (kind === "webPull") {
    const caster = ranked[Math.floor(Math.random() * ranked.length)];
    const target = ranked[0].id === caster.id ? ranked[1] : ranked[0];
    state.effects.push({
      kind,
      start: state.t,
      duration: rand(800, 1200),
      casterId: caster.id,
      targetId: target.id,
      seed,
    });
    pushToast(state, kind, caster);
  } else if (kind === "shockwave") {
    const caster = ranked[Math.floor(Math.random() * ranked.length)];
    const R = radius * 2 * SHOCK_RADIUS_DIAMETERS;
    const hits: string[] = [];
    for (const m of ranked) {
      if (m.id === caster.id) continue;
      const dx = m.body.position.x - caster.body.position.x;
      const dy = m.body.position.y - caster.body.position.y;
      const d = Math.hypot(dx, dy);
      if (d > R || d < 0.001) continue;
      const strength = 3 + 5 * (1 - d / R);
      nudge(m.body, (dx / d) * strength, (dy / d) * strength);
      hits.push(m.id);
    }
    state.effects.push({
      kind,
      start: state.t,
      duration: 700,
      casterId: caster.id,
      hitIds: hits,
      origin: { x: caster.body.position.x, y: caster.body.position.y },
      seed,
    });
    pushToast(state, kind, caster);
  } else if (kind === "nitro") {
    // Mid/low-ranked marbles are more likely to get the boost (comeback assist)
    const caster = weightedPick(ranked, (i) => 1 + i * 1.5);
    state.effects.push({
      kind,
      start: state.t,
      duration: 900,
      casterId: caster.id,
      trail: [],
      seed,
    });
    pushToast(state, kind, caster);
  } else if (kind === "sticky") {
    const caster = ranked[Math.floor(Math.random() * ranked.length)];
    state.effects.push({
      kind,
      start: state.t,
      duration: 2000,
      casterId: caster.id,
      targetId: ranked[0].id,
      affected: new Set<string>(),
      seed,
    });
    pushToast(state, kind, caster);
  }
}

/**
 * Advance skills by one physics tick. Call right BEFORE Matter.Engine.update
 * while the race is running and skill mode is ON.
 */
export function updateSkills(
  state: SkillState,
  marbles: SkillMarble[],
  dtMs: number,
  finishY: number,
  radius: number
) {
  state.t += dtMs;
  const byId = new Map(marbles.map((m) => [m.id, m]));

  // Step active effects
  for (let i = state.effects.length - 1; i >= 0; i--) {
    const e = state.effects[i];
    const caster = byId.get(e.casterId);
    const target = e.targetId ? byId.get(e.targetId) : undefined;
    const elapsed = state.t - e.start;
    let done = elapsed >= e.duration;

    if (!caster || caster.finishedRank !== null) {
      if (e.kind !== "shockwave") done = true;
    }

    if (!done) {
      if (e.kind === "webPull" && caster && target && target.finishedRank === null) {
        const dx = caster.body.position.x - target.body.position.x;
        const dy = caster.body.position.y - target.body.position.y;
        const d = Math.hypot(dx, dy) || 1;
        // Pull toward the caster if it's behind; otherwise just drag backwards (up)
        if (caster.body.position.y < target.body.position.y) {
          nudge(target.body, (dx / d) * 0.45, (dy / d) * 0.45);
        } else {
          nudge(target.body, (dx / d) * 0.15, -0.45);
        }
      } else if (e.kind === "webPull") {
        done = true;
      } else if (e.kind === "nitro" && caster) {
        const vx = caster.body.velocity.x;
        const vy = caster.body.velocity.y;
        const sp = Math.hypot(vx, vy);
        const dirX = sp > 0.5 ? vx / sp : 0;
        const dirY = sp > 0.5 ? vy / sp : 1;
        nudge(caster.body, dirX * 0.55, dirY * 0.55 + 0.12);
        const tr = e.trail!;
        tr.push({ x: caster.body.position.x, y: caster.body.position.y });
        if (tr.length > 14) tr.shift();
      } else if (e.kind === "sticky" && target) {
        if (target.finishedRank !== null) {
          done = true;
        } else {
          const R = radius * 6.5;
          const aff = e.affected!;
          for (const m of marbles) {
            if (m.finishedRank !== null || m.id === target.id) continue;
            const d = Math.hypot(
              m.body.position.x - target.body.position.x,
              m.body.position.y - target.body.position.y
            );
            if (d <= R) {
              m.body.frictionAir = STICKY_FRICTION_AIR;
              Matter.Body.setVelocity(m.body, {
                x: m.body.velocity.x * 0.95,
                y: m.body.velocity.y * 0.95,
              });
              aff.add(m.id);
            } else if (aff.has(m.id)) {
              m.body.frictionAir = BASE_FRICTION_AIR;
              aff.delete(m.id);
            }
          }
        }
      }
    }

    if (done) {
      restoreFriction(e, byId);
      state.effects.splice(i, 1);
    }
  }

  state.toasts = state.toasts.filter((t) => state.t - t.born < t.life);

  // Fire new skill?
  if (state.t >= state.nextFireAt) {
    if (state.effects.length < MAX_CONCURRENT) {
      cast(state, marbles, radius);
      const ranked = rankedAlive(marbles);
      const progress = ranked.length > 0 ? ranked[0].body.position.y / finishY : 0;
      let delay = randomDelay();
      if (progress >= FINAL_ZONE) delay *= FINAL_COOLDOWN_SCALE;
      state.nextFireAt = state.t + delay;
    } else {
      state.nextFireAt = state.t + 500;
    }
  }
}

function zigzag(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seedBase: number
) {
  const segs = 7;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const k = i / segs;
    const off = (Math.sin(seedBase * 12.9898 + i * 78.233) * 43758.5453) % 1;
    const j = (off - 0.5) * 34;
    ctx.lineTo(x1 + dx * k + nx * j, y1 + dy * k + ny * j);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/**
 * Draw skill visuals in WORLD space (inside the camera transform).
 * layer "under": zones / ripples (before marbles), "over": lines, flames, toasts.
 */
export function drawSkills(
  state: SkillState,
  ctx: CanvasRenderingContext2D,
  marbles: SkillMarble[],
  layer: "under" | "over",
  radius: number
) {
  const byId = new Map(marbles.map((m) => [m.id, m]));
  const now = state.t;

  for (const e of state.effects) {
    const elapsed = now - e.start;
    const p = Math.min(1, Math.max(0, elapsed / e.duration));
    const caster = byId.get(e.casterId);
    const target = e.targetId ? byId.get(e.targetId) : undefined;

    if (layer === "under" && caster && caster.finishedRank === null) {
      const {x,y} = caster.body.position;
      const color = TOAST_COLOR[e.kind];
      const pulse = 0.5 + 0.5 * Math.sin(elapsed / 110);
      const outer = radius * (2.4 + pulse * 0.45);
      ctx.save();
      const halo = ctx.createRadialGradient(x,y,radius * 0.75,x,y,outer);
      halo.addColorStop(0,"#ffffff");
      halo.addColorStop(0.28,color + "e6");
      halo.addColorStop(1,color + "00");
      ctx.fillStyle = halo;
      ctx.fillRect(x - outer,y - outer,outer * 2,outer * 2);
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = Math.max(2,radius * 0.16);
      ctx.beginPath();
      ctx.arc(x,y,radius * (1.22 + pulse * 0.08),0,2 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    if (layer === "under") {
      if (e.kind === "sticky" && target) {
        const R = radius * 6.5;
        const pulse = 1 + Math.sin(now / 120) * 0.04;
        const { x, y } = target.body.position;
        const fade = p > 0.85 ? (1 - p) / 0.15 : Math.min(1, p / 0.1);
        ctx.save();
        ctx.globalAlpha = 0.9 * fade;
        const g = ctx.createRadialGradient(x, y, R * 0.1, x, y, R * pulse);
        g.addColorStop(0, "rgba(168,85,247,0.05)");
        g.addColorStop(0.7, "rgba(190,60,160,0.22)");
        g.addColorStop(1, "rgba(239,68,68,0.38)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, R * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "rgba(244,114,182,0.8)";
        ctx.setLineDash([14, 10]);
        ctx.lineDashOffset = -now / 25;
        ctx.stroke();
        ctx.restore();
      } else if (e.kind === "shockwave" && e.origin) {
        const R = radius * 2 * SHOCK_RADIUS_DIAMETERS;
        ctx.save();
        for (let ring = 0; ring < 2; ring++) {
          const pr = Math.max(0, p - ring * 0.12);
          ctx.globalAlpha = (1 - pr) * 0.9;
          ctx.lineWidth = 7 - ring * 3;
          ctx.strokeStyle = ring === 0 ? "#fde047" : "#60a5fa";
          ctx.beginPath();
          ctx.arc(e.origin.x, e.origin.y, R * pr, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else {
      if (e.kind === "webPull" && caster && target) {
        const { x: x1, y: y1 } = caster.body.position;
        const { x: x2, y: y2 } = target.body.position;
        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(255,255,255,0.95)";
        ctx.shadowColor = "#ffffff";
        ctx.shadowBlur = 10;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.beginPath();
        ctx.moveTo(x1 + 5, y1);
        ctx.lineTo(x2 - 5, y2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.font = "900 26px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 5;
        ctx.strokeStyle = "rgba(15,23,42,0.85)";
        ctx.fillStyle = "#ffffff";
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2 - 14;
        ctx.strokeText("PULL!", mx, my);
        ctx.fillText("PULL!", mx, my);
        ctx.restore();
      } else if (e.kind === "shockwave" && caster && e.hitIds) {
        const flick = Math.floor(now / 55);
        ctx.save();
        ctx.lineJoin = "round";
        ctx.globalAlpha = Math.max(0, 1 - p * 1.4);
        for (let i = 0; i < e.hitIds.length; i++) {
          const m = byId.get(e.hitIds[i]);
          if (!m) continue;
          ctx.lineWidth = 4;
          ctx.strokeStyle = i % 2 === 0 ? "#fde047" : "#60a5fa";
          ctx.shadowColor = ctx.strokeStyle;
          ctx.shadowBlur = 14;
          zigzag(
            ctx,
            e.origin!.x,
            e.origin!.y,
            m.body.position.x,
            m.body.position.y,
            e.seed + i * 7 + flick
          );
        }
        ctx.restore();
      } else if (e.kind === "nitro" && e.trail) {
        ctx.save();
        const tr = e.trail;
        for (let i = 0; i < tr.length; i++) {
          const k = (i + 1) / tr.length;
          ctx.globalAlpha = k * 0.75;
          ctx.fillStyle = k > 0.6 ? "#fde047" : "#fb923c";
          ctx.beginPath();
          ctx.arc(tr[i].x, tr[i].y, radius * (0.35 + k * 0.7), 0, Math.PI * 2);
          ctx.fill();
        }
        if (caster) {
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = "#f97316";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(caster.body.position.x, caster.body.position.y, radius + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  if (layer === "over") {
    for (const t of state.toasts) {
      const m = byId.get(t.marbleId);
      if (!m) continue;
      const age = now - t.born;
      const k = age / t.life;
      const alpha = k > 0.75 ? (1 - k) / 0.25 : Math.min(1, age / 120);
      const x = m.body.position.x;
      const y = m.body.position.y - radius * 3.4 - k * 26;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = "900 22px system-ui, 'Noto Sans JP', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const w = ctx.measureText(t.text).width + 26;
      ctx.fillStyle = "rgba(15,23,42,0.88)";
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - 18, w, 36, 18);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = t.color;
      ctx.stroke();
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, x, y + 1);
      ctx.restore();
    }
  }
}
