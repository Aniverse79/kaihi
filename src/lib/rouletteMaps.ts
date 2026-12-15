import Matter from "matter-js";
import type { RouletteMapId } from "./rouletteI18n";

export const WORLD_WIDTH = 1280;
export const WALL_LEFT = 32;
export const WALL_RIGHT = WORLD_WIDTH - 32;
export const MARBLE_RADIUS = 24;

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
    restitution: 0.48,
    friction: 0.018,
    chamfer: { radius: Math.min(10, h / 2) },
  });
  return tagBody(b, "ramp", color);
}

function makePeg(x: number, y: number, r = 14, color = "#64748b"): Matter.Body {
  const b = Matter.Bodies.circle(x, y, r, {
    isStatic: true,
    restitution: 0.74,
    friction: 0.01,
  });
  return tagBody(b, "peg", color);
}

function makeBumper(x: number, y: number, r = 38, color = "#ec4899"): Matter.Body {
  const b = Matter.Bodies.circle(x, y, r, {
    isStatic: true,
    restitution: 1.25,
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
      restitution: 0.72,
      friction: 0.018,
    });
    Matter.Body.setPosition(body, { x, y });
  } else {
    body = Matter.Bodies.rectangle(x, y, length, thickness, {
      isStatic: true,
      restitution: 0.78,
      friction: 0.018,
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
      Matter.Bodies.rectangle(WALL_LEFT - 24, worldHeight / 2, 48, worldHeight + 600, {
        isStatic: true,
        restitution: 0.42,
        friction: 0.02,
      }),
      "wall"
    ),
    // Right wall
    tagBody(
      Matter.Bodies.rectangle(WALL_RIGHT + 24, worldHeight / 2, 48, worldHeight + 600, {
        isStatic: true,
        restitution: 0.42,
        friction: 0.02,
      }),
      "wall"
    ),
    // Catch tray floor
    tagBody(
      Matter.Bodies.rectangle(WORLD_WIDTH / 2, worldHeight - 24, WORLD_WIDTH + 140, 48, {
        isStatic: true,
        restitution: 0.25,
        friction: 0.35,
      }),
      "wall"
    ),
  ];

  // Starting release gate
  const gateBody = tagBody(
    Matter.Bodies.rectangle(WORLD_WIDTH / 2, 310, WORLD_WIDTH - 64, 20, {
      isStatic: true,
      restitution: 0.2,
    }),
    "gate",
    "#f59e0b"
  );

  return { walls, gateBody };
}

function addPegGrid(
  staticBodies: Matter.Body[],
  startY: number,
  rows: number,
  rowSpacing: number,
  evenCols: number,
  oddCols: number,
  pegRadius: number,
  colorFn: (row: number, col: number) => string,
  skipFn?: (x: number, y: number, row: number) => boolean
) {
  for (let row = 0; row < rows; row++) {
    const y = startY + row * rowSpacing;
    const even = row % 2 === 0;
    const cols = even ? evenCols : oddCols;
    const margin = even ? 125 : 195;
    const step = (WORLD_WIDTH - margin * 2) / Math.max(1, cols - 1);
    for (let c = 0; c < cols; c++) {
      const x = margin + c * step;
      if (skipFn && skipFn(x, y, row)) continue;
      staticBodies.push(makePeg(x, y, pegRadius, colorFn(row, c)));
    }
  }
}

export function buildCourse(mapId: RouletteMapId): BuiltCourse {
  if (mapId === "spiral") return buildSpiralCourse();
  if (mapId === "pachinko") return buildPachinkoCourse();
  return buildPinballCourse();
}

/* ============================================================================
 * MAP 1: Pinball Classic (~7,850px — 9 dramatic stages, ~25-35s race)
 * ============================================================================ */
function buildPinballCourse(): BuiltCourse {
  const finishY = 7850;
  const worldHeight = finishY + 340;
  const { walls, gateBody } = createBaseWalls(worldHeight);
  const staticBodies: Matter.Body[] = [...walls];
  const spinners: SpinnerDef[] = [];

  // Stage 1: Wide Staggered Peg Field (y: 440..1040)
  addPegGrid(staticBodies, 440, 6, 118, 8, 7, 14, (r) =>
    r % 2 === 0 ? "#94a3b8" : "#818cf8"
  );

  // Stage 2: Twin Giant Cross Windmills (y: 1220..1680)
  staticBodies.push(makeRamp(145, 1190, 260, 22, 0.36, "#6366f1"));
  staticBodies.push(makeRamp(WORLD_WIDTH - 145, 1190, 260, 22, -0.36, "#6366f1"));
  spinners.push(makeSpinner(400, 1400, 290, 20, 0.044, true, "#818cf8"));
  spinners.push(makeSpinner(880, 1400, 290, 20, -0.044, true, "#38bdf8"));
  staticBodies.push(makeBumper(640, 1610, 44, "#ec4899"));

  // Stage 3: Long Zigzag Slalom Ramps + Kickers (y: 1820..2860)
  staticBodies.push(makeRamp(430, 1860, 800, 22, 0.22, "#475569"));
  staticBodies.push(makeBumper(1060, 1990, 38, "#f43f5e"));

  staticBodies.push(makeRamp(850, 2190, 800, 22, -0.22, "#475569"));
  staticBodies.push(makeBumper(220, 2320, 38, "#f43f5e"));

  staticBodies.push(makeRamp(430, 2520, 800, 22, 0.22, "#475569"));
  spinners.push(makeSpinner(970, 2680, 250, 18, -0.055, false, "#34d399"));

  // Stage 4: Neon Bumper Pinball Arena (y: 2920..3660)
  staticBodies.push(makeBumper(320, 2980, 44, "#ec4899"));
  staticBodies.push(makeBumper(640, 2950, 48, "#a855f7"));
  staticBodies.push(makeBumper(960, 2980, 44, "#ec4899"));
  staticBodies.push(makeBumper(460, 3230, 42, "#06b6d4"));
  staticBodies.push(makeBumper(820, 3230, 42, "#06b6d4"));
  staticBodies.push(makeBumper(240, 3440, 38, "#f59e0b"));
  staticBodies.push(makeBumper(640, 3480, 48, "#ec4899"));
  staticBodies.push(makeBumper(1040, 3440, 38, "#f59e0b"));

  // Stage 5: Center Diamond Split — Left vs Right Gamble (y: 3780..4520)
  staticBodies.push(makeRamp(515, 3840, 280, 22, -0.5, "#6366f1"));
  staticBodies.push(makeRamp(765, 3840, 280, 22, 0.5, "#6366f1"));
  spinners.push(makeSpinner(280, 4120, 250, 18, 0.052, true, "#38bdf8"));
  spinners.push(makeSpinner(1000, 4120, 250, 18, -0.052, true, "#f472b6"));
  staticBodies.push(makeBumper(640, 4150, 42, "#a855f7"));
  staticBodies.push(makeRamp(250, 4430, 420, 22, 0.34, "#475569"));
  staticBodies.push(makeRamp(1030, 4430, 420, 22, -0.34, "#475569"));

  // Stage 6: Triple Counter-Rotating Spinners Gauntlet (y: 4680..5480)
  spinners.push(makeSpinner(340, 4760, 260, 18, -0.052, true, "#34d399"));
  spinners.push(makeSpinner(640, 4960, 270, 18, 0.058, true, "#fbbf24"));
  spinners.push(makeSpinner(940, 4760, 260, 18, -0.052, true, "#34d399"));
  spinners.push(makeSpinner(430, 5260, 250, 18, 0.05, false, "#818cf8"));
  spinners.push(makeSpinner(850, 5260, 250, 18, -0.05, false, "#818cf8"));

  // Stage 7: High-Speed S-Curve Chutes (y: 5580..6460)
  staticBodies.push(makeRamp(830, 5620, 760, 22, -0.23, "#6366f1"));
  staticBodies.push(makeBumper(210, 5760, 38, "#06b6d4"));
  staticBodies.push(makeRamp(450, 5980, 760, 22, 0.23, "#6366f1"));
  staticBodies.push(makeBumper(1070, 6120, 38, "#06b6d4"));
  staticBodies.push(makeRamp(830, 6340, 740, 22, -0.22, "#475569"));

  // Stage 8: Grand Hourglass Funnel + Chaos Pegs (y: 6640..7350)
  staticBodies.push(makeRamp(300, 6720, 530, 24, 0.42, "#ec4899"));
  staticBodies.push(makeRamp(980, 6720, 530, 24, -0.42, "#ec4899"));

  spinners.push(makeSpinner(640, 7030, 300, 20, 0.052, true, "#f59e0b"));

  // Stage 9: Final Peg Sprinkle & Bumper Sprint to Checkered Finish (y: 7300..7850)
  addPegGrid(staticBodies, 7320, 3, 120, 7, 6, 13, () => "#cbd5e1");
  staticBodies.push(makeBumper(380, 7690, 34, "#10b981"));
  staticBodies.push(makeBumper(900, 7690, 34, "#10b981"));

  return { id: "pinball", worldHeight, finishY, gateBody, staticBodies, spinners };
}

/* ============================================================================
 * MAP 2: Spiral Spinners (~8,200px — Maximum comeback chaos with rotating bars)
 * ============================================================================ */
function buildSpiralCourse(): BuiltCourse {
  const finishY = 8200;
  const worldHeight = finishY + 340;
  const { walls, gateBody } = createBaseWalls(worldHeight);
  const staticBodies: Matter.Body[] = [...walls];
  const spinners: SpinnerDef[] = [];

  // Stage 1: Triple Entry Spinners (y: 500..780)
  spinners.push(makeSpinner(290, 520, 250, 18, 0.052, true, "#38bdf8"));
  spinners.push(makeSpinner(640, 620, 270, 18, -0.056, true, "#818cf8"));
  spinners.push(makeSpinner(990, 520, 250, 18, 0.052, true, "#38bdf8"));

  // Stage 2: Diamond Split + Outer Vortex (y: 940..1680)
  staticBodies.push(makeRamp(510, 1000, 280, 22, -0.5, "#6366f1"));
  staticBodies.push(makeRamp(770, 1000, 280, 22, 0.5, "#6366f1"));
  spinners.push(makeSpinner(260, 1280, 260, 18, -0.06, false, "#f472b6"));
  spinners.push(makeSpinner(1020, 1280, 260, 18, 0.06, false, "#f472b6"));
  staticBodies.push(makeBumper(640, 1300, 48, "#a855f7"));
  staticBodies.push(makeRamp(250, 1580, 430, 22, 0.34, "#475569"));
  staticBodies.push(makeRamp(1030, 1580, 430, 22, -0.34, "#475569"));

  // Stage 3: First Spinner Vortex Wave (y: 1850..3050)
  const wave1 = [
    { x: 420, y: 1900, speed: 0.055, cross: true, color: "#34d399" },
    { x: 860, y: 1900, speed: -0.055, cross: true, color: "#34d399" },
    { x: 640, y: 2220, speed: 0.066, cross: false, color: "#fbbf24" },
    { x: 310, y: 2520, speed: -0.058, cross: true, color: "#818cf8" },
    { x: 970, y: 2520, speed: 0.058, cross: true, color: "#818cf8" },
    { x: 640, y: 2860, speed: -0.062, cross: true, color: "#f43f5e" },
  ];
  for (const s of wave1) {
    spinners.push(makeSpinner(s.x, s.y, 285, 19, s.speed, s.cross, s.color));
  }
  staticBodies.push(makeBumper(130, 2220, 36, "#06b6d4"));
  staticBodies.push(makeBumper(1150, 2220, 36, "#06b6d4"));

  // Stage 4: Zigzag Bounce Chutes (y: 3200..4200)
  staticBodies.push(makeRamp(400, 3260, 740, 22, 0.24, "#475569"));
  staticBodies.push(makeBumper(1060, 3400, 42, "#ec4899"));
  staticBodies.push(makeRamp(880, 3640, 740, 22, -0.24, "#475569"));
  staticBodies.push(makeBumper(220, 3780, 42, "#ec4899"));
  staticBodies.push(makeRamp(400, 4020, 740, 22, 0.24, "#475569"));

  // Stage 5: Second Giant Spinner Vortex Wave (y: 4380..5700)
  const wave2 = [
    { x: 350, y: 4440, speed: 0.058, cross: true, color: "#38bdf8" },
    { x: 930, y: 4440, speed: -0.058, cross: true, color: "#38bdf8" },
    { x: 640, y: 4780, speed: -0.068, cross: true, color: "#f59e0b" },
    { x: 270, y: 5100, speed: 0.06, cross: false, color: "#34d399" },
    { x: 640, y: 5180, speed: 0.055, cross: true, color: "#a855f7" },
    { x: 1010, y: 5100, speed: -0.06, cross: false, color: "#34d399" },
    { x: 430, y: 5520, speed: -0.056, cross: true, color: "#f472b6" },
    { x: 850, y: 5520, speed: 0.056, cross: true, color: "#f472b6" },
  ];
  for (const s of wave2) {
    spinners.push(makeSpinner(s.x, s.y, 275, 19, s.speed, s.cross, s.color));
  }

  // Stage 6: Neon Bumper Bounce Pit (y: 5860..6660)
  staticBodies.push(makeBumper(320, 5940, 44, "#ec4899"));
  staticBodies.push(makeBumper(640, 6020, 50, "#06b6d4"));
  staticBodies.push(makeBumper(960, 5940, 44, "#ec4899"));
  staticBodies.push(makeBumper(460, 6320, 42, "#f59e0b"));
  staticBodies.push(makeBumper(820, 6320, 42, "#f59e0b"));
  staticBodies.push(makeRamp(250, 6580, 420, 22, 0.36, "#6366f1"));
  staticBodies.push(makeRamp(1030, 6580, 420, 22, -0.36, "#6366f1"));

  // Stage 7: Final Revolving Gate Sprint (y: 6880..8200)
  spinners.push(makeSpinner(640, 6940, 310, 20, 0.062, true, "#818cf8"));
  spinners.push(makeSpinner(380, 7320, 270, 18, -0.058, false, "#34d399"));
  spinners.push(makeSpinner(900, 7320, 270, 18, 0.058, false, "#34d399"));
  spinners.push(makeSpinner(640, 7680, 290, 20, -0.06, true, "#f59e0b"));
  staticBodies.push(makeBumper(360, 7990, 36, "#ec4899"));
  staticBodies.push(makeBumper(920, 7990, 36, "#ec4899"));

  return { id: "spiral", worldHeight, finishY, gateBody, staticBodies, spinners };
}

/* ============================================================================
 * MAP 3: Pachinko Drop (~8,000px — Classic deep nail forests & hourglass gates)
 * ============================================================================ */
function buildPachinkoCourse(): BuiltCourse {
  const finishY = 8000;
  const worldHeight = finishY + 340;
  const { walls, gateBody } = createBaseWalls(worldHeight);
  const staticBodies: Matter.Body[] = [...walls];
  const spinners: SpinnerDef[] = [];

  // Stage 1: Deep 12-Row Pachinko Nail Forest (y: 430..1750)
  addPegGrid(staticBodies, 430, 12, 118, 10, 9, 12, (r) =>
    r % 3 === 0 ? "#818cf8" : "#94a3b8"
  );

  // Stage 2: Hourglass Squeeze #1 + Giant Center Bumper (y: 1940..2480)
  staticBodies.push(makeRamp(300, 2020, 540, 24, 0.44, "#ec4899"));
  staticBodies.push(makeRamp(980, 2020, 540, 24, -0.44, "#ec4899"));
  staticBodies.push(makeBumper(640, 2340, 48, "#f59e0b"));

  // Stage 3: Mid Nail Forest with Twin Bumper Chambers (y: 2560..3900)
  addPegGrid(
    staticBodies,
    2580,
    11,
    120,
    9,
    8,
    13,
    (r) => (r % 2 === 0 ? "#cbd5e1" : "#38bdf8"),
    (x, y, row) =>
      row >= 3 &&
      row <= 5 &&
      (Math.hypot(x - 360, y - 3060) < 120 || Math.hypot(x - 920, y - 3060) < 120)
  );
  staticBodies.push(makeBumper(360, 3060, 46, "#06b6d4"));
  staticBodies.push(makeBumper(920, 3060, 46, "#06b6d4"));

  // Stage 4: Triple Spinner Mixing Chamber (y: 4080..4800)
  spinners.push(makeSpinner(340, 4200, 260, 18, 0.055, true, "#34d399"));
  spinners.push(makeSpinner(940, 4200, 260, 18, -0.055, true, "#34d399"));
  spinners.push(makeSpinner(640, 4560, 290, 20, 0.06, true, "#a855f7"));

  // Stage 5: Hourglass Squeeze #2 (y: 4920..5480)
  staticBodies.push(makeRamp(300, 5020, 540, 24, 0.42, "#6366f1"));
  staticBodies.push(makeRamp(980, 5020, 540, 24, -0.42, "#6366f1"));
  staticBodies.push(makeBumper(640, 5350, 44, "#ec4899"));

  // Stage 6: Lower 11-Row Nail Forest (y: 5560..6820)
  addPegGrid(staticBodies, 5580, 11, 118, 10, 9, 12, (r) =>
    r % 2 === 0 ? "#f472b6" : "#94a3b8"
  );

  // Stage 7: Final Funnel + Drama Spinner + Sprint (y: 7020..8000)
  staticBodies.push(makeRamp(280, 7080, 500, 24, 0.4, "#6366f1"));
  staticBodies.push(makeRamp(1000, 7080, 500, 24, -0.4, "#6366f1"));
  spinners.push(makeSpinner(640, 7380, 300, 20, 0.056, true, "#fbbf24"));

  addPegGrid(staticBodies, 7610, 2, 120, 8, 7, 12, () => "#cbd5e1");
  staticBodies.push(makeBumper(420, 7850, 32, "#10b981"));
  staticBodies.push(makeBumper(860, 7850, 32, "#10b981"));

  return { id: "pachinko", worldHeight, finishY, gateBody, staticBodies, spinners };
}
