/*
 * Maths and colour helpers shared by the Bloom Wall engine and its 16 icons.
 *
 * The easing curves and the two hash functions are fixed on purpose: the hashes
 * decide where every tile goes, so the same canvas size always gives the same wall.
 */
import type { Palette, RGB } from './palettes';

export const TAU = Math.PI * 2;
export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
export const clamp01 = (v: number) => clamp(v, 0, 1);
export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
export const smootherstep = (x: number) => {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOutCubic = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeInOutQuart = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
};

/** Two cheap deterministic hashes, 0..1. */
export const hashA = (x: number) => { const v = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };
export const hashB = (x: number) => { const v = Math.sin(x * 127.1 + 311.7) * 43758.5453123; return v - Math.floor(v); };

export const hexRGB = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const rgbHex = (c: RGB) => '#' + ((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1);

/**
 * A palette tinted by how awake a tile is: 0 = the sleeping grey, 1 = full colour.
 * `ramp` holds 6 colours: 0..4 run primary -> secondary, 5 is the glow colour.
 */
export interface Tint {
  colors: { primary: string; secondary: string; accent: string };
  /** 0..1, how strong the halo behind an icon may be */
  haloStrength: number;
  ramp: RGB[];
  /** rgba() strings, cached per ramp index and alpha step */
  cache: (string | undefined)[];
}

export interface Tinter {
  (paletteIndex: number, saturation: number): Tint;
  palettes: readonly Palette[];
}

/** Makes a tint lookup for a set of palettes. 13 saturation steps, cached. */
export function createTinter(palettes: readonly Palette[], grey: Palette): Tinter {
  const cache: Tint[] = [];
  const g = { p: hexRGB(grey.primary), s: hexRGB(grey.secondary), a: hexRGB(grey.accent), glow: hexRGB(grey.glow) };
  const rgb = palettes.map((p) => ({ p: hexRGB(p.primary), s: hexRGB(p.secondary), a: hexRGB(p.accent), glow: hexRGB(p.glow) }));
  const tint = ((paletteIndex: number, saturation: number) => {
    const step = Math.round(clamp01(saturation) * 12);
    const key = paletteIndex * 13 + step;
    const hit = cache[key];
    if (hit) return hit;
    const c = rgb[paletteIndex]!;
    const u = step / 12;
    const mix = (from: RGB, to: RGB): RGB => [0, 1, 2].map((i) => Math.round(to[i]! + (from[i]! - to[i]!) * u)) as RGB;
    const prim = mix(c.p, g.p);
    const sec = mix(c.s, g.s);
    const acc = mix(c.a, g.a);
    const glow = mix(c.glow, g.glow);
    const p = palettes[paletteIndex]!;
    const colors = u >= 1
      ? { primary: p.primary, secondary: p.secondary, accent: p.accent }
      : { primary: rgbHex(prim), secondary: rgbHex(sec), accent: rgbHex(acc) };
    const ramp: RGB[] = [];
    for (let i = 0; i < 6; i++) {
      ramp.push(i === 5 ? glow : ([0, 1, 2].map((k) => Math.round(prim[k]! + (sec[k]! - prim[k]!) * (i / 4))) as RGB));
    }
    return (cache[key] = { colors, haloStrength: u * u, ramp, cache: new Array(6 * 33) });
  }) as Tinter;
  tint.palettes = palettes;
  return tint;
}

/** Ramp colour `index` (0..5) at `alpha`, as a cached rgba() string. */
export function rampColor(t: Tint, index: number, alpha: number): string {
  const a = Math.round(clamp01(alpha) * 32);
  const key = index * 33 + a;
  const hit = t.cache[key];
  if (hit !== undefined) return hit;
  const c = t.ramp[index]!;
  return (t.cache[key] = `rgba(${c[0]},${c[1]},${c[2]},${(a / 32).toFixed(4)})`);
}
/** Colour along the primary -> secondary ramp, pos 0..1. */
export const grad = (t: Tint, pos: number, alpha: number) => rampColor(t, Math.round(clamp01(pos) * 4), alpha);
/** Draw in 4 alpha bands (4 strokes) instead of hundreds of separate ones. */
export const bucket = (v: number) => Math.min(3, Math.floor(clamp01(v) * 4));

/** The soft glow disc behind an icon. Scales with how awake the tile is. */
export function halo(ctx: CanvasRenderingContext2D, r: number, t: Tint, k: number, strength = 0.24) {
  const e = strength * t.haloStrength;
  if (e < 0.01) return;
  const outer = r * (1.28 + 0.1 * k);
  const g = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, outer);
  g.addColorStop(0, rampColor(t, 5, e * (0.78 + 0.34 * k)));
  g.addColorStop(0.55, grad(t, 1, e * 0.36 * (0.8 + 0.25 * k)));
  g.addColorStop(1, rampColor(t, 5, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, outer, 0, TAU);
  ctx.fill();
}
