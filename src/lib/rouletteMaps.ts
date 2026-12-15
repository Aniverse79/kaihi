import Matter from "matter-js";
import type { RouletteMapId } from "./rouletteI18n";

export const WORLD_WIDTH = 900;
export const WALL_LEFT = 24;
export const WALL_RIGHT = WORLD_WIDTH - 24;
export const MARBLE_RADIUS = 17;

export type ObstacleKind =
  | "wall"
  | "ramp"
  | "peg"
  | "bumper"
  | "spinner"
  | "gate";

export interface SpinnerDef {
  body: Matter.Body;
  speed: number; // radians per tick
}

export interface BuiltCourse {
  id: RouletteMapId;
  worldHeight: number;
  finishY: number;
  gateBody: Matter.Body;
  staticBodies: Matter.Body[];
  spinners: SpinnerDef[];
}

function tagBody(body: Matter.Body, kind: ObstacleKind, color?: string): Matter.Body {
  (body as Matter.Body & { plugin: { kind: ObstacleKind; color?: string } }).plugin = {
    kind,
    color,
  };
  return body;
}

function makeRamp(
  x: number,
  y: number,
  w: number,
  h: number,
  angle: number,
  color = "#475569"
): Matter.Body {
  const b = Matter.Bodies.rectangle(x, y, w, h, {
    isStatic: true,
    angle,
    restitution: 0.45,
    friction: 0.02,
    chamfer: { radius: Math.min(8, h / 2) },
  });
  return tagBody(b, "ramp", color);
}

function makePeg(x: number, y: number, r = 11, color = "#64748b"): Matter.Body {
  const b = Matter.Bodies.circle(x, y, r, {
    isStatic: true,
    restitution: 0.72,
    friction: 0.01,
  });
  return tagBody(b, "peg", color);
}

function makeBumper(x: number, y: number, r = 28, color = "#ec4899"): Matter.Body {
  const b = Matter.Bodies.circle(x, y, r, {
    isStatic: true,
    restitution: 1.28,
    friction: 0.01,
  });
  return tagBody(b, "bumper", color);
}

function makeSpinner(
  x: number,
  y: number,
  length: number,
  thickness: number,
  speed: number,
  cross = false,
  color = "#818cf8"
): SpinnerDef {
  let body: Matter.Body;
  if (cross) {
    const bar1 = Matter.Bodies.rectangle(x, y, length, thickness, {
      chamfer: { radius: thickness / 2 },
    });
    const bar2 = Matter.Bodies.rectangle(x, y, thickness, length, {
      chamfer: { radius: thickness / 2 },
    });
    body = Matter.Body.create({
      parts: [bar1, bar2],
      isStatic: true,
      restitution: 0.7,
      friction: 0.02,
    });
    Matter.Body.setPosition(body, { x, y });
  } else {
    body = Matter.Bodies.rectangle(x, y, length, thickness, {
      isStatic: true,
      restitution: 0.75,
      friction: 0.02,
      chamfer: { radius: thickness / 2 },
    });
  }
  tagBody(body, "spinner", color);
  return { body, speed };
}

function createBaseWalls(worldHeight: number): {
  walls: Matter.Body[];
  gateBody: Matter.Body;
} {
  const walls: Matter.Body[] = [
    // Left wall
    tagBody(
      Matter.Bodies.rectangle(WALL_LEFT - 20, worldHeight / 2, 40, worldHeight + 400, {
        isStatic: true,
        restitution: 0.4,
        friction: 0.02,
      }),
      "wall"
    ),
    // Right wall
    tagBody(
      Matter.Bodies.rectangle(WALL_RIGHT + 20, worldHeight / 2, 40, worldHeight + 400, {
        isStatic: true,
        restitution: 0.4,
        friction: 0.02,
      }),
      "wall"
    ),
    // Catch tray floor
    tagBody(
      Matter.Bodies.rectangle(WORLD_WIDTH / 2, worldHeight - 20, WORLD_WIDTH + 100, 40, {
        isStatic: true,
        restitution: 0.25,
        friction: 0.3,
      }),
      "wall"
    ),
  ];

  // Starting release gate
  const gateBody = tagBody(
    Matter.Bodies.rectangle(WORLD_WIDTH / 2, 265, WORLD_WIDTH - 48, 16, {
      isStatic: true,
      restitution: 0.2,
    }),
    "gate",
    "#f59e0b"
  );

  return { walls, gateBody };
}

export function buildCourse(mapId: RouletteMapId): BuiltCourse {
  if (mapId === "spiral") return buildSpiralCourse();
  if (mapId === "pachinko") return buildPachinkoCourse();
  return buildPinballCourse();
}

function buildPinballCourse(): BuiltCourse {
  const finishY = 3180;
  const worldHeight = finishY + 260;
  const { walls, gateBody } = createBaseWalls(worldHeight);
  const staticBodies: Matter.Body[] = [...walls];
  const spinners: SpinnerDef[] = [];

  // Stage 1: Staggered peg field (y: 370..760)
  for (let row = 0; row < 5; row++) {
    const y = 370 + row * 82;
    const cols = row % 2 === 0 ? 7 : 6;
    const margin = row % 2 === 0 ? 110 : 165;
    const step = (WORLD_WIDTH - margin * 2) / (cols - 1);
    for (let c = 0; c < cols; c++) {
      staticBodies.push(makePeg(margin + c * step, y, 11, "#94a3b8"));
    }
  }

  // Stage 2: Twin Cross Windmills + Side Deflectors (y: 900..1240)
  staticBodies.push(makeRamp(110, 880, 190, 18, 0.36, "#6366f1"));
  staticBodies.push(makeRamp(790, 880, 190, 18, -0.36, "#6366f1"));
  spinners.push(makeSpinner(300, 1020, 210, 16, 0.048, true, "#818cf8"));
  spinners.push(makeSpinner(600, 1020, 210, 16, -0.048, true, "#38bdf8"));
  staticBodies.push(makeBumper(450, 1170, 34, "#ec4899"));

  // Stage 3: Alternating Zigzag Ramps with Bumpers (y: 1320..2020)
  staticBodies.push(makeRamp(310, 1360, 560, 18, 0.24, "#475569"));
  staticBodies.push(makeBumper(740, 1460, 28, "#f43f5e"));

  staticBodies.push(makeRamp(590, 1600, 560, 18, -0.24, "#475569"));
  staticBodies.push(makeBumper(160, 1700, 28, "#f43f5e"));

  staticBodies.push(makeRamp(310, 1840, 560, 18, 0.24, "#475569"));
  spinners.push(makeSpinner(680, 1960, 180, 15, -0.06, false, "#34d399"));

  // Stage 4: Triple Neon Bumper Arena (y: 2080..2480)
  staticBodies.push(makeBumper(260, 2140, 34, "#ec4899"));
  staticBodies.push(makeBumper(640, 2140, 34, "#ec4899"));
  staticBodies.push(makeBumper(450, 2280, 40, "#a855f7"));
  staticBodies.push(makeBumper(210, 2380, 28, "#06b6d4"));
  staticBodies.push(makeBumper(690, 2380, 28, "#06b6d4"));

  // Stage 5: Narrow Funnel + Final Drama Spinner (y: 2560..3080)
  staticBodies.push(makeRamp(220, 2610, 390, 20, 0.42, "#6366f1"));
  staticBodies.push(makeRamp(680, 2610, 390, 20, -0.42, "#6366f1"));

  spinners.push(makeSpinner(450, 2820, 230, 16, 0.055, true, "#f59e0b"));

  // Final peg sprinkle right before finish line
  for (let i = 0; i < 6; i++) {
    staticBodies.push(makePeg(150 + i * 120, 2995, 11, "#cbd5e1"));
  }
  staticBodies.push(makeBumper(300, 3085, 24, "#10b981"));
  staticBodies.push(makeBumper(600, 3085, 24, "#10b981"));

  return { id: "pinball", worldHeight, finishY, gateBody, staticBodies, spinners };
}

function buildSpiralCourse(): BuiltCourse {
  const finishY = 3300;
  const worldHeight = finishY + 260;
  const { walls, gateBody } = createBaseWalls(worldHeight);
  const staticBodies: Matter.Body[] = [...walls];
  const spinners: SpinnerDef[] = [];

  // Stage 1: Triple entry spinners
  spinners.push(makeSpinner(220, 420, 180, 15, 0.055, true, "#38bdf8"));
  spinners.push(makeSpinner(450, 480, 190, 15, -0.06, true, "#818cf8"));
  spinners.push(makeSpinner(680, 420, 180, 15, 0.055, true, "#38bdf8"));

  // Stage 2: Split-path center diamond divider (y: 720..1240)
  staticBodies.push(makeRamp(355, 760, 210, 18, -0.5, "#6366f1"));
  staticBodies.push(makeRamp(545, 760, 210, 18, 0.5, "#6366f1"));

  spinners.push(makeSpinner(195, 980, 190, 15, -0.065, false, "#f472b6"));
  spinners.push(makeSpinner(705, 980, 190, 15, 0.065, false, "#f472b6"));
  staticBodies.push(makeBumper(450, 990, 38, "#a855f7"));

  staticBodies.push(makeRamp(180, 1210, 320, 18, 0.35, "#475569"));
  staticBodies.push(makeRamp(720, 1210, 320, 18, -0.35, "#475569"));

  // Stage 3: Chaos Cascade of 6 alternating spinners (y: 1420..2260)
  const cascade = [
    { x: 310, y: 1440, speed: 0.058, cross: true, color: "#34d399" },
    { x: 590, y: 1440, speed: -0.058, cross: true, color: "#34d399" },
    { x: 450, y: 1680, speed: 0.072, cross: false, color: "#fbbf24" },
    { x: 240, y: 1900, speed: -0.062, cross: true, color: "#818cf8" },
    { x: 660, y: 1900, speed: 0.062, cross: true, color: "#818cf8" },
    { x: 450, y: 2150, speed: -0.068, cross: true, color: "#f43f5e" },
  ];
  for (const s of cascade) {
    spinners.push(makeSpinner(s.x, s.y, 215, 16, s.speed, s.cross, s.color));
  }

  // Side bumpers to keep outer walls lively
  staticBodies.push(makeBumper(95, 1680, 26, "#06b6d4"));
  staticBodies.push(makeBumper(805, 1680, 26, "#06b6d4"));

  // Stage 4: Double slanted bounce ramps + final spinner gate (y: 2400..3180)
  staticBodies.push(makeRamp(280, 2450, 480, 18, 0.27, "#475569"));
  staticBodies.push(makeRamp(620, 2690, 480, 18, -0.27, "#475569"));
  staticBodies.push(makeBumper(170, 2790, 32, "#ec4899"));
  staticBodies.push(makeBumper(730, 2550, 32, "#ec4899"));

  spinners.push(makeSpinner(320, 2980, 195, 16, 0.06, false, "#38bdf8"));
  spinners.push(makeSpinner(580, 2980, 195, 16, -0.06, false, "#38bdf8"));
  staticBodies.push(makeBumper(450, 3145, 28, "#f59e0b"));

  return { id: "spiral", worldHeight, finishY, gateBody, staticBodies, spinners };
}

function buildPachinkoCourse(): BuiltCourse {
  const finishY = 3240;
  const worldHeight = finishY + 260;
  const { walls, gateBody } = createBaseWalls(worldHeight);
  const staticBodies: Matter.Body[] = [...walls];
  const spinners: SpinnerDef[] = [];

  // Stage 1: Classic dense pachinko nail grid (y: 360..1120)
  for (let row = 0; row < 10; row++) {
    const y = 360 + row * 80;
    const even = row % 2 === 0;
    const cols = even ? 9 : 8;
    const margin = even ? 82 : 126;
    const step = (WORLD_WIDTH - margin * 2) / (cols - 1);
    for (let c = 0; c < cols; c++) {
      staticBodies.push(makePeg(margin + c * step, y, 9, row % 3 === 0 ? "#818cf8" : "#94a3b8"));
    }
  }

  // Stage 2: Hourglass squeeze #1 (y: 1260..1580)
  staticBodies.push(makeRamp(210, 1320, 400, 20, 0.44, "#ec4899"));
  staticBodies.push(makeRamp(690, 1320, 400, 20, -0.44, "#ec4899"));
  staticBodies.push(makeBumper(450, 1540, 36, "#f59e0b"));

  // Stage 3: Mid pachinko + twin bumpers (y: 1690..2360)
  for (let row = 0; row < 7; row++) {
    const y = 1710 + row * 84;
    const even = row % 2 === 0;
    const cols = even ? 8 : 7;
    const margin = even ? 96 : 145;
    const step = (WORLD_WIDTH - margin * 2) / (cols - 1);
    for (let c = 0; c < cols; c++) {
      // Leave room for twin bumpers at row 3
      const x = margin + c * step;
      if (row === 3 && (Math.abs(x - 270) < 65 || Math.abs(x - 630) < 65)) continue;
      staticBodies.push(makePeg(x, y, 10, "#cbd5e1"));
    }
  }
  staticBodies.push(makeBumper(270, 1962, 34, "#06b6d4"));
  staticBodies.push(makeBumper(630, 1962, 34, "#06b6d4"));

  // Stage 4: Final Hourglass + Spinner Sprint (y: 2480..3140)
  staticBodies.push(makeRamp(210, 2500, 380, 20, 0.4, "#6366f1"));
  staticBodies.push(makeRamp(690, 2500, 380, 20, -0.4, "#6366f1"));

  spinners.push(makeSpinner(450, 2710, 220, 16, 0.06, true, "#34d399"));

  for (let row = 0; row < 3; row++) {
    const y = 2890 + row * 82;
    const even = row % 2 === 0;
    const cols = even ? 7 : 6;
    const margin = even ? 120 : 170;
    const step = (WORLD_WIDTH - margin * 2) / (cols - 1);
    for (let c = 0; c < cols; c++) {
      staticBodies.push(makePeg(margin + c * step, y, 10, "#f472b6"));
    }
  }

  return { id: "pachinko", worldHeight, finishY, gateBody, staticBodies, spinners };
}
