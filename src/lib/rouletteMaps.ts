import Matter from "matter-js";
import type { RouletteMapId } from "./rouletteI18n";

export const WORLD_WIDTH = 1280;
export const WALL_LEFT = 32;
export const WALL_RIGHT = WORLD_WIDTH - 32;
export const CENTER_X = WORLD_WIDTH / 2;
export const MARBLE_RADIUS = 24;

export type ObstacleKind =
  | "wall"
  | "ramp"
  | "peg"
  | "bumper"
  | "superBumper"
  | "launcher"
  | "diamond"
  | "spinner"
  | "gate";

export interface ObstaclePlugin {
  kind: ObstacleKind;
  color?: string;
  /** For launcher pads: velocity vector imparted on collision */
  launchVx?: number;
  launchVy?: number;
}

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

function tagBody(body: Matter.Body, plugin: ObstaclePlugin): Matter.Body {
  (body as Matter.Body & { plugin: ObstaclePlugin }).plugin = plugin;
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
    friction: 0.015,
    chamfer: { radius: Math.min(10, h / 2) },
  });
  return tagBody(b, { kind: "ramp", color });
}

function makeWallSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness = 22,
  color = "#64748b"
): Matter.Body {
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const b = Matter.Bodies.rectangle(cx, cy, len, thickness, {
    isStatic: true,
    angle,
    restitution: 0.42,
    friction: 0.012,
    chamfer: { radius: Math.min(8, thickness / 2) },
  });
  return tagBody(b, { kind: "ramp", color });
}

function makePeg(x: number, y: number, r = 13, color = "#22d3ee"): Matter.Body {
  const b = Matter.Bodies.circle(x, y, r, {
    isStatic: true,
    restitution: 0.74,
    friction: 0.01,
  });
  return tagBody(b, { kind: "peg", color });
}

function makeBumper(x: number, y: number, r = 36, color = "#ec4899"): Matter.Body {
  const b = Matter.Bodies.circle(x, y, r, {
    isStatic: true,
    restitution: 1.25,
    friction: 0.01,
  });
  return tagBody(b, { kind: "bumper", color });
}

/** High-energy golden bounce ring (Image 3): catapults marbles way back up! */
function makeSuperBumper(
  x: number,
  y: number,
  r = 42,
  color = "#facc15"
): Matter.Body {
  const b = Matter.Bodies.circle(x, y, r, {
    isStatic: true,
    restitution: 1.5,
    friction: 0.005,
  });
  return tagBody(b, { kind: "superBumper", color });
}

/** Cyan booster launch pad (Image 2): blasts missed marbles back up the side channel! */
function makeLauncher(
  x: number,
  y: number,
  w: number,
  h: number,
  angle: number,
  launchVx: number,
  launchVy: number,
  color = "#22d3ee"
): Matter.Body {
  const b = Matter.Bodies.rectangle(x, y, w, h, {
    isStatic: true,
    angle,
    restitution: 0.9,
    friction: 0.005,
    chamfer: { radius: Math.min(10, h / 2) },
  });
  return tagBody(b, { kind: "launcher", color, launchVx, launchVy });
}

/** Giant rotating cyan diamond block (Images 2 & 3) */
function makeDiamondSpinner(
  x: number,
  y: number,
  size: number,
  speed: number,
  color = "#06b6d4"
): SpinnerDef {
  const body = Matter.Bodies.rectangle(x, y, size, size, {
    isStatic: true,
    angle: Math.PI / 4,
    restitution: 0.85,
    friction: 0.01,
    chamfer: { radius: 14 },
  });
  tagBody(body, { kind: "diamond", color });
  return { body, speed };
}

function makeSpinner(
  x: number,
  y: number,
  length: number,
  thickness: number,
  speed: number,
  cross = false,
  color = "#22d3ee"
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
      restitution: 0.76,
      friction: 0.015,
    });
    Matter.Body.setPosition(body, { x, y });
  } else {
    body = Matter.Bodies.rectangle(x, y, length, thickness, {
      isStatic: true,
      restitution: 0.82,
      friction: 0.015,
      chamfer: { radius: thickness / 2 },
    });
  }
  tagBody(body, { kind: "spinner", color });
  return { body, speed };
}

function createBaseWalls(worldHeight: number): {
  walls: Matter.Body[];
  gateBody: Matter.Body;
} {
  const walls: Matter.Body[] = [
    tagBody(
      Matter.Bodies.rectangle(WALL_LEFT - 24, worldHeight / 2, 48, worldHeight + 800, {
        isStatic: true,
        restitution: 0.42,
        friction: 0.015,
      }),
      { kind: "wall" }
    ),
    tagBody(
      Matter.Bodies.rectangle(WALL_RIGHT + 24, worldHeight / 2, 48, worldHeight + 800, {
        isStatic: true,
        restitution: 0.42,
        friction: 0.015,
      }),
      { kind: "wall" }
    ),
    tagBody(
      Matter.Bodies.rectangle(WORLD_WIDTH / 2, worldHeight - 24, WORLD_WIDTH + 140, 48, {
        isStatic: true,
        restitution: 0.25,
        friction: 0.35,
      }),
      { kind: "wall" }
    ),
  ];

  const gateBody = tagBody(
    Matter.Bodies.rectangle(WORLD_WIDTH / 2, 310, WORLD_WIDTH - 64, 20, {
      isStatic: true,
      restitution: 0.2,
    }),
    { kind: "gate", color: "#f59e0b" }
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
  marginEven = 125,
  marginOdd = 195
) {
  for (let row = 0; row < rows; row++) {
    const y = startY + row * rowSpacing;
    const even = row % 2 === 0;
    const cols = even ? evenCols : oddCols;
    const margin = even ? marginEven : marginOdd;
    const step = (WORLD_WIDTH - margin * 2) / Math.max(1, cols - 1);
    for (let c = 0; c < cols; c++) {
      const x = margin + c * step;
      staticBodies.push(makePeg(x, y, pegRadius, colorFn(row, c)));
    }
  }
}

/**
 * Adds a steep V-funnel converging into a tight single-marble finish chute (Image 1 & 3),
 * with an optional comeback obstacle right at the entrance (sweeper bar or golden super-bounce rings).
 */
function addNarrowFinishChute(
  staticBodies: Matter.Body[],
  spinners: SpinnerDef[],
  funnelTopY: number,
  throatTopY: number,
  finishY: number,
  guard: "sweeper" | "superRings"
) {
  const halfThroat = 40; // 80px inner width -> 1.66x marble diameter (48px): 1 marble at a time!
  const leftThroatX = CENTER_X - halfThroat;
  const rightThroatX = CENTER_X + halfThroat;

  // Steep V-funnel walls from outer walls down to the narrow throat
  staticBodies.push(
    makeWallSegment(WALL_LEFT, funnelTopY, leftThroatX, throatTopY, 24, "#94a3b8")
  );
  staticBodies.push(
    makeWallSegment(WALL_RIGHT, funnelTopY, rightThroatX, throatTopY, 24, "#94a3b8")
  );

  // Tight vertical single-marble finish shaft down past finishY
  staticBodies.push(
    makeWallSegment(leftThroatX, throatTopY, leftThroatX, finishY + 120, 20, "#94a3b8")
  );
  staticBodies.push(
    makeWallSegment(rightThroatX, throatTopY, rightThroatX, finishY + 120, 20, "#94a3b8")
  );

  if (guard === "sweeper") {
    // Image 1: Cyan rotating sweeper bar guarding the tight finish entrance!
    spinners.push(
      makeSpinner(CENTER_X - 58, throatTopY - 38, 175, 16, 0.056, false, "#22d3ee")
    );
    // Small bumper bounce on the opposite shoulder to knock pileups into chaos
    staticBodies.push(makeSuperBumper(CENTER_X + 165, throatTopY - 145, 34, "#facc15"));
  } else if (guard === "superRings") {
    // Image 3: 3 Golden Super-Bounce Rings guarding the narrow throat mouth!
    // Left & right shoulder rings + 1 big center ring positioned with generous side slip-gaps
    staticBodies.push(makeSuperBumper(CENTER_X - 185, throatTopY - 210, 44, "#facc15"));
    staticBodies.push(makeSuperBumper(CENTER_X + 185, throatTopY - 210, 44, "#facc15"));
    staticBodies.push(makeSuperBumper(CENTER_X, throatTopY - 135, 50, "#fde047"));
  }
}

export function buildCourse(mapId: RouletteMapId): BuiltCourse {
  if (mapId === "lucky") return buildLuckyCenterCourse();
  if (mapId === "superbounce") return buildSuperBounceCourse();
  if (mapId === "spiral") return buildSpiralCourse();
  return buildPinballComebackCourse();
}

/* ============================================================================
 * MAP 1: Pinball Comeback (Image 1 inspired)
 * Zigzag bends -> Split islands -> Mini paddle rows -> 5 Big bars -> Super bounce
 * -> Peg grid -> Narrow single-marble finish chute with Cyan Sweeper Bar!
 * ============================================================================ */
function buildPinballComebackCourse(): BuiltCourse {
  const finishY = 8150;
  const worldHeight = finishY + 340;
  const { walls, gateBody } = createBaseWalls(worldHeight);
  const staticBodies: Matter.Body[] = [...walls];
  const spinners: SpinnerDef[] = [];

  // Stage 1: S-Curve Angled Corridor (y: 420..1450)
  staticBodies.push(makeWallSegment(WALL_LEFT, 430, 560, 740, 24, "#64748b"));
  staticBodies.push(makeWallSegment(WALL_RIGHT, 740, 680, 1080, 24, "#64748b"));
  staticBodies.push(makeWallSegment(WALL_LEFT, 1080, 520, 1380, 24, "#64748b"));
  // Tight cyan entry pegs
  for (let r = 0; r < 3; r++) {
    staticBodies.push(makePeg(540, 1460 + r * 92, 13, "#22d3ee"));
    staticBodies.push(makePeg(740, 1460 + r * 92, 13, "#22d3ee"));
  }

  // Stage 2: Asymmetric Triangular Split Islands (Image 1 middle-top, y: 1850..3050)
  // Left large triangular island
  staticBodies.push(makeWallSegment(560, 1920, 310, 2320, 22, "#64748b"));
  staticBodies.push(makeWallSegment(310, 2320, 560, 2760, 22, "#64748b"));
  staticBodies.push(makeWallSegment(560, 1920, 560, 2760, 22, "#64748b"));
  // Right smaller triangular island (fast narrow gap between islands!)
  staticBodies.push(makeWallSegment(690, 1960, 880, 2220, 22, "#64748b"));
  staticBodies.push(makeWallSegment(880, 2220, 690, 2420, 22, "#64748b"));
  staticBodies.push(makeWallSegment(690, 1960, 690, 2420, 22, "#64748b"));
  // Outer angled walls framing the split
  staticBodies.push(makeWallSegment(WALL_LEFT, 2700, 380, 3020, 24, "#64748b"));
  staticBodies.push(makeWallSegment(WALL_RIGHT, 2700, 900, 3020, 24, "#64748b"));

  // Stage 3: Double Row of Mini Spinning Chevron Paddles (Image 1 >> >>, y: 3250..3750)
  for (let row = 0; row < 2; row++) {
    const y = 3300 + row * 190;
    for (let i = 0; i < 6; i++) {
      const x = 180 + i * 184;
      const dir = (i + row) % 2 === 0 ? 1 : -1;
      spinners.push(makeSpinner(x, y, 120, 14, dir * 0.068, false, "#22d3ee"));
    }
  }

  // Stage 4: Row of 5 Giant Rotating Diagonal Bars (Image 1 \ / \ / \, y: 4000..4450)
  for (let i = 0; i < 5; i++) {
    const x = 190 + i * 225;
    const dir = i % 2 === 0 ? 1 : -1;
    spinners.push(makeSpinner(x, 4180, 235, 16, dir * 0.052, false, "#06b6d4"));
  }

  // Stage 5: Mid-Course Super-Bounce Surprise Zone (y: 4720..5620)
  staticBodies.push(makeSuperBumper(320, 4860, 42, "#facc15"));
  staticBodies.push(makeSuperBumper(640, 4980, 46, "#fde047"));
  staticBodies.push(makeSuperBumper(960, 4860, 42, "#facc15"));
  staticBodies.push(makeSuperBumper(460, 5360, 40, "#facc15"));
  staticBodies.push(makeSuperBumper(820, 5360, 40, "#facc15"));

  // Stage 6: Lower Classic Cyan Peg Grid (Image 1 bottom pegs, y: 5860..6660)
  addPegGrid(staticBodies, 5920, 5, 130, 8, 7, 13, () => "#22d3ee");

  // Stage 7: Steep V-Funnel -> Narrow Single-Marble Finish Chute + Cyan Sweeper Bar!
  addNarrowFinishChute(staticBodies, spinners, 6920, 7480, finishY, "sweeper");

  return { id: "pinball", worldHeight, finishY, gateBody, staticBodies, spinners };
}

/* ============================================================================
 * MAP 2: Lucky Center Hole (Image 2 inspired!)
 * Giant Cyan Rotating Diamonds (1 -> 2 -> 1 -> 2 -> 1) leading into THE CENTER HOLE!
 * Miss left or right -> Cyan Return Launchers blast you back up the side channels!
 * ============================================================================ */
function buildLuckyCenterCourse(): BuiltCourse {
  const finishY = 7650;
  const worldHeight = finishY + 340;
  const { walls, gateBody } = createBaseWalls(worldHeight);
  const staticBodies: Matter.Body[] = [...walls];
  const spinners: SpinnerDef[] = [];

  // Stage 1: Entry V-Arch + Giant Cyan Diamond #1 (y: 430..1300)
  staticBodies.push(makeWallSegment(WALL_LEFT, 420, 320, 620, 22, "#64748b"));
  staticBodies.push(makeWallSegment(WALL_RIGHT, 420, 960, 620, 22, "#64748b"));
  spinners.push(makeSpinner(CENTER_X, 640, 260, 15, 0.04, false, "#22d3ee"));
  spinners.push(makeDiamondSpinner(CENTER_X, 1020, 225, 0.028, "#06b6d4"));

  // Stage 2: Twin Giant Cyan Diamonds #2 & #3 (y: 1550..2350)
  spinners.push(makeDiamondSpinner(360, 1850, 200, -0.032, "#22d3ee"));
  spinners.push(makeDiamondSpinner(920, 1850, 200, 0.032, "#22d3ee"));
  staticBodies.push(makeSuperBumper(CENTER_X, 2280, 42, "#facc15"));

  // Stage 3: Center Giant Diamond #4 + Side Bumpers (y: 2680..3550)
  spinners.push(makeDiamondSpinner(CENTER_X, 2940, 235, -0.03, "#06b6d4"));
  staticBodies.push(makeBumper(200, 2940, 38, "#ec4899"));
  staticBodies.push(makeBumper(1080, 2940, 38, "#ec4899"));

  // Stage 4: Twin Diamonds #5 & #6 + Super-Bounce Trio (y: 3750..4750)
  spinners.push(makeDiamondSpinner(370, 3880, 195, 0.035, "#22d3ee"));
  spinners.push(makeDiamondSpinner(910, 3880, 195, -0.035, "#22d3ee"));
  staticBodies.push(makeSuperBumper(320, 4440, 40, "#facc15"));
  staticBodies.push(makeSuperBumper(CENTER_X, 4520, 44, "#fde047"));
  staticBodies.push(makeSuperBumper(960, 4440, 40, "#facc15"));

  // Stage 5: Final Giant Diamond right above the Lucky Center Arena (y: 5150)
  spinners.push(makeDiamondSpinner(CENTER_X, 5200, 235, 0.034, "#06b6d4"));

  // =========================================================================
  // Stage 6: THE ICONIC LUCKY CENTER HOLE + LEFT/RIGHT RETURN LAUNCHERS!
  // =========================================================================
  const holeHalfW = 54; // 108px mouth — drop straight in ("슉!") to win!
  const holeLeftX = CENTER_X - holeHalfW;  // 586
  const holeRightX = CENTER_X + holeHalfW; // 694
  const holeMouthY = 6820;

  // Center goal vertical shaft down through finishY
  staticBodies.push(
    makeWallSegment(holeLeftX, holeMouthY, holeLeftX, finishY + 140, 22, "#f8fafc")
  );
  staticBodies.push(
    makeWallSegment(holeRightX, holeMouthY, holeRightX, finishY + 140, 22, "#f8fafc")
  );
  // Subtle outward flared rim lips on the center hole (like Image 2!)
  staticBodies.push(
    makeWallSegment(holeLeftX, holeMouthY, holeLeftX - 42, holeMouthY - 56, 18, "#94a3b8")
  );
  staticBodies.push(
    makeWallSegment(holeRightX, holeMouthY, holeRightX + 42, holeMouthY - 56, 18, "#94a3b8")
  );

  // LEFT RETURN TUNNEL & MISS-POCKET (x: 32..586)
  // Divider slab separating outer upward return tunnel (x: 32..210) from inner miss chamber (x: 265..586)
  staticBodies.push(makeWallSegment(235, 5880, 265, 7020, 32, "#475569"));
  // Top curved deflector ceiling over the left return tunnel — redirects launched marbles back toward center!
  staticBodies.push(makeWallSegment(WALL_LEFT, 5680, 215, 5480, 24, "#22d3ee"));
  // Sloped miss-pocket floor feeding marbles from the center rim straight to the outer left launcher!
  staticBodies.push(makeWallSegment(holeLeftX, 7040, 215, 7300, 24, "#64748b"));
  staticBodies.push(makeWallSegment(WALL_LEFT, 7310, 225, 7310, 24, "#64748b"));
  // Helper booster along the miss-floor pushing marbles cleanly toward the left launcher
  staticBodies.push(makeLauncher(420, 7150, 170, 20, -0.55, -13, -7, "#06b6d4"));
  // MAIN LEFT SUPER-LAUNCHER PAD: shoots missed marbles straight back UP the left outer tunnel!
  staticBodies.push(makeLauncher(132, 7280, 165, 24, 0, 1.8, -36, "#22d3ee"));
  // Mid-tunnel upward relay booster so marbles ALWAYS reach the top smoothly!
  staticBodies.push(makeLauncher(125, 6500, 34, 150, 0, 1.5, -28, "#38bdf8"));

  // RIGHT RETURN TUNNEL & MISS-POCKET (exact mirror, x: 694..1248)
  staticBodies.push(makeWallSegment(1045, 5880, 1015, 7020, 32, "#475569"));
  staticBodies.push(makeWallSegment(WALL_RIGHT, 5680, 1065, 5480, 24, "#22d3ee"));
  staticBodies.push(makeWallSegment(holeRightX, 7040, 1065, 7300, 24, "#64748b"));
  staticBodies.push(makeWallSegment(WALL_RIGHT, 7310, 1055, 7310, 24, "#64748b"));
  staticBodies.push(makeLauncher(860, 7150, 170, 20, 0.55, 13, -7, "#06b6d4"));
  staticBodies.push(makeLauncher(1148, 7280, 165, 24, 0, -1.8, -36, "#22d3ee"));
  staticBodies.push(makeLauncher(1155, 6500, 34, 150, 0, -1.5, -28, "#38bdf8"));

  // Light bouncy pegs above the hole so marbles scatter unpredictably on each drop!
  staticBodies.push(makePeg(455, 6280, 15, "#facc15"));
  staticBodies.push(makePeg(825, 6280, 15, "#facc15"));
  staticBodies.push(makePeg(CENTER_X, 6080, 16, "#22d3ee"));
  staticBodies.push(makePeg(520, 6540, 13, "#94a3b8"));
  staticBodies.push(makePeg(760, 6540, 13, "#94a3b8"));

  return { id: "lucky", worldHeight, finishY, gateBody, staticBodies, spinners };
}

/* ============================================================================
 * MAP 3: Super Bounce Chaos (Image 3 inspired!)
 * Entry paddles + Pegs -> Chevrons -> Twin Giant Diagonal Cyan Diamonds ->
 * Side detour -> GOLDEN SUPER-BOUNCE PYRAMID (4 -> 3 -> 2 -> 1) ->
 * Narrow Finish Chute guarded by 3 Golden Super-Bounce Rings!
 * ============================================================================ */
function buildSuperBounceCourse(): BuiltCourse {
  const finishY = 8150;
  const worldHeight = finishY + 340;
  const { walls, gateBody } = createBaseWalls(worldHeight);
  const staticBodies: Matter.Body[] = [...walls];
  const spinners: SpinnerDef[] = [];

  // Stage 1: Entry Mini-Paddles + V-Funnel + Dense Peg Field (y: 420..1450)
  for (let i = 0; i < 4; i++) {
    spinners.push(
      makeSpinner(340 + i * 200, 440, 105, 14, i % 2 === 0 ? 0.065 : -0.065, false, "#22d3ee")
    );
  }
  staticBodies.push(makeWallSegment(WALL_LEFT, 540, 500, 740, 20, "#22d3ee"));
  staticBodies.push(makeWallSegment(WALL_RIGHT, 540, 780, 740, 20, "#22d3ee"));
  addPegGrid(staticBodies, 880, 5, 115, 8, 7, 12, () => "#22d3ee");

  // Stage 2: Double Chevron V-Deflectors (Image 3 upper-mid, y: 1580..2350)
  for (const cy of [1720, 2120]) {
    staticBodies.push(makeWallSegment(CENTER_X, cy - 110, CENTER_X - 210, cy + 50, 20, "#94a3b8"));
    staticBodies.push(makeWallSegment(CENTER_X, cy - 110, CENTER_X + 210, cy + 50, 20, "#94a3b8"));
    staticBodies.push(makeWallSegment(WALL_LEFT, cy - 140, 240, cy - 10, 20, "#64748b"));
    staticBodies.push(makeWallSegment(WALL_RIGHT, cy - 140, 1040, cy - 10, 20, "#64748b"));
  }

  // Stage 3: Twin Giant Diagonal Cyan Diamonds Squeeze (Image 3 center, y: 2580..3560)
  spinners.push(makeDiamondSpinner(370, 2800, 290, 0.024, "#06b6d4"));
  spinners.push(makeDiamondSpinner(910, 3160, 290, -0.024, "#06b6d4"));
  spinners.push(makeSpinner(610, 3440, 145, 14, 0.068, false, "#22d3ee"));

  // Stage 4: Asymmetric Side Detour + Central Spinner Bar (y: 3680..4850)
  staticBodies.push(makeWallSegment(300, 3840, 620, 4240, 22, "#64748b"));
  staticBodies.push(makeWallSegment(300, 3840, 140, 4240, 22, "#64748b"));
  staticBodies.push(makeWallSegment(140, 4240, 620, 4240, 22, "#64748b"));

  staticBodies.push(makeWallSegment(980, 4120, 820, 4440, 22, "#64748b"));
  staticBodies.push(makeWallSegment(820, 4440, 980, 4740, 22, "#64748b"));
  spinners.push(makeSpinner(560, 4660, 250, 16, -0.056, false, "#22d3ee"));

  // Stage 5: THE GOLDEN SUPER-BOUNCE PYRAMID (4 -> 3 -> 2 -> 1! Image 3 bottom!)
  // Row 1: 4 rings
  for (let i = 0; i < 4; i++) {
    staticBodies.push(makeSuperBumper(250 + i * 260, 5220, 42, "#facc15"));
  }
  // Row 2: 3 rings
  for (let i = 0; i < 3; i++) {
    staticBodies.push(makeSuperBumper(380 + i * 260, 5600, 44, "#fde047"));
  }
  // Row 3: 2 rings
  staticBodies.push(makeSuperBumper(495, 5980, 46, "#facc15"));
  staticBodies.push(makeSuperBumper(785, 5980, 46, "#facc15"));
  // Row 4: 1 GIANT Golden Ring right in the center!
  staticBodies.push(makeSuperBumper(CENTER_X, 6380, 58, "#fde047"));

  // Side helper flippers right before the final chamber (like Image 3!)
  spinners.push(makeSpinner(240, 6780, 210, 15, 0.048, false, "#22d3ee"));
  spinners.push(makeSpinner(1040, 6780, 210, 15, -0.048, false, "#22d3ee"));

  // Stage 6: Narrow Single-Marble Finish Chute guarded by 3 Golden Super-Bounce Rings!
  addNarrowFinishChute(staticBodies, spinners, 7000, 7560, finishY, "superRings");

  return { id: "superbounce", worldHeight, finishY, gateBody, staticBodies, spinners };
}

/* ============================================================================
 * MAP 4: Spiral Spinners (Upgraded with Golden Super-Bounce Pit + Narrow Finish!)
 * ============================================================================ */
function buildSpiralCourse(): BuiltCourse {
  const finishY = 8250;
  const worldHeight = finishY + 340;
  const { walls, gateBody } = createBaseWalls(worldHeight);
  const staticBodies: Matter.Body[] = [...walls];
  const spinners: SpinnerDef[] = [];

  // Stage 1: Triple Entry Spinners
  spinners.push(makeSpinner(290, 520, 250, 18, 0.052, true, "#38bdf8"));
  spinners.push(makeSpinner(CENTER_X, 620, 270, 18, -0.056, true, "#818cf8"));
  spinners.push(makeSpinner(990, 520, 250, 18, 0.052, true, "#38bdf8"));

  // Stage 2: Diamond Split + Outer Spinners
  staticBodies.push(makeRamp(510, 1000, 280, 22, -0.5, "#6366f1"));
  staticBodies.push(makeRamp(770, 1000, 280, 22, 0.5, "#6366f1"));
  spinners.push(makeSpinner(260, 1280, 260, 18, -0.06, false, "#f472b6"));
  spinners.push(makeSpinner(1020, 1280, 260, 18, 0.06, false, "#f472b6"));
  staticBodies.push(makeSuperBumper(CENTER_X, 1300, 46, "#facc15"));
  staticBodies.push(makeRamp(250, 1580, 430, 22, 0.34, "#475569"));
  staticBodies.push(makeRamp(1030, 1580, 430, 22, -0.34, "#475569"));

  // Stage 3: Spinner Vortex Wave 1
  const wave1 = [
    { x: 420, y: 1920, speed: 0.055, cross: true, color: "#34d399" },
    { x: 860, y: 1920, speed: -0.055, cross: true, color: "#34d399" },
    { x: CENTER_X, y: 2240, speed: 0.066, cross: false, color: "#fbbf24" },
    { x: 310, y: 2540, speed: -0.058, cross: true, color: "#818cf8" },
    { x: 970, y: 2540, speed: 0.058, cross: true, color: "#818cf8" },
    { x: CENTER_X, y: 2880, speed: -0.062, cross: true, color: "#f43f5e" },
  ];
  for (const s of wave1) {
    spinners.push(makeSpinner(s.x, s.y, 285, 19, s.speed, s.cross, s.color));
  }

  // Stage 4: Zigzag Chutes + Side Kickers
  staticBodies.push(makeRamp(400, 3260, 740, 22, 0.24, "#475569"));
  staticBodies.push(makeSuperBumper(1060, 3400, 42, "#facc15"));
  staticBodies.push(makeRamp(880, 3660, 740, 22, -0.24, "#475569"));
  staticBodies.push(makeSuperBumper(220, 3800, 42, "#facc15"));
  staticBodies.push(makeRamp(400, 4060, 740, 22, 0.24, "#475569"));

  // Stage 5: Spinner Vortex Wave 2
  const wave2 = [
    { x: 350, y: 4480, speed: 0.058, cross: true, color: "#38bdf8" },
    { x: 930, y: 4480, speed: -0.058, cross: true, color: "#38bdf8" },
    { x: CENTER_X, y: 4820, speed: -0.068, cross: true, color: "#f59e0b" },
    { x: 270, y: 5140, speed: 0.06, cross: false, color: "#34d399" },
    { x: CENTER_X, y: 5220, speed: 0.055, cross: true, color: "#a855f7" },
    { x: 1010, y: 5140, speed: -0.06, cross: false, color: "#34d399" },
  ];
  for (const s of wave2) {
    spinners.push(makeSpinner(s.x, s.y, 275, 19, s.speed, s.cross, s.color));
  }

  // Stage 6: Golden Super-Bounce Chaos Pit
  staticBodies.push(makeSuperBumper(320, 5780, 44, "#facc15"));
  staticBodies.push(makeSuperBumper(CENTER_X, 5880, 50, "#fde047"));
  staticBodies.push(makeSuperBumper(960, 5780, 44, "#facc15"));
  staticBodies.push(makeSuperBumper(450, 6240, 42, "#facc15"));
  staticBodies.push(makeSuperBumper(830, 6240, 42, "#facc15"));

  // Stage 7: Pre-Finish Dual Spinners + Narrow Comeback Chute with Cyan Sweeper!
  spinners.push(makeSpinner(380, 6720, 260, 18, -0.058, false, "#22d3ee"));
  spinners.push(makeSpinner(900, 6720, 260, 18, 0.058, false, "#22d3ee"));
  addNarrowFinishChute(staticBodies, spinners, 7080, 7640, finishY, "sweeper");

  return { id: "spiral", worldHeight, finishY, gateBody, staticBodies, spinners };
}
