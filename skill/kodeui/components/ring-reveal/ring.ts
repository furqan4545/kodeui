/*
 * Ring Reveal engine: a soft ring opens from a point and darkens everything behind it,
 * then folds back into that point. Canvas 2D, no React, no other files needed:
 * the few lines of maths it uses are kept here so this folder can be copied on its own.
 *
 * Open: the ring reaches the far corner in 0.85 s (0.588 s when you come back mid-fold).
 * Fold: the far edge goes first, the area by the origin last, up to 2.45 s.
 * Reduced motion: no ring, just a 0.25 s fade in and a 0.45 s fade out.
 */

// ------------------------------------------------------------------ maths

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const clamp01 = (v: number) => clamp(v, 0, 1);
const smootherstep = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);

export const RING_OPEN_SECONDS = 0.85;
export const RING_REOPEN_SECONDS = 0.588;
export const RING_FOLD_SECONDS = 2.45;

/** How uncovered a point at normalised distance d is, `elapsed` s into the opening. */
export function openCover(d: number, elapsed: number, dur: number = RING_OPEN_SECONDS): number {
  if (elapsed <= 0 || dur <= 0) return 0;
  if (elapsed >= dur) return 1;
  return smootherstep((easeOutCubic(elapsed / dur) * 1.42 - clamp01(d)) / 0.42);
}

/** How uncovered a point at normalised distance d is, `elapsed` s into the fold. */
export function foldCover(d: number, elapsed: number): number {
  if (elapsed <= 0) return 1;
  if (elapsed >= RING_FOLD_SECONDS) return 0;
  const lead = (1 - d) * 0.16;
  return 1 - smootherstep((clamp01(elapsed / RING_FOLD_SECONDS) - lead) / Math.max(0.05, 0.9 - d * 0.32 - lead));
}

/** Reduced motion fold: a plain 0.45 s fade. */
export const plainFade = (from: number, t: number) => (from <= 0 ? 0 : Math.max(0, from * (1 - smootherstep(t / 0.45))));

function readSnapshot(table: ArrayLike<number>, d: number): number {
  const x = clamp(d, 0, 1) * 32;
  const i = Math.floor(x);
  const f = x - i;
  return table[i]! * (1 - f) + table[Math.min(32, i + 1)]! * f;
}

/** Three close stops for the dark diagonal: the colour, a touch lighter in the middle, almost the colour at the end. */
function backdropStops(color: string): [string, string, string] {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return [color, color, color];
  let hex = m[1]!;
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  const n = parseInt(hex, 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const lift = (by: number) => '#' + rgb.map((v) => Math.min(255, v + by).toString(16).padStart(2, '0')).join('');
  return [lift(0), lift(6), lift(1)];
}

// ------------------------------------------------------------------ engine
export type RingState = 'idle' | 'active' | 'fading';

export interface RingEngineOptions {
  /** Where the ring starts, in the canvas's CSS px. Read when it opens and on resize. Default: (50 %, 24 %). */
  origin?: () => { x: number; y: number };
  /** The colour behind the ring. Default: the KodeUI night, #060c09. */
  color?: string;
  /** Called when a fold has finished and the canvas is clear. */
  onIdle?: () => void;
}

export class RingEngine {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D | null;
  state: RingState = 'idle';
  timeScale = 1;
  fastFade = false;
  speed = 1;
  w = 0; h = 0; dpr = 1;
  ox = 512; oy = 180; reach = 900;
  /** came back while folding */
  again = false;
  inSnap: Float32Array | null = null;
  outSnap: Float32Array | null = null;
  /** the backdrop's alpha and its in / out clocks */
  alpha = 0; inT = 0; inFrom = 0; outT = 0; outFrom = 0;
  quality = 0; frameAvg = 0; frames = 0;

  private opts: RingEngineOptions;
  private stops: [string, string, string];
  private raf: number | null = null;
  private lastTs: number | null = null;
  private mq: MediaQueryList | null;
  private ro: ResizeObserver | null = null;
  private readonly onResize = () => { this.measure(); if (this.state !== 'idle') this.paint(); };
  private readonly onVisibility = () => {
    if (document.visibilityState === 'hidden') this.stop();
    else if (this.state !== 'idle') this.start();
  };

  constructor(canvas: HTMLCanvasElement, opts: RingEngineOptions = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = opts;
    this.stops = backdropStops(opts.color ?? '#060c09');
    this.mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (typeof window !== 'undefined') window.addEventListener('resize', this.onResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(this.onResize);
      this.ro.observe(canvas);
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisibility);
  }

  get reduced(): boolean { return !!(this.mq && this.mq.matches); }

  setActive(on: boolean): void {
    if (on) {
      this.measure();
      if (this.state === 'idle') {
        this.again = false; this.inSnap = this.outSnap = null; this.speed = 1;
        this.alpha = 0; this.inT = 0; this.inFrom = 0; this.outT = 0; this.outFrom = 0;
        this.state = 'active';
      } else if (this.state === 'fading') {
        this.again = true; this.speed = 1;
        this.inSnap = this.coverTable(); this.outSnap = null;
        this.inFrom = this.alpha; this.inT = 0;
        this.state = 'active';
      }
      this.start();
    } else if (this.state === 'active') {
      this.outSnap = this.coverTable(); this.inSnap = null;
      this.outFrom = this.alpha; this.outT = 0;
      this.state = 'fading';
      this.start();
    }
  }

  setFastFade(on: boolean): void { this.fastFade = !!on; }
  setOrigin(origin: (() => { x: number; y: number }) | undefined): void { this.opts.origin = origin; }
  setColor(color: string | undefined): void {
    this.stops = backdropStops(color ?? '#060c09');
    if (this.state !== 'idle') this.paint();
  }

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

  measure(): void {
    const rect = this.canvas.getBoundingClientRect();
    const win = typeof window !== 'undefined' ? window : null;
    let w = rect.width || (win && win.innerWidth) || 1024;
    let h = rect.height || (win && win.innerHeight) || 768;
    const dpr = this.quality >= 1 ? 1 : clamp((win && win.devicePixelRatio) || 1, 1, 2);
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    this.w = w; this.h = h; this.dpr = dpr;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (this.canvas.width !== pw) this.canvas.width = pw;
    if (this.canvas.height !== ph) this.canvas.height = ph;
    const o = this.opts.origin ? this.opts.origin() : null;
    this.ox = o ? clamp(o.x, 0, w) : w * 0.5;
    this.oy = o ? clamp(o.y, 0, h) : h * 0.24;
    const { ox, oy } = this;
    this.reach = Math.max(1, Math.hypot(ox, oy), Math.hypot(w - ox, oy), Math.hypot(ox, h - oy), Math.hypot(w - ox, h - oy));
  }

  /** How uncovered the backdrop is at normalised distance d (0 at the origin, 1 at the far corner). */
  cover(d: number): number {
    d = clamp01(d);
    if (this.state === 'idle') return 0;
    if (this.reduced) return clamp01(this.alpha);
    if (this.state === 'active') {
      const r = openCover(d, this.inT, this.again ? RING_REOPEN_SECONDS : RING_OPEN_SECONDS);
      return this.inSnap ? clamp01(Math.max(readSnapshot(this.inSnap, d), r)) : r;
    }
    return (this.outSnap ? readSnapshot(this.outSnap, d) : 1) * foldCover(d, this.outT);
  }

  coverTable(): Float32Array {
    const t = new Float32Array(33);
    for (let i = 0; i <= 32; i++) t[i] = this.cover(i / 32);
    return t;
  }

  start(): void {
    if (this.raf !== null || this.state === 'idle' || typeof document === 'undefined' || document.visibilityState === 'hidden') return;
    this.lastTs = null;
    const tick = (ts: number) => {
      this.raf = null;
      if (this.state === 'idle') return;
      const dt = Math.min(0.1, this.lastTs === null ? 1 / 60 : Math.max(0, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      if (this.step(dt) && (this.state as RingState) !== 'idle' && document.visibilityState !== 'hidden') this.raf = requestAnimationFrame(tick);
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
    if (this.state === 'idle') return false;
    const reduced = this.reduced;
    if (this.state === 'active') {
      const dur = reduced ? 0.25 : this.again ? 0.42 : RING_OPEN_SECONDS;
      this.inT += dt;
      this.alpha = reduced ? this.inFrom + (1 - this.inFrom) * easeOutCubic(this.inT / dur) : this.cover(0);
      const done = this.cover(1) >= 1;
      this.paint();
      return !done; // fully open is a still picture: the loop can sleep
    }
    const target = this.fastFade ? (reduced ? 2.25 : 4) : 1;
    this.speed += (target - this.speed) * Math.min(1, dt * 14);
    dt *= this.speed;
    this.outT += dt;
    this.alpha = reduced ? plainFade(this.outFrom, this.outT) : this.cover(0);
    let left = this.alpha;
    for (let i = 1; i <= 10; i++) left = Math.max(left, this.cover(i / 10));
    if (left <= 0.002) { this.finish(); return false; }
    this.paint();
    return true;
  }

  private finish(): void {
    this.again = false; this.inSnap = this.outSnap = null; this.alpha = 0;
    if (this.ctx) {
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.stop();
    this.state = 'idle';
    if (this.opts.onIdle) this.opts.onIdle();
  }

  paint(): void {
    const ctx = this.ctx;
    if (!ctx || this.w <= 0 || this.h <= 0) return;
    const startedAt = performance.now();
    const { w, h, dpr } = this;
    const reduced = this.reduced;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const r0 = this.cover(0), r1 = this.cover(1);
    if (r0 > 0.002 || r1 > 0.002) {
      ctx.save();
      const open = reduced || (r0 >= 0.999 && r1 >= 0.999);
      if (reduced) ctx.globalAlpha = clamp01(r0);
      const diag = ctx.createLinearGradient(0, 0, w, h);
      diag.addColorStop(0, this.stops[0]);
      diag.addColorStop(0.5, this.stops[1]);
      diag.addColorStop(1, this.stops[2]);
      ctx.fillStyle = diag; ctx.fillRect(0, 0, w, h);
      const light = ctx.createRadialGradient(w * 0.5, h * 0.44, 0, w * 0.5, h * 0.44, Math.max(w, h) * 0.58);
      light.addColorStop(0, 'rgba(232, 241, 235, 0.025)');
      light.addColorStop(0.6, 'rgba(232, 241, 235, 0.008)');
      light.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = light; ctx.fillRect(0, 0, w, h);
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.24, w * 0.5, h * 0.5, Math.max(w, h) * 0.74);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(0, 0, 0, 0.36)');
      ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
      if (!open) {
        // cut the backdrop with the ring: a radial mask from the origin
        ctx.globalCompositeOperation = 'destination-in';
        const mask = ctx.createRadialGradient(this.ox, this.oy, 0, this.ox, this.oy, this.reach);
        for (let i = 0; i <= 10; i++) mask.addColorStop(i / 10, `rgba(0, 0, 0, ${this.cover(i / 10).toFixed(3)})`);
        ctx.fillStyle = mask;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }
    // slow frames (over 12 ms on average) drop to DPR 1
    const ms = performance.now() - startedAt;
    if (this.quality < 1) {
      this.frameAvg = this.frames === 0 ? ms : this.frameAvg * 0.88 + ms * 0.12;
      this.frames++;
      if (this.frames >= 24 && this.frameAvg > 12) {
        this.quality = 1; this.frames = 0; this.frameAvg = 0;
        if (this.dpr > 1) { this.measure(); this.paint(); }
      }
    }
  }
}

