/*
 * Bloom Wall icons, set A: daisy, tree rings, fireflies, nautilus, dandelion, wave, honeycomb, clover.
 *
 * Every icon draws around (0, 0) inside radius r. It starts with the halo, keeps its lines thin
 * (about r * 0.022), drops detail below r 42 and again below r 18, and batches its strokes into
 * a few alpha bands, so a wall of ~150 tiles stays at 60 fps. Colours only come from the tint
 * (`grad`, `rampColor`, `t.colors`), so a sleeping tile fades to moss grey.
 */
import { TAU, bucket, clamp, grad, halo, hashA, hashB, rampColor, smoothstep } from '../paint';
import type { IconDraw } from './types';

const frac = (x: number) => x - Math.floor(x);
/** The study's hairline: r * 0.022, kept between 0.65 and 1.5 px. */
const thin = (r: number) => clamp(r * 0.022, 0.65, 1.5);

/* A tiny rotation helper for building rotated shapes into one path without save/restore. */
let RC = 1;
let RS = 0;
const turnTo = (a: number) => { RC = Math.cos(a); RS = Math.sin(a); };
const X = (x: number, y: number) => x * RC - y * RS;
const Y = (x: number, y: number) => x * RS + y * RC;

/* ------------------------------------------------------------------ daisy */

/** One petal along the current turn: base on the disc, rounded (or notched) tip at `len`. */
function petal(ctx: CanvasRenderingContext2D, base: number, len: number, w: number, notch: boolean) {
  const mid = base + (len - base) * 0.22;
  const sx = len - w * 1.3;
  const tx = len - w * 0.18;
  ctx.moveTo(X(base, 0), Y(base, 0));
  ctx.bezierCurveTo(X(mid, -w), Y(mid, -w), X(sx, -w * 1.08), Y(sx, -w * 1.08), X(tx, -w * 0.5), Y(tx, -w * 0.5));
  if (notch) {
    const nx = len - w * 0.24;
    ctx.quadraticCurveTo(X(len + w * 0.08, -w * 0.22), Y(len + w * 0.08, -w * 0.22), X(nx, 0), Y(nx, 0));
    ctx.quadraticCurveTo(X(len + w * 0.08, w * 0.22), Y(len + w * 0.08, w * 0.22), X(tx, w * 0.5), Y(tx, w * 0.5));
  } else {
    ctx.quadraticCurveTo(X(len + w * 0.3, 0), Y(len + w * 0.3, 0), X(tx, w * 0.5), Y(tx, w * 0.5));
  }
  ctx.bezierCurveTo(X(sx, w * 1.08), Y(sx, w * 1.08), X(mid, w), Y(mid, w), X(base, 0), Y(base, 0));
}

const daisy: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.22);
  const layers = r < 18 ? 1 : r < 42 ? 2 : 3;
  const count = r < 18 ? 9 : r < 42 ? 12 : 14;
  const step = TAU / count;
  const disc = r * (r < 18 ? 0.22 : 0.19);
  const notch = r >= 42;
  ctx.save();
  ctx.rotate(time * 0.17);
  ctx.lineWidth = thin(r);
  ctx.lineJoin = 'round';
  // back layers first so the front ring of petals sits on top
  for (let L = layers - 1; L >= 0; L--) {
    const f = layers === 1 ? 0 : L / (layers - 1);
    const reach = r * (0.93 - 0.17 * f) * (0.97 + 0.04 * k);
    const w = r * (0.105 - 0.012 * f) * (0.94 + 0.1 * k);
    const offset = (L * step) / layers;
    for (let band = 0; band < 2; band++) {
      const a = (0.3 + 0.58 * (1 - f * 0.5)) * (band ? 1 : 0.62) * (0.86 + 0.14 * k);
      ctx.strokeStyle = grad(t, f * 0.85 + (band ? 0 : 0.15), a);
      ctx.beginPath();
      for (let p = 0; p < count; p++) {
        const breathe = Math.sin(time * 1.25 + p * 0.95 + L * 1.3);
        if ((breathe > 0 ? 1 : 0) !== band) continue;
        turnTo(offset + p * step);
        petal(ctx, disc * 0.94, reach * (0.93 + 0.07 * breathe), w * (0.95 + 0.06 * breathe), notch);
      }
      ctx.stroke();
    }
  }
  // the centre: a disc of florets in a sunflower spiral
  ctx.fillStyle = grad(t, 0, r < 18 ? 0.85 : 0.14 + 0.08 * k);
  ctx.beginPath(); ctx.arc(0, 0, disc, 0, TAU); ctx.fill();
  if (r >= 18) {
    const n = r < 42 ? 13 : 34;
    const dot = Math.max(0.55, disc * (r < 42 ? 0.12 : 0.085));
    for (let band = 0; band < 2; band++) {
      ctx.fillStyle = band ? grad(t, 0, 0.95) : grad(t, 0.55, 0.62 + 0.2 * k);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const u = (i + 0.6) / n;
        if ((u < 0.45 ? 1 : 0) !== band) continue;
        const rr = disc * 0.8 * Math.sqrt(u);
        const a = i * 2.39996 + time * 0.35;
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
        ctx.moveTo(x + dot, y); ctx.arc(x, y, dot, 0, TAU);
      }
      ctx.fill();
    }
    ctx.strokeStyle = grad(t, 0.25, 0.7 + 0.2 * k);
    ctx.beginPath(); ctx.arc(0, 0, disc, 0, TAU); ctx.stroke();
  }
  ctx.restore();
};

/* ------------------------------------------------------------- tree rings */

const CRACK = -0.95; // where the crack runs in from the bark
const barkShape = (a: number) => 1 + 0.032 * Math.sin(3 * a + 0.6) + 0.02 * Math.sin(5 * a + 2.1) + 0.01 * Math.sin(9 * a + 0.3);
/** Per detail level: cos, sin and bark wobble on an even angle grid that starts at the crack. */
const RING_GRID: Record<number, { c: Float64Array; s: Float64Array; w: Float64Array }> = {};
function ringGrid(n: number) {
  let g = RING_GRID[n];
  if (g) return g;
  g = { c: new Float64Array(n + 1), s: new Float64Array(n + 1), w: new Float64Array(n + 1) };
  for (let j = 0; j <= n; j++) {
    const a = CRACK + (j / n) * TAU;
    g.c[j] = Math.cos(a); g.s[j] = Math.sin(a); g.w[j] = barkShape(a) - 1;
  }
  return (RING_GRID[n] = g);
}

/**
 * One growth ring around (cx, cy) at mean radius `rad`, its wobble scaled by `wob`,
 * open by the half-angle `gap` on both sides of the crack (closed when gap is 0).
 */
function ring(ctx: CanvasRenderingContext2D, n: number, cx: number, cy: number, rad: number, wob: number, gap: number, stride: number) {
  const g = ringGrid(n);
  if (gap <= 0) {
    ctx.moveTo(cx + g.c[0]! * rad * (1 + g.w[0]! * wob), cy + g.s[0]! * rad * (1 + g.w[0]! * wob));
    for (let j = stride; j < n; j += stride) {
      const p = rad * (1 + g.w[j]! * wob);
      ctx.lineTo(cx + g.c[j]! * p, cy + g.s[j]! * p);
    }
    ctx.closePath();
    return;
  }
  const edge = (a: number, first: boolean) => {
    const p = rad * (1 + (barkShape(a) - 1) * wob);
    if (first) ctx.moveTo(cx + Math.cos(a) * p, cy + Math.sin(a) * p);
    else ctx.lineTo(cx + Math.cos(a) * p, cy + Math.sin(a) * p);
  };
  edge(CRACK + gap, true);
  const j0 = Math.floor((gap / TAU) * n) + 1, j1 = Math.ceil(((TAU - gap) / TAU) * n) - 1;
  for (let j = j0; j <= j1; j += j === j1 ? 1 : Math.min(stride, j1 - j)) {
    const p = rad * (1 + g.w[j]! * wob);
    ctx.lineTo(cx + g.c[j]! * p, cy + g.s[j]! * p);
  }
  edge(CRACK + TAU - gap, false);
}

const treeRings: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.24);
  const R = r * (0.9 + 0.03 * k);
  const n = r < 18 ? 4 : r < 42 ? 6 : 9;
  const seg = r < 18 ? 24 : r < 42 ? 36 : 48;
  const flow = time * 0.12;
  const grow = frac(flow);
  const born = Math.floor(flow);
  const crackIn = 0.36;
  const px = -r * 0.07, py = r * 0.06; // the pith sits a little off centre, as in a real trunk
  const band = (R / n) * 0.42;
  const crackHalf = (u: number) => (u <= crackIn ? 0 : R * 0.065 * smoothstep(crackIn, 1, u));
  ctx.save();
  ctx.rotate(0.12 * Math.sin(time * 0.21));
  // the bark outline, lightly filled
  ctx.beginPath();
  ring(ctx, seg, 0, 0, R, 1, 0, 1);
  ctx.fillStyle = grad(t, 1, 0.08);
  ctx.fill();
  // growth rings: each band moves outward from the pith and melts into the bark.
  // A ring with u < 1 always sits inside the bark (same wobble, smaller), so no clip is needed.
  const uMax = 1 - band / R - 0.015;
  ctx.lineWidth = band;
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.strokeStyle = grad(t, 1 - f, 0.2 + 0.68 * f * (0.86 + 0.14 * k));
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const u = ((i + grow) / n) * uMax;
      if (u > uMax) continue;
      const v = smoothstep(0, 0.2, u) * (1 - smoothstep(uMax - 0.16, uMax, u)) * (0.45 + 0.55 * hashA((i - born) * 3.71));
      if (bucket(v) !== b) continue;
      const rad = Math.max(0.5, R * u);
      const gap = u > crackIn ? (crackHalf(u) + band * 0.5) / rad : 0;
      ring(ctx, seg, px * (1 - u), py * (1 - u), rad, 0.3 + 0.7 * u, gap, u < 0.45 ? 2 : 1);
    }
    ctx.stroke();
  }
  // thin early-wood lines between the bands
  if (r >= 42) {
    ctx.lineWidth = thin(r) * 0.8;
    ctx.strokeStyle = grad(t, 0.5, 0.3 + 0.12 * k);
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const u = ((i + grow + 0.5) / n) * uMax;
      if (u > uMax || u < 0.08) continue;
      const rad = R * u;
      ring(ctx, seg, px * (1 - u), py * (1 - u), rad, 0.3 + 0.7 * u, u > crackIn ? crackHalf(u) / rad : 0, u < 0.45 ? 2 : 1);
    }
    ctx.stroke();
  }
  // the crack: two jagged edges meeting at its tip
  if (r >= 18) {
    ctx.lineWidth = thin(r) * 0.85;
    ctx.strokeStyle = grad(t, 0, 0.5 + 0.25 * k);
    ctx.beginPath();
    for (let side = -1; side <= 1; side += 2) {
      for (let j = 0; j <= 5; j++) {
        const u = 0.985 - (j / 5) * (0.985 - crackIn);
        const jag = (hashB(j * 5.3 + side) - 0.5) * 0.06;
        const a = CRACK + side * (crackHalf(u) / (R * u)) + jag;
        const cx = px * (1 - u), cy = py * (1 - u);
        const rr = R * u * (1 + (barkShape(a) - 1) * (0.3 + 0.7 * u));
        j ? ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
    }
    ctx.stroke();
  }
  // the pith and the bark
  ctx.fillStyle = grad(t, 0, 0.92);
  ctx.beginPath(); ctx.arc(px, py, Math.max(0.8, r * 0.035), 0, TAU); ctx.fill();
  ctx.lineWidth = clamp(r * 0.03, 0.8, 2);
  ctx.strokeStyle = grad(t, 0, 0.6 + 0.3 * k);
  ctx.beginPath();
  ring(ctx, seg, 0, 0, R, 1, 0, 1);
  ctx.stroke();
  ctx.restore();
};

/* -------------------------------------------------------------- fireflies */

/* Each firefly loops loosely around its own home: a wide circle plus a faster
   counter-turning one, which makes the little loops of a real firefly's flight.
   Its light blinks, so the trail it leaves is a dashed streak, like a long-exposure photo. */
interface Fly { hx: number; hy: number; a: number; w: number; p: number; b: number; q: number; blink: number; bp: number }
const FLY_HOMES: readonly (readonly [number, number])[] = [[-0.32, -0.34], [0.36, -0.3], [0.02, 0.0], [-0.4, 0.22], [0.42, 0.22]];
const FLIES: Fly[] = FLY_HOMES.map(([hx, hy], i) => ({
  hx, hy,
  a: 0.16 + 0.05 * hashA(i * 7.31 + 0.1),
  w: (0.8 + 0.3 * hashA(i * 7.31 + 0.2)) * (i % 2 ? -1 : 1),
  p: TAU * hashA(i * 7.31 + 0.3),
  b: 0.085 + 0.025 * hashA(i * 7.31 + 0.5),
  q: TAU * hashA(i * 7.31 + 0.6),
  blink: 2.4 + 1.0 * hashB(i * 2.7 + 1.5),
  bp: TAU * hashB(i * 5.1 + 2.5),
}));
const flyX = (f: Fly, s: number) => f.hx + f.a * Math.cos(f.w * s + f.p) + f.b * Math.cos(-2.6 * f.w * s + f.q);
const flyY = (f: Fly, s: number) => f.hy + f.a * 0.8 * Math.sin(f.w * s + f.p) + f.b * Math.sin(-2.6 * f.w * s + f.q);
/** 0..1: how lit a firefly is at time s (on for a little over half of each blink). */
const flyLight = (f: Fly, s: number) => smoothstep(-0.25, 0.55, Math.sin(s * f.blink + f.bp));
const TRAIL = new Float64Array(3 * 48);

const fireflies: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.2);
  const count = r < 18 ? 3 : r < 42 ? 4 : 5;
  const m = r < 18 ? 10 : r < 42 ? 22 : 40;
  const span = 3.2;
  const lw = thin(r);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // a few grass blades at the bottom: where fireflies live
  if (r >= 18) {
    const blades = r < 42 ? 4 : 6;
    ctx.lineWidth = lw;
    ctx.strokeStyle = grad(t, 1, 0.26 + 0.08 * k);
    ctx.beginPath();
    for (let i = 0; i < blades; i++) {
      const u = i / (blades - 1);
      const bx = r * (-0.48 + u * 0.96);
      const by = r * (0.9 - 0.3 * (u - 0.5) * (u - 0.5));
      const h = r * (0.22 + 0.2 * hashA(i * 1.9 + 0.4));
      const lean = (u - 0.5) * 0.7 + 0.14 * Math.sin(time * 0.8 + i * 1.3);
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + lean * h * 0.15, by - h * 0.65, bx + lean * h, by - h);
    }
    ctx.stroke();
  }
  // light trails: one stroke per alpha band for all fireflies; dark stretches lift the pen
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.lineWidth = lw * (0.8 + 0.5 * f);
    ctx.strokeStyle = grad(t, 1 - f, (0.2 + 0.76 * f) * (0.86 + 0.14 * k));
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const fly = FLIES[i]!;
      for (let j = 0; j <= m; j++) {
        const sj = time - (j / m) * span;
        TRAIL[3 * j] = flyX(fly, sj) * r;
        TRAIL[3 * j + 1] = flyY(fly, sj) * r;
        TRAIL[3 * j + 2] = flyLight(fly, sj);
      }
      let pen = false;
      for (let j = 0; j < m; j++) {
        const lit = Math.min(TRAIL[3 * j + 2]!, TRAIL[3 * j + 5]!);
        const fade = 1 - j / m;
        if (lit < 0.3 || bucket((0.12 + 0.88 * fade) * (0.6 + 0.4 * lit)) !== b) { pen = false; continue; }
        if (!pen) { ctx.moveTo(TRAIL[3 * j]!, TRAIL[3 * j + 1]!); pen = true; }
        ctx.lineTo(TRAIL[3 * j + 3]!, TRAIL[3 * j + 4]!);
      }
    }
    ctx.stroke();
  }
  // the glow: one soft gradient shared by every firefly (none on tiny tiles)
  if (r >= 18) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rampColor(t, 5, 0.6));
    g.addColorStop(0.35, grad(t, 0, 0.22));
    g.addColorStop(1, rampColor(t, 5, 0));
    ctx.fillStyle = g;
    const base = ctx.globalAlpha;
    for (let i = 0; i < count; i++) {
      const fly = FLIES[i]!;
      const light = flyLight(fly, time);
      if (light < 0.05) continue;
      const x = flyX(fly, time) * r, y = flyY(fly, time) * r;
      const rad = r * (0.14 + 0.1 * light);
      ctx.globalAlpha = base * light * (0.75 + 0.3 * k) * (0.35 + 0.65 * t.haloStrength);
      ctx.translate(x, y);
      ctx.scale(rad, rad);
      ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
      ctx.scale(1 / rad, 1 / rad);
      ctx.translate(-x, -y);
    }
    ctx.globalAlpha = base;
  }
  // bodies: a bright core and a small disc of light, in two groups (lit / dark)
  for (let g = 0; g < 2; g++) {
    for (let layer = 0; layer < 2; layer++) {
      ctx.fillStyle = layer === 0 ? grad(t, 0, (g ? 0.4 : 0.14) * (0.85 + 0.2 * k)) : grad(t, 0, g ? 1 : 0.5);
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const fly = FLIES[i]!;
        const light = flyLight(fly, time);
        if ((light > 0.5 ? 1 : 0) !== g) continue;
        const x = flyX(fly, time) * r, y = flyY(fly, time) * r;
        const rad = layer === 0 ? Math.max(1.8, r * (0.055 + 0.035 * light)) : Math.max(1, r * 0.038);
        ctx.moveTo(x + rad, y); ctx.arc(x, y, rad, 0, TAU);
      }
      ctx.fill();
    }
  }
  ctx.restore();
};

/* --------------------------------------------------------------- nautilus */

const NB = 0.175; // log-spiral growth: about x3 per turn, like a real shell
const nautX = (a: number) => Math.exp(NB * a) * Math.cos(a);
const nautY = (a: number) => Math.exp(NB * a) * Math.sin(a);
// the shell's own box (unit size), so it can turn around its visual centre
const NAUT = (() => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i <= 400; i++) {
    const a = -TAU + (i / 400) * TAU;
    const x = nautX(a), y = nautY(a);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  y1 = Math.max(y1, 0.12);
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, half: Math.max(x1 - x0, y1 - y0) / 2 };
})();

const nautilus: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.24);
  const S = (r * (0.9 + 0.03 * k)) / NAUT.half;
  const per = r < 18 ? 7 : r < 42 ? 10 : 13;
  const D = TAU / per;
  const live = -0.6 * Math.PI; // the open living chamber runs from here to the aperture
  const amin = r < 18 ? -2.3 * Math.PI : r < 42 ? -3.1 * Math.PI : -3.8 * Math.PI;
  const da = r < 18 ? 0.34 : r < 42 ? 0.2 : 0.13;
  const bow = 0.28;
  const px = (a: number) => (nautX(a) - NAUT.cx) * S;
  const py = (a: number) => (nautY(a) - NAUT.cy) * S;
  // a septum (chamber wall) from the outer whorl at angle a to the whorl inside it, bowed backwards
  const septum = (a: number, reverse: boolean) => {
    const ro = Math.exp(NB * a), ri = Math.exp(NB * (a - TAU));
    const rm = (ro + ri) / 2, am = a - bow;
    const cxp = (Math.cos(am) * rm - NAUT.cx) * S, cyp = (Math.sin(am) * rm - NAUT.cy) * S;
    if (reverse) ctx.quadraticCurveTo(cxp, cyp, px(a), py(a));
    else ctx.quadraticCurveTo(cxp, cyp, px(a - TAU), py(a - TAU));
  };
  ctx.save();
  ctx.rotate(time * 0.1);
  ctx.lineJoin = 'round';
  // the shell silhouette (outer whorl + aperture), lightly filled
  ctx.beginPath();
  for (let a = -TAU; a < 0; a += da) a === -TAU ? ctx.moveTo(px(a), py(a)) : ctx.lineTo(px(a), py(a));
  ctx.lineTo(px(0), py(0));
  ctx.quadraticCurveTo((0.68 - NAUT.cx) * S, (0.26 - NAUT.cy) * S, px(-TAU), py(-TAU));
  ctx.fillStyle = grad(t, 1, 0.08);
  ctx.fill();
  // the living chamber glows softly
  ctx.beginPath();
  ctx.moveTo(px(live), py(live));
  for (let a = live + da; a < 0; a += da) ctx.lineTo(px(a), py(a));
  ctx.lineTo(px(0), py(0));
  ctx.quadraticCurveTo((0.68 - NAUT.cx) * S, (0.26 - NAUT.cy) * S, px(-TAU), py(-TAU));
  for (let a = -TAU + da; a < live - TAU; a += da) ctx.lineTo(px(a), py(a));
  ctx.lineTo(px(live - TAU), py(live - TAU));
  septum(live, true);
  ctx.fillStyle = grad(t, 0, 0.12 + 0.06 * k);
  ctx.fill();
  // chambers: every other one filled, a light travelling along them = the stripes
  const chambers = Math.floor((live - amin) / D);
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.fillStyle = grad(t, 1 - f, (0.16 + 0.62 * f) * (0.86 + 0.14 * k));
    ctx.beginPath();
    for (let j = 0; j < chambers; j += 2) {
      const v = 0.5 + 0.5 * Math.sin(j * 0.55 + time * 1.4);
      const depth = 1 - j / Math.max(1, chambers);
      if (bucket(v * (0.45 + 0.55 * depth)) !== b) continue;
      const a1 = live - j * D, a0 = a1 - D;
      const sub = Math.max(2, Math.ceil(D / da));
      ctx.moveTo(px(a0), py(a0));
      for (let q = 1; q <= sub; q++) { const a = a0 + (q / sub) * D; ctx.lineTo(px(a), py(a)); }
      septum(a1, false);
      for (let q = sub - 1; q >= 0; q--) { const a = a0 - TAU + (q / sub) * D; ctx.lineTo(px(a), py(a)); }
      septum(a0, true);
      ctx.closePath();
    }
    ctx.fill();
  }
  // chamber walls
  ctx.lineWidth = thin(r) * 0.85;
  ctx.strokeStyle = grad(t, 0.6, 0.42 + 0.2 * k);
  ctx.beginPath();
  for (let j = 0; j <= chambers; j++) {
    const a = live - j * D;
    ctx.moveTo(px(a), py(a));
    septum(a, false);
  }
  ctx.stroke();
  // the spiral itself, out to the aperture
  ctx.lineWidth = thin(r) * 1.15;
  ctx.strokeStyle = grad(t, 0, 0.72 + 0.22 * k);
  ctx.beginPath();
  const start = amin - TAU;
  ctx.moveTo(px(start), py(start));
  for (let a = start + da; a < 0; a += da) ctx.lineTo(px(a), py(a));
  ctx.lineTo(px(0), py(0));
  ctx.quadraticCurveTo((0.68 - NAUT.cx) * S, (0.26 - NAUT.cy) * S, px(-TAU), py(-TAU));
  ctx.stroke();
  ctx.restore();
};

/* -------------------------------------------------------------- dandelion */

const SPHERES: Record<number, Float32Array> = {};
/** Evenly spread points on a unit sphere (golden-angle spiral), cached per count. */
function sphere(n: number) {
  let s = SPHERES[n];
  if (s) return s;
  s = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const rad = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    s[3 * i] = Math.cos(a) * rad; s[3 * i + 1] = y; s[3 * i + 2] = Math.sin(a) * rad;
  }
  return (SPHERES[n] = s);
}
const FAN3 = [-0.75, 0, 0.75].map((a): [number, number] => [Math.cos(a), Math.sin(a)]);
const FAN5 = [-0.95, -0.48, 0, 0.48, 0.95].map((a): [number, number] => [Math.cos(a), Math.sin(a)]);

/** A loose seed: a short body hanging from a parachute of fine rays. */
function seed(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, size: number, fan: [number, number][]) {
  const ux = Math.cos(ang), uy = Math.sin(ang);
  ctx.moveTo(x, y);
  ctx.lineTo(x - ux * size * 1.25, y - uy * size * 1.25);
  for (const [c, s] of fan) {
    ctx.moveTo(x, y);
    ctx.lineTo(x + (ux * c - uy * s) * size, y + (ux * s + uy * c) * size);
  }
}

const dandelion: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.2);
  const n = r < 18 ? 16 : r < 42 ? 34 : 60;
  const pts = sphere(n);
  const fan = r < 18 ? null : r < 42 ? FAN3 : FAN5;
  const R = r * 0.56;
  const cy = -r * 0.2;
  const spin = time * 0.32, cs = Math.cos(spin), ss = Math.sin(spin);
  const tilt = 0.42, ct = Math.cos(tilt), st = Math.sin(tilt);
  const lw = thin(r);
  const baseX = r * 0.06, baseY = r * 0.98;
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.rotate(0.05 * Math.sin(time * 0.6));
  ctx.translate(-baseX, -baseY);
  // the stem
  ctx.lineWidth = lw * 1.25;
  ctx.strokeStyle = grad(t, 1, 0.5 + 0.15 * k);
  ctx.beginPath();
  ctx.moveTo(0, cy + R * 0.1);
  ctx.quadraticCurveTo(r * 0.12, r * 0.45, baseX, baseY);
  ctx.stroke();
  // a faint puff behind the stalks, so even a tiny head reads as a ball
  ctx.fillStyle = grad(t, 0.6, r < 18 ? 0.16 : 0.06 + 0.03 * k);
  ctx.beginPath(); ctx.arc(0, cy, R * 0.92, 0, TAU); ctx.fill();
  // the seed head: stalks + parachute tips, banded by depth (back = faint)
  ctx.lineWidth = lw * 0.85;
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.strokeStyle = grad(t, 1 - f, (0.14 + 0.74 * f * f) * (0.85 + 0.15 * k));
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x0 = pts[3 * i]!, y0 = pts[3 * i + 1]!, z0 = pts[3 * i + 2]!;
      const x1 = x0 * cs + z0 * ss, z1 = -x0 * ss + z0 * cs;
      const y2 = y0 * ct - z1 * st, z2 = y0 * st + z1 * ct;
      if (bucket((z2 + 1) * 0.5) !== b) continue;
      const sx = x1 * R, sy = -y2 * R;
      ctx.moveTo(sx * 0.14, cy + sy * 0.14);
      const ex = sx * 0.84, ey = cy + sy * 0.84;
      ctx.lineTo(ex, ey);
      if (fan) {
        const l2 = Math.sqrt(x1 * x1 + y2 * y2);
        const ux = l2 > 1e-3 ? x1 / l2 : 1, uy = l2 > 1e-3 ? -y2 / l2 : 0;
        const len = r * 0.12 * (0.45 + 0.55 * l2);
        for (const [c, s] of fan) {
          ctx.moveTo(ex, ey);
          ctx.lineTo(ex + (ux * c - uy * s) * len, ey + (ux * s + uy * c) * len);
        }
      }
    }
    ctx.stroke();
  }
  ctx.fillStyle = grad(t, 0, 0.85);
  ctx.beginPath(); ctx.arc(0, cy, Math.max(1, r * 0.065), 0, TAU); ctx.fill();
  ctx.restore();
  // one or two seeds drifting off on the wind
  const loose = r < 18 ? 1 : 2;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = lw * 0.85;
  for (let q = 0; q < loose; q++) {
    const u = frac(time / 6.5 + q * 0.5 + 0.13);
    const alpha = smoothstep(0, 0.12, u) * (1 - smoothstep(0.62, 1, u));
    if (alpha < 0.02) continue;
    const dir = q === 0 ? -0.5 : -1.15, away = q === 0 ? -0.15 : -0.45;
    const sx = Math.cos(dir) * R * 0.96, sy = cy + Math.sin(dir) * R * 0.96;
    const d = r * 0.46 * u;
    const wob = Math.sin(u * 5 + q * 2) * r * 0.04;
    const x = sx + Math.cos(away) * d - Math.sin(away) * wob;
    const y = sy + Math.sin(away) * d + Math.cos(away) * wob;
    ctx.strokeStyle = grad(t, 0.15, alpha * (0.75 + 0.2 * k));
    ctx.beginPath();
    seed(ctx, x, y, -Math.PI / 2 + 0.35 * Math.sin(time * 1.7 + q * 2.1), r * 0.1, fan ?? FAN3);
    ctx.stroke();
  }
  ctx.restore();
};

/* ------------------------------------------------------------------- wave */

// The curl is a log spiral around (WX, WY), shrinking from the back of the wave into the eye.
const WX = 0.16, WY = -0.02, WA = -Math.PI, WB = 0.8 * Math.PI, WR = 0.95, WG = 0.2, WW = 0.42;
const waveRho = (a: number) => WR * Math.exp(-WG * (a - WA));
const waveInner = (a: number) => waveRho(a) - WW * Math.pow(Math.max(0, 1 - (a - WA) / (WB - WA)), 1.3);
const waterY = (x: number, ripple: number) => 0.45 - 0.03 * x + 0.025 * Math.sin(x * 9 + ripple);

/**
 * The wave in r units: back, crest, lip curling into the eye and out again, the face, the rippled
 * water line. With `close` it also runs along the sea floor, so it can be filled and clipped.
 */
function waveOutline(ctx: CanvasRenderingContext2D, r: number, seg: number, ripple: number, close: boolean) {
  ctx.moveTo(-0.82 * r, 0.6 * r);
  ctx.bezierCurveTo(-0.88 * r, 0.38 * r, -0.84 * r, 0.17 * r, (WX - WR) * r, WY * r);
  for (let j = 1; j <= seg; j++) {
    const a = WA + (j / seg) * (WB - WA);
    const p = waveRho(a);
    ctx.lineTo((WX + Math.cos(a) * p) * r, (WY + Math.sin(a) * p) * r);
  }
  for (let j = seg; j >= 0; j--) {
    const a = WA + (j / seg) * (WB - WA);
    const p = waveInner(a);
    ctx.lineTo((WX + Math.cos(a) * p) * r, (WY + Math.sin(a) * p) * r);
  }
  const x0 = -0.36, x1 = 0.84;
  ctx.bezierCurveTo(-0.42 * r, 0.14 * r, -0.44 * r, 0.34 * r, x0 * r, waterY(x0, ripple) * r);
  const n = Math.max(6, Math.round(seg * 0.5));
  for (let j = 1; j <= n; j++) {
    const x = x0 + (j / n) * (x1 - x0);
    ctx.lineTo(x * r, waterY(x, ripple) * r);
  }
  if (close) {
    ctx.quadraticCurveTo(0.9 * r, 0.58 * r, 0.7 * r, 0.64 * r);
    ctx.lineTo(-0.7 * r, 0.66 * r);
    ctx.closePath();
  }
}

const wave: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.22);
  const seg = r < 18 ? 18 : r < 42 ? 28 : 40;
  const ds = r < 18 ? 0.2 : r < 42 ? 0.13 : 0.09;
  const scroll = frac(time * 0.32);
  const ripple = -time * 2.2;
  ctx.save();
  ctx.translate(0, Math.sin(time * 0.9) * r * 0.025);
  ctx.rotate(0.04 * Math.sin(time * 0.6));
  ctx.lineJoin = 'round';
  ctx.beginPath();
  waveOutline(ctx, r, seg, ripple, true);
  ctx.fillStyle = grad(t, 1, 0.08);
  ctx.fill();
  ctx.save();
  ctx.clip();
  // flow stripes: bands that follow the curl and scroll outward from the eye
  const a0 = WA - 0.85 * Math.PI;
  const sMin = 0.3, sMax = 1.25;
  const count = Math.ceil((sMax - sMin) / ds);
  const steps = seg + 8;
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.fillStyle = grad(t, 1 - f, (0.2 + 0.68 * f) * (0.86 + 0.14 * k));
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const s = sMin + (i + scroll) * ds;
      const v = 0.25 + 0.75 * smoothstep(sMin, 1.05, s) * (0.55 + 0.45 * Math.sin(i * 1.9 + 0.5));
      if (bucket(v) !== b) continue;
      const s2 = s - ds * 0.5;
      for (let j = 0; j <= steps; j++) {
        const a = a0 + (j / steps) * (WB - a0);
        const p = waveRho(a) * s;
        j ? ctx.lineTo((WX + Math.cos(a) * p) * r, (WY + Math.sin(a) * p) * r) : ctx.moveTo((WX + Math.cos(a) * p) * r, (WY + Math.sin(a) * p) * r);
      }
      for (let j = steps; j >= 0; j--) {
        const a = a0 + (j / steps) * (WB - a0);
        const p = waveRho(a) * s2;
        ctx.lineTo((WX + Math.cos(a) * p) * r, (WY + Math.sin(a) * p) * r);
      }
      ctx.closePath();
    }
    ctx.fill();
  }
  ctx.restore();
  // the outline along the top (the sea floor stays open)
  ctx.lineWidth = thin(r);
  ctx.strokeStyle = grad(t, 0, 0.62 + 0.28 * k);
  ctx.beginPath();
  waveOutline(ctx, r, seg, ripple, false);
  ctx.stroke();
  // foam: spray leaving the crest, plus a few flecks riding the water line
  const spray = r < 18 ? 2 : r < 42 ? 4 : 7;
  const flecks = r < 18 ? 0 : r < 42 ? 2 : 3;
  for (let g = 0; g < 2; g++) {
    ctx.fillStyle = grad(t, 0, g ? 0.95 : 0.5);
    ctx.beginPath();
    for (let i = 0; i < spray; i++) {
      const u = frac(time * (0.32 + 0.1 * hashA(i + 0.7)) + hashB(i * 2.3));
      if ((u < 0.5 ? 1 : 0) !== g) continue;
      const a = -0.75 * Math.PI + (i / Math.max(1, spray - 1)) * 0.7 * Math.PI;
      const p = waveRho(a) + 0.04 + 0.16 * u;
      const x = (WX + Math.cos(a) * p) * r, y = (WY + Math.sin(a) * p - 0.05 * u) * r;
      const rad = Math.max(0.55, r * 0.03 * (1 - 0.55 * u));
      ctx.moveTo(x + rad, y); ctx.arc(x, y, rad, 0, TAU);
    }
    for (let i = 0; i < flecks; i++) {
      if (g !== (i % 2)) continue;
      const x = frac(0.3 * i + time * 0.06) * 1.1 - 0.3;
      const y = waterY(x, ripple) - 0.05;
      const rad = Math.max(0.55, r * 0.022);
      ctx.moveTo(x * r + rad, y * r); ctx.arc(x * r, y * r, rad, 0, TAU);
    }
    ctx.fill();
  }
  ctx.restore();
};

/* -------------------------------------------------------------- honeycomb */

const HEX: [number, number][] = [];
for (let i = 0; i < 6; i++) HEX.push([Math.cos(Math.PI / 6 + (i * Math.PI) / 3), Math.sin(Math.PI / 6 + (i * Math.PI) / 3)]);
/** Cells of a round comb patch, in cell units (centre distance from the middle in `d`). */
const COMB: Record<string, { x: number; y: number; d: number; id: number }[]> = {};
function comb(reach: number) {
  const key = reach.toFixed(2);
  let cells = COMB[key];
  if (cells) return cells;
  cells = [];
  const m = Math.ceil(reach) + 2;
  for (let q = -m; q <= m; q++) {
    for (let s = -m; s <= m; s++) {
      const x = Math.sqrt(3) * (q + s / 2), y = 1.5 * s;
      const d = Math.sqrt(x * x + y * y);
      if (d <= reach) cells.push({ x, y, d, id: q * 31 + s * 7 });
    }
  }
  return (COMB[key] = cells);
}

const honeycomb: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.22);
  const h = r * (r < 18 ? 0.29 : r < 42 ? 0.2 : 0.15);
  const cells = comb((r * 0.8) / h);
  const reach = (r * 0.8) / h;
  const dx = Math.cos(0.6), dy = Math.sin(0.6);
  ctx.save();
  ctx.rotate(0.1 * Math.sin(time * 0.25));
  ctx.lineJoin = 'round';
  // honey: a light travelling across the filled cells
  const inner = h * 0.74;
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.fillStyle = grad(t, 1 - f, 0.12 + 0.78 * f * (0.85 + 0.15 * k));
    ctx.beginPath();
    for (const c of cells) {
      if (hashB(c.id * 0.37 + 1.3) < 0.24) continue; // some cells stay empty
      const x = c.x * h, y = c.y * h;
      const w = 0.5 + 0.5 * Math.sin(((x * dx + y * dy) / r) * 2.6 - time * 1.5);
      const edge = 1 - smoothstep(reach - 1.3, reach + 0.2, c.d);
      if (bucket((0.15 + 0.85 * w * w * w) * edge) !== b) continue;
      ctx.moveTo(x + HEX[0]![0] * inner, y + HEX[0]![1] * inner);
      for (let i = 1; i < 6; i++) ctx.lineTo(x + HEX[i]![0] * inner, y + HEX[i]![1] * inner);
      ctx.closePath();
    }
    ctx.fill();
  }
  // the walls
  ctx.lineWidth = thin(r);
  for (let g = 0; g < 2; g++) {
    ctx.strokeStyle = grad(t, g ? 0.1 : 0.6, (g ? 0.62 : 0.3) + 0.2 * k);
    ctx.beginPath();
    for (const c of cells) {
      const outer = c.d > reach - 1.2 ? 0 : 1;
      if (outer !== g) continue;
      const x = c.x * h, y = c.y * h;
      ctx.moveTo(x + HEX[0]![0] * h, y + HEX[0]![1] * h);
      for (let i = 1; i < 6; i++) ctx.lineTo(x + HEX[i]![0] * h, y + HEX[i]![1] * h);
      ctx.closePath();
    }
    ctx.stroke();
  }
  // a glint in the brightest cells
  if (r >= 42) {
    ctx.fillStyle = grad(t, 0, 0.9);
    ctx.beginPath();
    for (const c of cells) {
      if (hashB(c.id * 0.37 + 1.3) < 0.24) continue;
      const x = c.x * h, y = c.y * h;
      const w = 0.5 + 0.5 * Math.sin(((x * dx + y * dy) / r) * 2.6 - time * 1.5);
      if (w < 0.82 || c.d > reach - 1) continue;
      const gx = x - h * 0.28, gy = y - h * 0.26, gr = Math.max(0.6, h * 0.09);
      ctx.moveTo(gx + gr, gy); ctx.arc(gx, gy, gr, 0, TAU);
    }
    ctx.fill();
  }
  ctx.restore();
};

/* ----------------------------------------------------------------- clover */

/* A heart-shaped leaf in unit length: point at the stem (0, 0), lobes out at x = 1, notch at 0.78. */
const HEART = [0, 0, 0.16, -0.24, 0.46, -0.62, 0.8, -0.5, 1.1, -0.38, 1.02, -0.05, 0.78, 0, 1.02, 0.05, 1.1, 0.38, 0.8, 0.5, 0.46, 0.62, 0.16, 0.24, 0, 0];
const HP = new Float64Array(HEART.length);

/** One leaf along the current turn, length `L`; `sc` shrinks it around its middle (the inner contour). */
function heart(ctx: CanvasRenderingContext2D, L: number, sc = 1) {
  for (let i = 0; i < HEART.length; i += 2) {
    const x = (0.5 + (HEART[i]! - 0.5) * sc) * L, y = HEART[i + 1]! * sc * L;
    HP[i] = X(x, y); HP[i + 1] = Y(x, y);
  }
  ctx.moveTo(HP[0]!, HP[1]!);
  for (let i = 2; i < HP.length; i += 6) ctx.bezierCurveTo(HP[i]!, HP[i + 1]!, HP[i + 2]!, HP[i + 3]!, HP[i + 4]!, HP[i + 5]!);
}

const clover: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.22);
  const four = r >= 42;
  const n = four ? 4 : 3;
  const L = r * (four ? 0.53 : 0.56);
  const cy = -r * 0.16;
  const baseX = r * 0.16, baseY = r * 0.94;
  const lw = thin(r);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // the whole plant sways from the foot of its stem
  ctx.translate(baseX, baseY);
  ctx.rotate(0.07 * Math.sin(time * 0.7));
  ctx.translate(-baseX, -baseY);
  ctx.lineWidth = lw * 1.3;
  ctx.strokeStyle = grad(t, 1, 0.55 + 0.15 * k);
  ctx.beginPath();
  ctx.moveTo(0, cy);
  ctx.quadraticCurveTo(r * 0.02, r * 0.5, baseX, baseY);
  ctx.stroke();
  ctx.translate(0, cy);
  ctx.lineWidth = lw;
  for (let i = 0; i < n; i++) {
    const a = four ? -0.75 * Math.PI + i * (Math.PI / 2) : -Math.PI / 2 + i * (TAU / 3);
    const breathe = Math.sin(time * 1.1 + i * 1.7);
    const len = L * (0.96 + 0.05 * breathe) * (0.97 + 0.04 * k);
    const f = i / (n - 1);
    turnTo(a + 0.05 * Math.sin(time * 0.9 + i * 2.2));
    ctx.strokeStyle = grad(t, f * 0.7, (0.72 + 0.16 * breathe) * (0.86 + 0.14 * k));
    ctx.beginPath();
    heart(ctx, len);
    ctx.stroke();
    if (r >= 18) {
      // the mid vein, and on big tiles a second, inner contour
      ctx.strokeStyle = grad(t, 0.3 + f * 0.6, (0.34 + 0.1 * breathe) * (0.86 + 0.14 * k));
      ctx.beginPath();
      ctx.moveTo(X(0.1 * len, 0), Y(0.1 * len, 0));
      ctx.lineTo(X(0.7 * len, 0), Y(0.7 * len, 0));
      if (four) heart(ctx, len, 0.62);
      ctx.stroke();
    }
  }
  ctx.fillStyle = grad(t, 0, 0.85);
  ctx.beginPath(); ctx.arc(0, 0, Math.max(0.8, r * 0.035), 0, TAU); ctx.fill();
  ctx.restore();
};

export const iconsA: Record<'daisy' | 'tree_rings' | 'fireflies' | 'nautilus' | 'dandelion' | 'wave' | 'honeycomb' | 'clover', IconDraw> = {
  daisy,
  tree_rings: treeRings,
  fireflies,
  nautilus,
  dandelion,
  wave,
  honeycomb,
  clover,
};
