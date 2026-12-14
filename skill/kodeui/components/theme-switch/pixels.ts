/*
 * Theme Switch pixels: a moon and a sun drawn on a 17 x 17 grid, and the flight between them.
 * Every pixel of the moon breaks away, drifts through a loose cloud and lands as a pixel of the
 * sun. The moon has more pixels than the sun, so the spare ones fade out on the way.
 * Canvas 2D, no React. The paths are seeded, so they are the same on every load.
 */

/** Pixels across the grid. Coordinates run from -8 to 8, with 0 in the middle of the knob. */
export const GRID = 17;

// '#' lit, '+' a small star, 'o' the arms of the big star, ':' the moon's dark side, '-' a sun ray
const STRENGTH: Record<string, number> = { '#': 1, '-': 0.73, '+': 0.57, o: 0.45, ':': 0.25 };

const MOON = [
  '...........+...o.',
  '..............o#o',
  '......##:.:....o.',
  '....###:.:.:.....',
  '...####.:.:.:....',
  '...####:.:.:.:..+',
  '..#####.:.:.:.:..',
  '..#####:.:.:.:...',
  '..######:.:.:.:..',
  '..######.:.:.:...',
  '..########:.:##..',
  '...###########...',
  '...###########...',
  '....#########....',
  '......#####......',
  '.................',
  '.................',
];

const SUN = [
  '........-........',
  '........-........',
  '........-........',
  '...-.........-...',
  '....-.......-....',
  '......#####......',
  '.....#######.....',
  '.....#######.....',
  '---..#######..---',
  '.....#######.....',
  '.....#######.....',
  '......#####......',
  '....-.......-....',
  '...-.........-...',
  '........-........',
  '........-........',
  '........-........',
];

interface Dot { x: number; y: number; a: number }

/** One pixel's whole journey. Positions are in grid steps, the rest are fractions from 0 to 1. */
interface Flight {
  moon: Dot;
  sun: Dot;
  /** its place in the cloud half way */
  cloudX: number; cloudY: number;
  /** it leaves the moon here and lands in the sun here (progress of the switch) */
  leave: number; land: number;
  /** the daylight at which it turns from light ink to dark ink */
  turn: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smoothstep = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

function read(rows: string[]): Dot[] {
  const dots: Dot[] = [];
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const a = STRENGTH[row.charAt(i)];
      if (a) dots.push({ x: i - 8, y: j - 8, a });
    }
  });
  return dots;
}

/** A small seeded random generator (mulberry32). */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function plan(): Flight[] {
  const rand = seeded(17);
  const suns = read(SUN);
  // the lit part of the moon becomes the sun; its dark side and the stars are the spare pixels
  const moons = read(MOON)
    .map((dot) => ({ dot, order: rand() + (dot.a === 1 ? 0 : 1) }))
    .sort((p, q) => p.order - q.order)
    .map((p) => p.dot);

  return moons.map((moon, i) => {
    const near = suns[Math.floor(rand() * suns.length)]!;
    const sun = suns[i] ?? { x: near.x, y: near.y, a: 0 };
    const angle = rand() * Math.PI * 2;
    const far = 12 * Math.pow(rand(), 0.6);
    return {
      moon,
      sun,
      cloudX: Math.cos(angle) * far,
      cloudY: Math.sin(angle) * far,
      // the side the knob is heading for goes first, the trailing edge holds on the longest
      leave: 0.02 + 0.22 * clamp01((6 - moon.x) / 12) + 0.05 * rand(),
      land: 0.86 + 0.14 * rand(),
      turn: 0.36 + 0.28 * rand(),
    };
  });
}

let flights: Flight[] | null = null;

export interface PixelFrame {
  /** 0 = moon, 1 = sun */
  progress: number;
  /** how light the knob is, 0 to 1 */
  daylight: number;
  /** ink for a dark knob and for a light knob */
  nightInk: string;
  dayInk: string;
  /** one grid step in canvas pixels, before snapping to whole ones */
  step: number;
  /** no flight: the moon fades out while the sun fades in */
  plain?: boolean;
}

/** Draw one frame of the icon in the middle of the canvas. */
export function drawPixels(ctx: CanvasRenderingContext2D, width: number, height: number, f: PixelFrame): void {
  flights ??= plan();
  // whole pixels keep the squares crisp; below 5 the hairline between them would eat the icon
  const step = Math.max(1, Math.round(f.step));
  const gap = step >= 5 ? Math.max(1, Math.round(step * 0.13)) : 0;
  const side = step - gap;
  const left = Math.round(width / 2 - step * (GRID / 2) + gap / 2);
  const top = Math.round(height / 2 - step * (GRID / 2) + gap / 2);

  ctx.clearRect(0, 0, width, height);
  // night ink first, then day ink: each pixel swaps from one to the other at its own moment,
  // so the cloud never turns the same grey as the knob all at once
  for (const day of [false, true]) {
    ctx.fillStyle = day ? f.dayInk : f.nightInk;
    for (const p of flights) {
      const turned = smoothstep((f.daylight - p.turn) / 0.14 + 0.5);
      const ink = day ? turned : 1 - turned;
      if (ink <= 0.01) continue;

      if (f.plain) {
        square(ctx, left, top, step, side, p.moon.x, p.moon.y, p.moon.a * (1 - f.daylight) * ink);
        square(ctx, left, top, step, side, p.sun.x, p.sun.y, p.sun.a * f.daylight * ink);
        continue;
      }
      // out of the moon quickly, a slow drift in the cloud, then into the sun
      const t = clamp01((f.progress - p.leave) / (p.land - p.leave));
      const out = smoothstep(t / 0.42);
      const into = smoothstep((t - 0.46) / 0.54);
      const drift = (0.82 + 0.3 * t) * out * (1 - into);
      const x = p.moon.x * (1 - out) + p.cloudX * drift + p.sun.x * out * into;
      const y = p.moon.y * (1 - out) + p.cloudY * drift + p.sun.y * out * into;
      const a = p.moon.a + (p.sun.a - p.moon.a) * smoothstep((t - 0.3) / 0.4);
      square(ctx, left, top, step, side, x, y, a * ink);
    }
  }
  ctx.globalAlpha = 1;
}

function square(
  ctx: CanvasRenderingContext2D, left: number, top: number, step: number, side: number, x: number, y: number, alpha: number,
) {
  if (alpha <= 0.01) return;
  ctx.globalAlpha = alpha > 1 ? 1 : alpha;
  ctx.fillRect(left + (x + 8) * step, top + (y + 8) * step, side, side);
}
