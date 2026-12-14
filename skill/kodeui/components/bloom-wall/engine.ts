/*
 * Bloom Wall engine. No React in here: give it a <canvas> and call setActive().
 *
 * What it draws, in order:
 *   1. The canvas is cut into 58 px cells, packed into 4x4, 3x3, 2x2 and 1x1 tiles
 *      (big tiles stay away from the calm centre where a headline usually sits).
 *   2. Each tile gets one of 16 nature icons and one palette, never the same as a neighbour.
 *   3. setActive(true): a night backdrop opens in a soft ring from the origin (0.85 s),
 *      tiles pop in by distance, and every tile wakes and sleeps on its own slow wave.
 *      Every couple of seconds a tile near a corner swells and the grid flexes around it.
 *   4. setActive(false): the ring folds back into the origin. About a quarter of the
 *      tiles stay behind, flicker and go out with a small four-point sparkle.
 *
 * One requestAnimationFrame loop, Canvas 2D only. The loop sleeps when idle or when
 * the tab is hidden, honours prefers-reduced-motion, and lowers its own resolution
 * (then drops the soft washes) if frames get slow.
 *
 * Everything that decides where things go and how they move is a pure function,
 * exported so scripts/parity.ts can test it.
 */
import { ICONS, ICON_FAMILY, ICON_KINDS, type IconDraw, type IconKind } from './icons';
import {
  TAU, clamp, clamp01, createTinter, easeInOutCubic, easeInOutQuart, easeOutCubic, hashA, hashB, hexRGB,
  smoothstep, smootherstep, type Tinter,
} from './paint';
import { NATURE_PALETTES, SLEEP_GREY, type Palette, type RGB } from './palettes';

export { NATURE_PALETTES, SLEEP_GREY };
export type { Palette };

// ------------------------------------------------------------------ numbers
export const CELL_PX = 58;              // grid pitch in CSS px
export const SWELL_PX = 28;             // px a swelling tile gains
export const SWELL_SECONDS = 2.05;      // one swell, in and out
export const RING_SECONDS = 0.85;       // the ring reaches the far corner
export const RING_SECONDS_AGAIN = 0.588; // the ring when you come back mid-fold
export const POP_SECONDS = 0.42;        // one tile popping in
export const POP_SPREAD = 0.42;         // extra pop delay at the far corner
export const FOLD_SECONDS = 2.45;       // the ring folding back in
const SWELL_SPOTS: ReadonlyArray<readonly [number, number]> = [
  [0.16, 0.82], [0.84, 0.18], [0.84, 0.82], [0.16, 0.18], [0.14, 0.52], [0.86, 0.52],
];

// ------------------------------------------------------------ time curves
/** How bright an icon's own shimmer is right now, 0..1. */
export function shimmerAt(time: number, phase: number, reduced: boolean): number {
  if (reduced) return 0.45 + 0.12 * Math.sin(phase);
  const quick = 0.5 + 0.5 * Math.sin(time * 3.55 + phase);
  return clamp01(0.68 * quick * quick + 0.32 * (0.5 + 0.5 * Math.sin(time * 1.15 - phase * 0.7)));
}

/** How awake a tile is, 0..1: two slow waves with a seeded speed. */
export function wakeAt(time: number, seed: number, reduced: boolean): number {
  const d = hashA(seed);
  const rate = 0.31 + 0.21 * d;
  const t = reduced ? 0 : time;
  const wave = Math.sin(t * rate + seed + hashA(seed + 17.31) * TAU) + 0.22 * Math.sin(t * (rate * 1.73 + 0.05) + d * TAU);
  return smoothstep(-0.42, 0.52, wave / 1.22);
}

/** 1 inside an oval around where a headline sits, 0 outside. Keeps the middle quiet. */
export function calmAt(x: number, y: number): number {
  const a = (x - 0.5) / 0.36;
  const b = (y - 0.42) / 0.27;
  const v = clamp01((Math.sqrt(a * a + b * b) - 0.55) / 0.7);
  return 1 - v * v * (3 - 2 * v);
}

/** A swell: ease in over 70 % of a second, hold, ease out. */
export function swellEnvelope(t: number, dur: number = SWELL_SECONDS): number {
  if (t <= 0 || t >= dur || dur <= 0) return 0;
  const unit = dur / 2.05;
  const rise = 0.7 * unit;
  const hold = 1.15 * unit;
  if (t < rise) return easeInOutQuart(t / rise);
  if (t <= hold) return 1;
  return 1 - easeInOutQuart((t - hold) / (dur - hold));
}

/** The opening ring: how uncovered a point at normalised distance d is after `elapsed` seconds. */
export function ringCover(d: number, elapsed: number, dur: number = RING_SECONDS): number {
  if (elapsed <= 0 || dur <= 0) return 0;
  if (elapsed >= dur) return 1;
  return smootherstep((easeOutCubic(elapsed / dur) * 1.42 - clamp01(d)) / 0.42);
}

/** The closing ring: the far edge goes first, the area by the origin last. */
export function foldCover(d: number, elapsed: number): number {
  if (elapsed <= 0) return 1;
  if (elapsed >= FOLD_SECONDS) return 0;
  const lead = (1 - d) * 0.16;
  return 1 - smootherstep((clamp01(elapsed / FOLD_SECONDS) - lead) / Math.max(0.05, 0.9 - d * 0.32 - lead));
}

/** Reduced motion: a plain 0.45 s fade. */
export const quietFade = (from: number, t: number) => (from <= 0 ? 0 : Math.max(0, from * (1 - smootherstep(t / 0.45))));

/** Read a 33-step snapshot at distance d, with linear blending. */
export function readTable(table: ArrayLike<number>, d: number): number {
  const x = clamp(d, 0, 1) * 32;
  const i = Math.floor(x);
  const f = x - i;
  return table[i]! * (1 - f) + table[Math.min(32, i + 1)]! * f;
}

// ------------------------------------------------------------------ layout
export interface Block { col: number; row: number; span: number }
export interface Tile extends Block {
  id: number;
  /** index into ICON_KINDS */
  kind: number;
  /** index into the palettes */
  palette: number;
  /** icon animation phase, radians */
  phase: number;
  /** seed of the wake wave */
  wakeSeed: number;
  /** tiny extra pop-in delay, s */
  delay: number;
  /** how long a straggler survives the fold, s */
  life: number;
  /** tie-break when picking stragglers */
  rank: number;
}
export interface GridLine { edge: number; start: number; end: number }
export interface Layout {
  cols: number; rows: number; cell: number;
  /** top-left of the grid in CSS px (centred, overflowing a little on both sides) */
  ox: number; oy: number;
  tiles: Tile[];
  swellTiles: Block[];
  vLines: GridLine[];
  hLines: GridLine[];
  dots: { col: number; row: number }[];
}

/** Packs a cols x rows grid into square tiles. Same size in = same wall out. */
export function packCells(cols: number, rows: number, w: number, h: number): Block[] {
  const taken = new Uint8Array(cols * rows);
  const blocks: Block[] = [];
  const free = (c: number, r: number, sw: number, sh: number) => {
    if (c < 0 || r < 0 || c + sw > cols || r + sh > rows) return false;
    for (let y = r; y < r + sh; y++) for (let x = c; x < c + sw; x++) if (taken[y * cols + x] !== 0) return false;
    return true;
  };
  const put = (c: number, r: number, s: number) => {
    blocks.push({ col: c, row: r, span: s });
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) taken[(r + y) * cols + (c + x)] = s;
  };
  const large = w >= 1200 && h >= 750;
  const medium = w >= 640 && h >= 420;

  // 4x4: two on a large canvas, one on a medium one, never in the calm centre
  const want4 = large ? 2 : medium && cols >= 10 && rows >= 8 ? 1 : 0;
  const placed4: [number, number][] = [];
  if (want4 > 0 && cols >= 6 && rows >= 5) {
    const cMin = cols >= 10 ? 1 : 0, cMax = cols >= 10 ? cols - 5 : cols - 4;
    const rMin = rows >= 8 ? 1 : 0, rMax = rows >= 8 ? rows - 5 : rows - 4;
    const spots: { c: number; r: number; score: number }[] = [];
    for (let c = cMin; c <= cMax; c++) {
      for (let r = rMin; r <= rMax; r++) {
        if (calmAt((c + 2) / cols, (r + 2) / rows) > 0.28) continue;
        spots.push({ c, r, score: Math.abs((c + 2) / cols - 0.5) * 0.6 + hashB(c * 41 + r * 23 + cols * 5 + rows * 11 + 211) });
      }
    }
    spots.sort((a, b) => b.score - a.score);
    for (const s of spots) {
      const apart = placed4.every(([pc, pr]) => Math.max(Math.abs(s.c - pc), Math.abs(s.r - pr)) >= 7);
      if (apart && free(s.c, s.r, 4, 4)) {
        put(s.c, s.r, 4);
        placed4.push([s.c, s.r]);
        if (placed4.length >= want4) break;
      }
    }
  }

  // 3x3, at least one cell clear of any other big tile
  const want3 = large ? 6 : medium ? 3 : cols >= 7 && rows >= 7 ? 2 : 1;
  {
    const cMin = cols >= 10 ? 1 : 0, cMax = Math.max(cMin, cols >= 10 ? cols - 4 : cols - 3);
    const rMin = rows >= 8 ? 1 : 0, rMax = Math.max(rMin, rows >= 8 ? rows - 4 : rows - 3);
    const spots: { c: number; r: number; score: number }[] = [];
    for (let c = cMin; c <= cMax; c++) {
      for (let r = rMin; r <= rMax; r++) {
        if (calmAt((c + 1.5) / cols, (r + 1.5) / rows) > 0.32) continue;
        spots.push({ c, r, score: hashB(c * 31 + r * 17 + cols * 7 + rows * 13 + 101) });
      }
    }
    spots.sort((a, b) => b.score - a.score);
    const crowded = (c: number, r: number, s: number, pad: number) => {
      const x0 = Math.max(0, c - pad), x1 = Math.min(cols - 1, c + s - 1 + pad);
      const y0 = Math.max(0, r - pad), y1 = Math.min(rows - 1, r + s - 1 + pad);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (taken[y * cols + x]! >= 3) return true;
      return false;
    };
    let count = 0;
    for (const s of spots) {
      if (free(s.c, s.r, 3, 3) && !crowded(s.c, s.r, 3, 1)) {
        put(s.c, s.r, 3);
        if (++count >= want3) break;
      }
    }
  }

  // keep about 12 % of cells (in 3x3 groups) as singles, so 2x2s don't take everything
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (taken[r * cols + c] === 0 && hashB(Math.floor(c / 3) * 17 + Math.floor(r / 3) * 31 + cols * 3 + 7) < 0.12) taken[r * cols + c] = 1;
    }
  }

  // 2x2 on a loose checkerboard, 17.5 % of the area
  {
    const spots: { c: number; r: number; tier: number; score: number }[] = [];
    for (let r = 0; r <= rows - 2; r++) {
      for (let c = 0; c <= cols - 2; c++) {
        if (!free(c, r, 2, 2)) continue;
        const tier = (c + Math.floor(r / 8)) % 2 === 0 && (r + Math.floor(c / 8)) % 2 === 0 ? 0 : 1;
        spots.push({ c, r, tier, score: hashB(c * 29 + r * 43 + cols * 11 + 59) });
      }
    }
    spots.sort((a, b) => a.tier - b.tier || b.score - a.score);
    const quota = Math.round(cols * rows * 0.175);
    let count = 0;
    for (const s of spots) {
      if (count >= quota) break;
      if (free(s.c, s.r, 2, 2)) { put(s.c, s.r, 2); count++; }
    }
  }

  // the rest are singles
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (taken[r * cols + c]! <= 1) put(c, r, 1);
  return blocks;
}

/** The tiles that swell: the small tile nearest each anchor, away from the edge and the calm centre. */
export function pickSwellTiles(cols: number, rows: number, tiles: readonly Block[], owner: ArrayLike<number>): Block[] {
  const mx = cols >= 8 ? 2 : cols >= 5 ? 1 : 0;
  const my = rows >= 8 ? 2 : rows >= 5 ? 1 : 0;
  const picked: Block[] = [];
  for (const [fx, fy] of SWELL_SPOTS) {
    const tc = clamp(Math.round(fx * (cols - 1)), mx, cols - 1 - mx);
    const tr = clamp(Math.round(fy * (rows - 1)), my, rows - 1 - my);
    let best: Block | null = null;
    let bestD = Infinity;
    for (const t of tiles) {
      if (t.span > 2) continue;
      if (t.col < mx || t.row < my || t.col + t.span > cols - mx || t.row + t.span > rows - my) continue;
      if (calmAt((t.col + t.span * 0.5) / cols, (t.row + t.span * 0.5) / rows) > 0.35) continue;
      const d = Math.hypot(t.col + t.span * 0.5 - tc, t.row + t.span * 0.5 - tr);
      if (d < bestD) { bestD = d; best = t; }
    }
    if (!best) {
      const id = owner[tr * cols + tc]!;
      if (id >= 0 && tiles[id]!.span <= 2) best = tiles[id]!;
    }
    const b = best;
    if (b && !picked.some((p) => p.col === b.col && p.row === b.row)) picked.push({ col: b.col, row: b.row, span: b.span });
  }
  return picked;
}

/** The whole wall for a canvas of width x height CSS px. */
export function buildLayout(width: number, height: number, paletteCount = NATURE_PALETTES.length): Layout {
  const w = Math.max(240, width), h = Math.max(200, height);
  const cols = Math.max(4, Math.ceil(w / CELL_PX));
  const rows = Math.max(4, Math.ceil(h / CELL_PX));
  const ox = Math.floor((w - cols * CELL_PX) / 2);
  const oy = Math.floor((h - rows * CELL_PX) / 2);
  const blocks = packCells(cols, rows, w, h);
  const owner: number[] = new Array(cols * rows).fill(-1);
  const tiles: Tile[] = [];
  const touching = (c: number, r: number, s: number) => {
    const ids: number[] = [];
    const add = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return;
      const id = owner[y * cols + x]!;
      if (id >= 0 && !ids.includes(id)) ids.push(id);
    };
    for (let i = -1; i <= s; i++) { add(c + i, r - 1); add(c + i, r + s); }
    for (let i = 0; i < s; i++) { add(c - 1, r + i); add(c + s, r + i); }
    return ids;
  };
  const firstOpen = (count: number, start: number, step: number, used: (k: number) => boolean) => {
    for (let i = 0; i < count; i++) {
      const k = (start + i * step) % count;
      if (!used(k)) return k;
    }
    return start;
  };
  const kinds = ICON_KINDS.length;
  for (const b of blocks) {
    const { col, row, span } = b;
    const id = tiles.length;
    const seed = col * 19 + row * 37 + cols * 7 + rows * 13 + span * 5;
    const near = touching(col, row, span);
    const kind = firstOpen(kinds, Math.floor(hashB(seed + 3) * kinds), 5, (k) => near.some((n) => tiles[n]!.kind === k));
    const palette = firstOpen(paletteCount, Math.floor(hashB(seed + 9) * paletteCount), 1, (k) => near.some((n) => tiles[n]!.palette === k));
    tiles.push({
      id, col, row, span, kind, palette,
      phase: hashB(seed + 67) * TAU,
      wakeSeed: id * 1.618 + hashB(seed + 79) * 3.7,
      delay: hashB(seed + 53) * 0.05,
      life: 2.15 + hashB(seed + 97) * 1.15,
      rank: hashB(seed + 41),
    });
    for (let y = 0; y < span; y++) for (let x = 0; x < span; x++) owner[(row + y) * cols + (col + x)] = id;
  }

  // hairlines only where two different tiles meet
  const vLines: GridLine[] = [];
  for (let c = 1; c < cols; c++) {
    let from = -1;
    for (let r = 0; r <= rows; r++) {
      const split = r < rows && owner[r * cols + c - 1] !== owner[r * cols + c];
      if (split && from < 0) from = r;
      if (!split && from >= 0) { vLines.push({ edge: c, start: from, end: r }); from = -1; }
    }
  }
  const hLines: GridLine[] = [];
  for (let r = 1; r < rows; r++) {
    let from = -1;
    for (let c = 0; c <= cols; c++) {
      const split = c < cols && owner[(r - 1) * cols + c] !== owner[r * cols + c];
      if (split && from < 0) from = c;
      if (!split && from >= 0) { hLines.push({ edge: r, start: from, end: c }); from = -1; }
    }
  }
  // a 2 px dot where a horizontal line crosses or meets a vertical one
  const dots: { col: number; row: number }[] = [];
  for (let c = 1; c < cols; c++) {
    for (let r = 1; r < rows; r++) {
      const a = owner[(r - 1) * cols + c - 1], b = owner[(r - 1) * cols + c];
      const e = owner[r * cols + c - 1], f = owner[r * cols + c];
      if (a === b && a === e && a === f) continue;
      const across = a !== e || b !== f;
      if ((a === b && e === f) || !across) continue;
      dots.push({ col: c, row: r });
    }
  }
  return { cols, rows, cell: CELL_PX, ox, oy, tiles, swellTiles: pickSwellTiles(cols, rows, tiles, owner), vLines, hLines, dots };
}

// --------------------------------------------------------- the flexing grid
export interface Swell { col: number; row: number; span: number; start: number; dur: number; amount: number }

/** Which swells are running at `time` (s since the wall opened). */
export function swellsAt(layout: Layout, time: number): Swell[] {
  const list = layout.swellTiles;
  if (list.length === 0 || time < 0.35) return [];
  const period = layout.cols >= 14 && layout.rows >= 12 ? 1.85 : 2.25;
  const since = time - 0.35;
  const last = Math.floor(since / period);
  const out: Swell[] = [];
  for (let i = Math.max(0, Math.floor((since - SWELL_SECONDS) / period) + 1); i <= last; i++) {
    const start = 0.35 + i * period;
    const age = time - start;
    if (age <= 0 || age >= SWELL_SECONDS) continue;
    const t = list[i % list.length]!;
    if (out.some((o) => Math.abs(o.col - t.col) <= 5 && Math.abs(o.row - t.row) <= 5)) continue;
    out.push({ col: t.col, row: t.row, span: t.span, start, dur: SWELL_SECONDS, amount: SWELL_PX });
  }
  return out;
}

/** Grow a band of rows or columns; the neighbours give the space back, so the total never changes. */
export function flexBands(deltas: number[], start: number, span: number, amount: number, env: number, envLag: number): void {
  const n = deltas.length;
  if (start < 0 || start + span > n || span <= 0 || amount <= 0 || env <= 0) return;
  const near: number[] = [];
  if (start - 1 >= 0) near.push(start - 1);
  if (start + span < n) near.push(start + span);
  if (near.length === 0) return;
  const far: number[] = [];
  if (start - 2 >= 0) far.push(start - 2);
  if (start + span + 1 < n) far.push(start + span + 1);
  const grow = (amount * env) / span;
  const farGive = far.length > 0 ? -0.15 * amount * envLag : 0;
  const nearGive = -(amount * env + farGive * far.length) / near.length;
  for (let i = 0; i < span; i++) deltas[start + i]! += grow;
  for (const i of near) deltas[i]! += nearGive;
  for (const i of far) deltas[i]! += farGive;
}

/** Pixel edges of n bands of `size` px starting at `start`, each nudged by its delta. */
export function bandEdges(n: number, start: number, size: number, deltas: ArrayLike<number>): number[] {
  const edges: number[] = new Array(n + 1);
  edges[0] = start;
  let at = start;
  for (let i = 0; i < n; i++) {
    at += size + (deltas[i] || 0);
    edges[i + 1] = Math.round(at);
  }
  return edges;
}

/**
 * The tiles that stay behind during the fold: 26 % of each region of a 4 x 3 grid,
 * small tiles first, then line icons, then the ones that are awake.
 */
export function pickStragglers(layout: Layout, wakeById: ArrayLike<number>): Set<number> {
  const regions: Tile[][] = Array.from({ length: 12 }, () => []);
  for (const t of layout.tiles) {
    const ry = clamp(Math.floor(((t.row + t.span * 0.5) / layout.rows) * 3), 0, 2);
    const rx = clamp(Math.floor(((t.col + t.span * 0.5) / layout.cols) * 4), 0, 3);
    regions[ry * 4 + rx]!.push(t);
  }
  const keep = new Set<number>();
  for (const group of regions) {
    if (group.length === 0) continue;
    group.sort((a, b) => {
      const sa = a.span <= 2 ? 0 : 1, sb = b.span <= 2 ? 0 : 1;
      if (sa !== sb) return sa - sb;
      const fa = ICON_FAMILY[ICON_KINDS[a.kind]!], fb = ICON_FAMILY[ICON_KINDS[b.kind]!];
      if (fa !== fb) return fa - fb;
      const wa = (wakeById[a.id] || 0) > 0.25 ? 0 : 1, wb = (wakeById[b.id] || 0) > 0.25 ? 0 : 1;
      return wa - wb || a.rank - b.rank;
    });
    const n = Math.max(1, Math.round(group.length * 0.26));
    for (let i = 0; i < n && i < group.length; i++) keep.add(group[i]!.id);
  }
  return keep;
}

// ------------------------------------------------------ per tile transitions
export interface TileMotion {
  alpha: number;
  scale: number;
  /** s since the pop-in started */
  inT: number;
  inFromAlpha: number;
  inFromScale: number;
  /** s since the fold started */
  outT: number;
  outFromAlpha: number;
  /** stays behind during the fold */
  linger: boolean;
  /** strength of the sparkle, 0..1 */
  sparkle: number;
  /** a lingering tile is kept at least this awake */
  wakeFloor: number;
}
export const restingMotion = (v = 0): TileMotion => ({
  alpha: v, scale: v > 0 ? 1 : 0.86,
  inT: 0, inFromAlpha: v, inFromScale: v > 0 ? 1 : 0.86,
  outT: 0, outFromAlpha: v,
  linger: false, sparkle: 0, wakeFloor: 0,
});

/** Advance a pop-in by dt. */
export function popIn(m: TileMotion, dt: number, dur: number, delay: number): void {
  m.inT += dt;
  const t = m.inT - delay;
  if (t <= 0) { m.alpha = m.inFromAlpha; m.scale = m.inFromScale; return; }
  const e = easeOutCubic(t / Math.max(0.01, dur));
  m.alpha = m.inFromAlpha + (1 - m.inFromAlpha) * e;
  m.scale = m.inFromScale + (1 - m.inFromScale) * e;
}

/** Where a tile is in the fold, from m.outT. `time` drives the straggler flicker. */
export function foldOut(m: TileMotion, tile: Tile, d: number, time: number, reduced: boolean): void {
  if (reduced) { m.alpha = quietFade(m.outFromAlpha, m.outT); m.scale = 1; m.sparkle = 0; m.wakeFloor = 0; return; }
  if (m.linger) {
    const t = m.outT, life = tile.life, from = m.outFromAlpha;
    if (from <= 0 || t >= life) { m.alpha = 0; m.scale = 0.78; m.sparkle = 0; m.wakeFloor = 0; return; }
    const hold = (1 - clamp01(d)) * 0.42; // tiles near the origin hold a little longer
    if (t <= hold) { m.alpha = from; m.scale = 1; m.sparkle = 0; m.wakeFloor = 0.738; return; }
    const p = clamp01((t - hold) / Math.max(0.25, life - hold));
    const flicker = 0.68 + 0.32 * (0.5 + 0.5 * Math.sin(time * 7.5 + tile.phase * 3.7));
    const a = clamp01(from * Math.pow(1 - Math.pow(p, 2.4), 1.2) * flicker);
    m.alpha = a;
    m.scale = 1 - 0.22 * easeInOutCubic(p);
    m.sparkle = a * smootherstep((p - 0.06) / 0.24) * (1 - smootherstep((p - 0.78) / 0.22));
    m.wakeFloor = 0.9 * (0.82 + 0.18 * smootherstep(p / 0.2));
    return;
  }
  let k = m.outT;
  if (k <= 0) k = 1;
  else {
    const wait = (1 - clamp01(d)) * 0.85;
    k = k <= wait ? 1 : 1 - easeInOutCubic((k - wait) / 0.85);
  }
  m.alpha = m.outFromAlpha * k;
  m.scale = 1 - 0.1 * (1 - k);
  m.sparkle = 0;
  m.wakeFloor = 0;
}

// ---------------------------------------------------------------- the look
export interface BloomTheme {
  /** the night backdrop: a diagonal of three close colours */
  backdrop: [string, string, string];
  /** "r, g, b" of the faint light behind the centre */
  glow: string;
  /** "r, g, b" of the vignette */
  vignette: string;
  /** "r, g, b" of the hairlines and junction dots (a moss tone) */
  ink: string;
}
export const NIGHT_THEME: BloomTheme = {
  backdrop: ['#060c09', '#0c120f', '#070d0a'],
  glow: '232, 241, 235',
  vignette: '0, 0, 0',
  ink: '168, 204, 180',
};

/** The four-point sparkle a straggler leaves as it goes out. */
function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rgb: RGB, alpha: number, phase: number) {
  alpha = clamp01(alpha);
  if (alpha <= 0.02) return;
  const sx = x + size * 0.24 * Math.cos(phase * 1.7);
  const sy = y + size * 0.24 * Math.sin(phase * 1.7);
  const R = clamp(size * 0.32, 10, 20);
  const glowR = size * 0.58;
  const [r, g, b] = rgb;
  ctx.save();
  let fill = ctx.createRadialGradient(x, y, 0, x, y, glowR);
  fill.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(0.24 * alpha).toFixed(3)})`);
  fill.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${(0.08 * alpha).toFixed(3)})`);
  fill.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x, y, glowR, 0, TAU); ctx.fill();
  fill = ctx.createRadialGradient(sx, sy, 0, sx, sy, R);
  fill.addColorStop(0, `rgba(255, 255, 255, ${(0.88 * alpha).toFixed(3)})`);
  fill.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, ${(0.62 * alpha).toFixed(3)})`);
  fill.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(sx, sy, R, 0, TAU); ctx.fill();
  const star = (len: number, waist: number) => {
    const wd = Math.max(0.75, len * waist);
    ctx.beginPath();
    ctx.moveTo(sx, sy - len); ctx.lineTo(sx + wd, sy - wd); ctx.lineTo(sx + len, sy); ctx.lineTo(sx + wd, sy + wd);
    ctx.lineTo(sx, sy + len); ctx.lineTo(sx - wd, sy + wd); ctx.lineTo(sx - len, sy); ctx.lineTo(sx - wd, sy - wd);
    ctx.closePath(); ctx.fill();
  };
  ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.92 * alpha).toFixed(3)})`; star(R, 0.11);
  ctx.fillStyle = `rgba(255, 255, 255, ${(0.94 * alpha).toFixed(3)})`; star(R * 0.44, 0.16);
  ctx.restore();
}

// ------------------------------------------------------------------ engine
export type BloomState = 'idle' | 'active' | 'fading';

export interface BloomEngineOptions {
  /** Where the ring starts, in the canvas's CSS px. Read when the wall opens and on resize. Default: (50 %, 24 %). */
  origin?: () => { x: number; y: number };
  palettes?: readonly Palette[];
  /** Replace the icon set (same 16 names). */
  icons?: Record<IconKind, IconDraw>;
  theme?: Partial<BloomTheme>;
  /** Called when a fold has finished and the canvas is clear. */
  onIdle?: () => void;
}

interface Rect { x0: number; y0: number; w: number; h: number; grow: number; tile: Tile }

export class BloomEngine {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D | null;
  state: BloomState = 'idle';
  /** 1 = real time, 0.25 = slow motion */
  timeScale = 1;
  fastFade = false;
  /** seconds the wall has been running (frozen under reduced motion) */
  time = 0;
  /** fold speed multiplier (eases to 4 for a fast fold) */
  speed = 1;
  w = 0; h = 0; dpr = 1;
  grid: Layout | null = null;
  /** the backdrop's own reveal state */
  backdrop: TileMotion = restingMotion(0);
  motion: TileMotion[] = [];
  /** normalised distance of each tile from the origin */
  dist: number[] = [];
  /** how awake each tile was in the last frame */
  wake: number[] = [];
  ox = 512; oy = 180; reach = 900;
  /** came back while folding */
  again = false;
  inSnap: Float32Array | null = null;
  outSnap: Float32Array | null = null;
  /** 0 = full, 1 = DPR 1, 2 = DPR 1 and no washes */
  quality = 0;
  frameAvg = 0;
  frames = 0;

  private opts: BloomEngineOptions;
  private palettes: readonly Palette[] = NATURE_PALETTES;
  private tinter: Tinter;
  private paletteRGB: { primary: RGB; glow: RGB }[] = [];
  private icons: Record<IconKind, IconDraw>;
  private theme: BloomTheme;
  private raf: number | null = null;
  private lastTs: number | null = null;
  private mq: MediaQueryList | null;
  private ro: ResizeObserver | null = null;
  private iconError = false;
  private readonly onResize = () => { this.measure(); if (this.state !== 'idle') this.paint(); };
  private readonly onVisibility = () => {
    if (document.visibilityState === 'hidden') this.stop();
    else if (this.state !== 'idle') this.start();
  };

  constructor(canvas: HTMLCanvasElement, opts: BloomEngineOptions = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = opts;
    this.icons = opts.icons ?? ICONS;
    this.theme = { ...NIGHT_THEME, ...opts.theme };
    this.tinter = createTinter(NATURE_PALETTES, SLEEP_GREY);
    this.usePalettes(opts.palettes ?? NATURE_PALETTES);
    // read on every frame, so an OS setting change applies at once
    this.mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (typeof window !== 'undefined') window.addEventListener('resize', this.onResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(this.onResize);
      this.ro.observe(canvas);
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisibility);
  }

  get reduced(): boolean { return !!(this.mq && this.mq.matches); }

  // ---------------------------------------------------------------- public
  /** true: open from the origin and breathe. false: fold back in. */
  setActive(on: boolean): void {
    if (on) {
      this.measure();
      if (this.state === 'idle') {
        this.time = 0; this.again = false; this.inSnap = this.outSnap = null; this.speed = 1;
        this.backdrop = restingMotion(0);
        for (let i = 0; i < this.motion.length; i++) this.motion[i] = restingMotion(0);
        this.state = 'active';
      } else if (this.state === 'fading') {
        // back mid-fold: carry on from what is on screen, faster
        this.again = true; this.speed = 1;
        this.inSnap = this.coverTable(); this.outSnap = null;
        this.backdrop.inFromAlpha = this.backdrop.alpha; this.backdrop.inT = 0;
        for (const m of this.motion) {
          m.inFromAlpha = m.alpha; m.inFromScale = m.scale; m.inT = 0;
          m.linger = false; m.sparkle = 0; m.wakeFloor = 0;
        }
        this.state = 'active';
      }
      this.start();
    } else if (this.state === 'active') {
      this.outSnap = this.coverTable(); this.inSnap = null;
      this.backdrop.outFromAlpha = this.backdrop.alpha; this.backdrop.outT = 0;
      const grid = this.grid;
      if (grid) {
        for (let i = 0; i < grid.tiles.length; i++) if (!this.wake[i]) this.wake[i] = wakeAt(this.time, grid.tiles[i]!.wakeSeed, this.reduced);
      }
      const keep = grid ? pickStragglers(grid, this.wake) : new Set<number>();
      this.motion.forEach((m, i) => {
        m.outFromAlpha = m.alpha; m.outT = 0; m.linger = keep.has(i); m.sparkle = 0; m.wakeFloor = 0;
      });
      this.state = 'fading';
      this.start();
    }
  }

  /** The quick fold used after a click. */
  setFastFade(on: boolean): void { this.fastFade = !!on; }

  setOrigin(origin: (() => { x: number; y: number }) | undefined): void { this.opts.origin = origin; }

  setPalettes(palettes: readonly Palette[]): void {
    if (palettes === this.palettes || palettes.length === 0) return;
    const regrid = palettes.length !== this.palettes.length;
    this.usePalettes(palettes);
    if (regrid && this.grid) this.measure(true);
    if (this.state !== 'idle') this.paint();
  }

  setIcons(icons: Record<IconKind, IconDraw>): void { this.icons = icons; }

  destroy(): void {
    this.stop();
    this.state = 'idle';
    if (typeof window !== 'undefined') window.removeEventListener('resize', this.onResize);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVisibility);
    if (this.ro) this.ro.disconnect();
    this.ro = null;
    if (this.ctx) {
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  private usePalettes(palettes: readonly Palette[]) {
    this.palettes = palettes;
    this.tinter = createTinter(palettes, SLEEP_GREY);
    this.paletteRGB = palettes.map((p) => ({ primary: hexRGB(p.primary), glow: hexRGB(p.glow) }));
  }

  // ---------------------------------------------------------------- layout
  /** Size the canvas to its box and rebuild the wall if the size changed. */
  measure(force = false): void {
    const rect = this.canvas.getBoundingClientRect();
    const win = typeof window !== 'undefined' ? window : null;
    let w = rect.width || (win && win.innerWidth) || 1024;
    let h = rect.height || (win && win.innerHeight) || 768;
    const dpr = this.quality >= 1 ? 1 : clamp((win && win.devicePixelRatio) || 1, 1, 2);
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const changed = w !== this.w || h !== this.h;
    this.w = w; this.h = h; this.dpr = dpr;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (this.canvas.width !== pw) this.canvas.width = pw;
    if (this.canvas.height !== ph) this.canvas.height = ph;
    if (!changed && this.grid && !force) { this.aim(); return; }

    // keep the average progress, so a resize mid-animation carries on instead of restarting.
    // (Every tile gets the same average, so for that one fold the ring shape evens out.)
    const n = this.motion.length;
    let outT = 0, outFrom = 0, inFrom = 0, inFromScale = 0.86;
    if (n > 0) {
      outT = inFrom = outFrom = 0; inFromScale = 0;
      for (const m of this.motion) { outT += m.outT; outFrom += m.outFromAlpha; inFrom += m.inFromAlpha; inFromScale += m.inFromScale; }
      outT /= n; outFrom /= n; inFrom /= n; inFromScale /= n;
    }
    this.grid = buildLayout(w, h, this.palettes.length);
    const grid = this.grid;
    this.wake = new Array(grid.tiles.length).fill(0);
    this.aim();
    const reduced = this.reduced;
    if (this.state === 'idle' || n === 0) {
      this.motion = grid.tiles.map(() => restingMotion(0));
    } else if (this.state === 'active') {
      const dur = reduced ? 0.25 : POP_SECONDS;
      this.motion = grid.tiles.map((t, i) => {
        const m = restingMotion(inFrom);
        m.inFromScale = inFromScale;
        popIn(m, this.backdrop.inT, dur, reduced ? 0 : this.again ? this.dist[i]! * 0.12 : this.dist[i]! * POP_SPREAD + t.delay);
        return m;
      });
    } else {
      for (let i = 0; i < grid.tiles.length; i++) this.wake[i] = wakeAt(this.time, grid.tiles[i]!.wakeSeed, reduced);
      const keep = pickStragglers(grid, this.wake);
      this.motion = grid.tiles.map((t, i) => {
        const m = restingMotion(outFrom);
        m.outT = outT;
        m.linger = keep.has(i);
        foldOut(m, t, this.dist[i]!, this.time, reduced);
        return m;
      });
    }
  }

  /** Read the origin and each tile's distance from it. */
  private aim(): void {
    const o = this.opts.origin ? this.opts.origin() : null;
    this.ox = o ? clamp(o.x, 0, this.w) : this.w * 0.5;
    this.oy = o ? clamp(o.y, 0, this.h) : this.h * 0.24;
    const { w, h, ox, oy } = this;
    this.reach = Math.max(1, Math.hypot(ox, oy), Math.hypot(w - ox, oy), Math.hypot(ox, h - oy), Math.hypot(w - ox, h - oy));
    const grid = this.grid;
    if (!grid) return;
    if (this.dist.length !== grid.tiles.length) this.dist = new Array(grid.tiles.length).fill(0);
    grid.tiles.forEach((t, i) => {
      this.dist[i] = clamp01(Math.hypot(grid.ox + (t.col + t.span * 0.5) * grid.cell - ox, grid.oy + (t.row + t.span * 0.5) * grid.cell - oy) / this.reach);
    });
  }

  // --------------------------------------------------------------- the ring
  /** How uncovered the wall is at normalised distance d (0 at the origin, 1 at the far corner). */
  cover(d: number): number {
    d = clamp01(d);
    if (this.state === 'idle') return 0;
    if (this.reduced) return clamp01(this.backdrop.alpha);
    if (this.state === 'active') {
      const r = ringCover(d, this.backdrop.inT, this.again ? RING_SECONDS_AGAIN : RING_SECONDS);
      return this.inSnap ? clamp01(Math.max(readTable(this.inSnap, d), r)) : r;
    }
    return (this.outSnap ? readTable(this.outSnap, d) : 1) * foldCover(d, this.backdrop.outT);
  }

  coverTable(): Float32Array {
    const t = new Float32Array(33);
    for (let i = 0; i <= 32; i++) t[i] = this.cover(i / 32);
    return t;
  }

  /** A radial gradient from the origin whose alpha follows cover(d). Used as a mask. */
  private coverGradient(ctx: CanvasRenderingContext2D, rgb: string, alpha: number): CanvasGradient {
    const g = ctx.createRadialGradient(this.ox, this.oy, 0, this.ox, this.oy, this.reach);
    for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(${rgb}, ${(alpha * this.cover(i / 10)).toFixed(3)})`);
    return g;
  }

  // ------------------------------------------------------------------ loop
  start(): void {
    if (this.raf !== null || this.state === 'idle' || typeof document === 'undefined' || document.visibilityState === 'hidden') return;
    this.lastTs = null;
    const tick = (ts: number) => {
      this.raf = null;
      if (this.state === 'idle') return;
      const dt = Math.min(0.1, this.lastTs === null ? 1 / 60 : Math.max(0, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      if (this.step(dt) && (this.state as BloomState) !== 'idle' && document.visibilityState !== 'hidden') this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.lastTs = null;
  }

  /** Advance by dt seconds of real time and paint. Returns false when the loop may sleep. */
  step(dt: number): boolean {
    dt *= this.timeScale;
    const reduced = this.reduced;
    if (!reduced) this.time += dt;
    if (!this.grid) this.measure();
    const grid = this.grid;
    if (!grid) return false;
    if (this.state === 'idle') return false;
    const bg = this.backdrop;
    if (this.state === 'active') {
      const bgDur = reduced ? 0.25 : this.again ? 0.42 : RING_SECONDS;
      bg.inT += dt;
      bg.alpha = reduced ? bg.inFromAlpha + (1 - bg.inFromAlpha) * easeOutCubic(bg.inT / bgDur) : this.cover(0);
      let done = this.cover(1) >= 1;
      const dur = reduced ? 0.25 : POP_SECONDS;
      for (let i = 0; i < this.motion.length; i++) {
        const delay = reduced ? 0 : this.again ? this.dist[i]! * 0.12 : this.dist[i]! * POP_SPREAD + grid.tiles[i]!.delay;
        popIn(this.motion[i]!, dt, dur, delay);
        if (this.motion[i]!.alpha < 1) done = false;
      }
      this.paint();
      return !reduced || !done; // keeps running while open: the tiles breathe
    }
    // fading
    const target = this.fastFade ? (reduced ? 2.25 : 4) : 1;
    this.speed += (target - this.speed) * Math.min(1, dt * 14);
    dt *= this.speed;
    bg.outT += dt;
    bg.alpha = reduced ? quietFade(bg.outFromAlpha, bg.outT) : this.cover(0);
    let brightest = bg.alpha;
    let lingering = false;
    for (let i = 0; i < this.motion.length; i++) {
      const m = this.motion[i]!, tile = grid.tiles[i]!;
      m.outT += dt;
      foldOut(m, tile, this.dist[i]!, this.time, reduced);
      if (!reduced && m.linger && m.outT < tile.life) lingering = true;
      if (m.alpha > brightest) brightest = m.alpha;
    }
    if (!lingering && brightest <= 0.002) { this.finish(); return false; }
    this.paint();
    return true;
  }

  private finish(): void {
    this.again = false; this.outSnap = this.inSnap = null;
    this.backdrop.alpha = 0;
    for (const m of this.motion) { m.alpha = 0; m.scale = 1; m.linger = false; m.sparkle = 0; m.wakeFloor = 0; }
    if (this.ctx) {
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.stop();
    this.state = 'idle';
    if (this.opts.onIdle) this.opts.onIdle();
  }

  // ------------------------------------------------------------ one frame
  paint(): void {
    const ctx = this.ctx, grid = this.grid;
    if (!ctx || !grid || this.w <= 0 || this.h <= 0) return;
    const startedAt = performance.now();
    const { w, h, dpr, time } = this;
    const reduced = this.reduced;
    const theme = this.theme;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const r0 = this.cover(0), r1 = this.cover(1);

    // 1. night backdrop: a dark diagonal, a faint light behind the centre, a vignette, cut by the ring
    if (r0 > 0.002 || r1 > 0.002) {
      ctx.save();
      const open = reduced || (r0 >= 0.999 && r1 >= 0.999);
      if (reduced) ctx.globalAlpha = clamp01(r0);
      const diag = ctx.createLinearGradient(0, 0, w, h);
      diag.addColorStop(0, theme.backdrop[0]);
      diag.addColorStop(0.5, theme.backdrop[1]);
      diag.addColorStop(1, theme.backdrop[2]);
      ctx.fillStyle = diag; ctx.fillRect(0, 0, w, h);
      const light = ctx.createRadialGradient(w * 0.5, h * 0.44, 0, w * 0.5, h * 0.44, Math.max(w, h) * 0.58);
      light.addColorStop(0, `rgba(${theme.glow}, 0.025)`);
      light.addColorStop(0.6, `rgba(${theme.glow}, 0.008)`);
      light.addColorStop(1, `rgba(${theme.vignette}, 0)`);
      ctx.fillStyle = light; ctx.fillRect(0, 0, w, h);
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.24, w * 0.5, h * 0.5, Math.max(w, h) * 0.74);
      vig.addColorStop(0, `rgba(${theme.vignette}, 0)`);
      vig.addColorStop(1, `rgba(${theme.vignette}, 0.36)`);
      ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
      if (!open) {
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fillStyle = this.coverGradient(ctx, '0, 0, 0', 1);
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }

    // 2. the flexing grid: swelling tiles push their row and column apart
    const colD: number[] = new Array(grid.cols).fill(0), rowD: number[] = new Array(grid.rows).fill(0);
    if (!reduced) {
      for (const s of swellsAt(grid, time)) {
        const age = time - s.start;
        const env = swellEnvelope(age, s.dur);
        const lag = Math.min(env, swellEnvelope(age - 0.07, s.dur));
        flexBands(colD, s.col, s.span, s.amount, env, lag);
        flexBands(rowD, s.row, s.span, s.amount, env, lag);
      }
    }
    const xs = bandEdges(grid.cols, grid.ox, grid.cell, colD);
    const ys = bandEdges(grid.rows, grid.oy, grid.cell, rowD);
    const rects: Rect[] = grid.tiles.map((t) => {
      const x0 = xs[t.col]!, x1 = xs[t.col + t.span]!, y0 = ys[t.row]!, y1 = ys[t.row + t.span]!;
      const rw = Math.max(0, x1 - x0), rh = Math.max(0, y1 - y0), base = t.span * grid.cell;
      return { x0, y0, w: rw, h: rh, grow: (rw * rh) / (base * base), tile: t };
    });

    // 3. tiles: a soft colour wash, the icon, the sparkle
    const nPal = this.palettes.length;
    const bgIn = this.backdrop.inT;
    for (const R of rects) {
      const tile = R.tile, m = this.motion[tile.id];
      const op = m ? m.alpha : 0, sc = m ? m.scale : 1;
      const sparkle = m ? m.sparkle : 0, floor = m ? m.wakeFloor : 0;
      const wave = wakeAt(time, tile.wakeSeed, reduced);
      // every tile flashes awake as the wall opens, then settles into its own rhythm
      const flash = !reduced && this.state === 'active' && bgIn < 0.85
        ? 0.68 * (1 - smootherstep(bgIn / 0.85)) * (1 - this.dist[tile.id]! * 0.5) : 0;
      const a = Math.max(wave, floor, flash);
      this.wake[tile.id] = a;
      if (a * op < 0.02 || R.w < 8 || R.h < 8) continue;
      const sh = shimmerAt(time, tile.phase, reduced);
      const swell = clamp01((R.grow - 0.72) / 0.65);
      const k = reduced ? 0.48 : clamp(sh * 0.62 + swell * 0.45, 0.15, 1);
      const cx = R.x0 + R.w * 0.5, cy = R.y0 + R.h * 0.5;
      const pi = ((Math.trunc(tile.palette) % nPal) + nPal) % nPal;
      const rgb = this.paletteRGB[pi]!;
      const calm = calmAt(cx / w, cy / h) * (this.state === 'fading' && m && m.linger ? 0.1 : 1);
      const iconAlpha = op * (1 - 0.45 * calm);
      if (this.quality < 2) {
        const wr = Math.max(R.w, R.h) * 0.54;
        const wa = (0.032 + 0.078 * k) * op * a * (1 - 0.6 * calm);
        const [gr, gg, gb] = rgb.glow;
        const wash = ctx.createRadialGradient(cx, cy, 0, cx, cy, wr);
        wash.addColorStop(0, `rgba(${gr}, ${gg}, ${gb}, ${wa.toFixed(3)})`);
        wash.addColorStop(0.55, `rgba(${gr}, ${gg}, ${gb}, ${(wa * 0.35).toFixed(3)})`);
        wash.addColorStop(1, `rgba(${gr}, ${gg}, ${gb}, 0)`);
        ctx.fillStyle = wash; ctx.fillRect(R.x0, R.y0, R.w, R.h);
      }
      const size = Math.max(10, Math.min(R.w, R.h) * (tile.span === 1 ? 0.64 : tile.span === 2 ? 0.61 : 0.58) * sc);
      this.paintIcon(ctx, tile, pi, cx, cy, size, k, clamp01(iconAlpha), clamp01(a));
      if (sparkle > 0.02) drawSparkle(ctx, cx, cy, size, rgb.primary, sparkle * (1 - 0.45 * calm), tile.phase);
    }

    // 4. hairlines, outlines round awake tiles, junction dots, all cut by the ring
    if (r0 > 0.002 || r1 > 0.002) {
      ctx.save();
      ctx.lineWidth = 1;
      const open = !reduced && r0 >= 0.999 && r1 >= 0.999;
      const ink = theme.ink;
      const lineA = 0.12, dotA = 0.18;
      ctx.strokeStyle = reduced || open ? `rgba(${ink}, ${(lineA * (reduced ? r0 : 1)).toFixed(3)})` : this.coverGradient(ctx, ink, lineA);
      ctx.beginPath();
      for (const e of grid.vLines) { const x = xs[e.edge]! + 0.5; ctx.moveTo(x, ys[e.start]!); ctx.lineTo(x, ys[e.end]!); }
      for (const e of grid.hLines) { const y = ys[e.edge]! + 0.5; ctx.moveTo(xs[e.start]!, y); ctx.lineTo(xs[e.end]!, y); }
      ctx.stroke();
      for (const R of rects) {
        const m = this.motion[R.tile.id];
        const vis = Math.min(reduced ? r0 : this.cover(this.dist[R.tile.id] || 0), m ? m.alpha : 0);
        if (vis <= 0.002) continue;
        const lit = clamp01(((this.wake[R.tile.id] || 0) - 0.55) / 0.45);
        if (lit <= 0) continue;
        const alpha = (0.12 + 0.14 * clamp01((R.grow - 1) / 0.3)) * lit * lit * vis;
        if (alpha < 0.01) continue;
        const [pr, pg, pb] = this.paletteRGB[R.tile.palette % nPal]!.primary;
        ctx.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, ${alpha.toFixed(3)})`;
        ctx.strokeRect(R.x0 + 0.5, R.y0 + 0.5, R.w, R.h);
      }
      ctx.fillStyle = reduced || open ? `rgba(${ink}, ${(dotA * (reduced ? r0 : 1)).toFixed(3)})` : this.coverGradient(ctx, ink, dotA);
      for (const d of grid.dots) ctx.fillRect(xs[d.col]! - 0.5, ys[d.row]! - 0.5, 2, 2);
      ctx.restore();
    }

    // 5. self-tuning: slow frames (over 12 ms on average) drop to DPR 1, then drop the washes
    const ms = performance.now() - startedAt;
    if (this.quality < 2) {
      this.frameAvg = this.frames === 0 ? ms : this.frameAvg * 0.88 + ms * 0.12;
      this.frames++;
      if (this.frames >= 24 && this.frameAvg > 12) {
        this.quality++; this.frames = 0; this.frameAvg = 0;
        if (this.quality === 1 && this.dpr > 1) { this.measure(); this.paint(); }
      }
    }
  }

  private paintIcon(ctx: CanvasRenderingContext2D, tile: Tile, pi: number, cx: number, cy: number, size: number, k: number, alpha: number, awake: number) {
    if (alpha <= 0.01 || awake <= 0.02 || size <= 1) return;
    const sat = smoothstep(0.25, 1, awake); // grey -> colour
    const a = alpha * smoothstep(0.02, 0.25, awake) * (0.4 + 0.6 * sat);
    if (a <= 0.004) return;
    const tint = this.tinter(pi, sat);
    const iconTime = this.reduced ? tile.phase * 0.4 : this.time + tile.phase;
    const draw = this.icons[ICON_KINDS[tile.kind]!];
    ctx.save();
    try {
      ctx.globalAlpha *= a;
      ctx.translate(cx, cy);
      draw(ctx, size * 0.44, iconTime, clamp01(k), tint);
    } catch (err) {
      if (!this.iconError) { this.iconError = true; console.error('[bloom-wall] icon', ICON_KINDS[tile.kind], err); }
    } finally {
      ctx.restore();
    }
  }
}
