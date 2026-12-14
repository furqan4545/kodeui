/*
 * Theme Switch engine: the knob, its light and its pixels, driven by two springs. No React.
 *
 * The knob runs on one spring, so it can be caught half way, thrown, or turned back at any
 * moment without a jump. Everything else is read from where the knob is and how fast it moves:
 * the colours, the pixels, and how much it stretches. The light that runs round the knob has
 * its own softer spring: on a click it always turns the same way, so clicking again and again
 * sends it round and round; on a drag it follows the knob both ways.
 * Reduced motion: the knob jumps, and the colours and the icon cross-fade in 0.22 s.
 */
import { drawPixels, smoothstep } from './pixels';

export type Theme = 'dark' | 'light';

// the drawing the sizes are taken from: a track 616 x 320 with a 286 px knob (theme-switch.css has the rest)
const TRACK_H = 320;
const TRACK_W = 616;
const KNOB = 286;
const TRAVEL = 307;
const KNOB_PIXELS = 33;

// knob spring (per second squared, per second): there in 0.25 s, 4 % past the end, then back
const KNOB_K = 177, KNOB_D = 18.6;
// past this much overshoot the end of the track pushes back harder
const WALL = 0.045, WALL_K = 120;
// light spring: it trails the knob and takes about 0.6 s to run round
const LIGHT_K = 56, LIGHT_D = 12;

/** Where the light sits, in degrees clockwise from the top: low on the left at night, on the right by day. */
const LIGHT_ANGLE: Record<Theme, number> = { dark: 203, light: 80 };

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const positionOf = (theme: Theme) => (theme === 'light' ? 1 : 0);

/** How light the page is when the knob is at `x` (0 = night end, 1 = day end). */
export const daylightAt = (x: number) => smoothstep((x - 0.28) / 0.46);

/** Past either end the knob gives a little, less and less the further you pull. */
function soften(x: number): number {
  const give = (over: number) => (over * 0.12) / (1 + 0.12 * over);
  return x < 0 ? -give(-x) : x > 1 ? 1 + give(x - 1) : x;
}

/** The knob's width and height (1 = at rest) for a position and a speed in travels per second. */
export function knobShape(x: number, speed: number): { sx: number; sy: number } {
  const half = KNOB / 2;
  const stretched = half * (1 + 0.15 * Math.tanh(Math.abs(speed) / 4));
  // it never goes more than 4 px past its resting place at the ends: it squashes there instead
  const room = Math.min(x, 1 - x) * TRAVEL + half + 4;
  const sx = clamp(Math.min(stretched, room) / half, 0.8, 1.15);
  return { sx, sy: sx > 1 ? 1 - (sx - 1) * 0.5 : 1 + (1 - sx) * 0.25 };
}

/** The first `rest` angle at or below `from`: the light always turns the same way on a click. */
export function turnTo(from: number, rest: number): number {
  return rest + 360 * Math.floor((from - rest + 1) / 360);
}

/** The `rest` angle closest to `from`. */
const nearest = (from: number, rest: number) => rest + 360 * Math.round((from - rest) / 360);

export interface SwitchParts {
  root: HTMLElement;
  /** moves along the track */
  knob: HTMLElement;
  /** stretches and squashes */
  shape: HTMLElement;
  canvas: HTMLCanvasElement;
}

interface Hold {
  id: number;
  startX: number;
  startPosition: number;
  /** the knob's travel in screen px, so it keeps up with the finger inside a scaled page */
  travel: number;
  /** true once the finger has moved far enough to be a drag and not a click */
  dragging: boolean;
  /** where the finger holds the knob */
  at: number;
  trail: { t: number; x: number }[];
}

/**
 * Which switch colours an element when several follow the same one (a header and a mobile menu, say).
 * The one in someone's hand leads, so the others, still catching up, can't flash the old colours.
 */
const lead = new WeakMap<HTMLElement, SwitchEngine>();

export class SwitchEngine {
  timeScale = 1;
  /** finds the element that gets `--ku-daylight` (0 to 1); asked on every frame, because it can be replaced */
  private readonly page: () => HTMLElement | null;
  private painted: HTMLElement | null = null;
  private readonly parts: SwitchParts;
  private readonly ctx: CanvasRenderingContext2D | null;

  private x: number; private v = 0; private to: number;
  private angle: number; private angleV = 0; private angleTo: number;
  private press = 0;
  private daylight: number;
  private progress: number;
  private hold: Hold | null = null;
  private down = false;

  private unit = 0;
  private density = 0;
  private nightInk = '#f4f3f8';
  private dayInk = '#3b3638';
  private raf = 0;
  private last = 0;
  private readonly reduce: MediaQueryList | null;
  private readonly forced: MediaQueryList | null;
  private readonly observer: ResizeObserver | null;
  private readonly onResize = () => { this.measure(); this.paint(); };

  constructor(parts: SwitchParts, theme: Theme, page: () => HTMLElement | null) {
    this.parts = parts;
    this.page = page;
    this.ctx = parts.canvas.getContext('2d');
    this.x = this.to = this.daylight = this.progress = positionOf(theme);
    this.angle = this.angleTo = LIGHT_ANGLE[theme];
    const media = (query: string) => (typeof window.matchMedia === 'function' ? window.matchMedia(query) : null);
    this.reduce = media('(prefers-reduced-motion: reduce)');
    // high contrast mode brings its own inks, so read them again when it goes on or off
    this.forced = media('(forced-colors: active)');
    this.forced?.addEventListener?.('change', this.onResize);
    this.observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(this.onResize);
    this.observer?.observe(parts.root);
    // moving the window to another screen can change the pixel density without changing the size
    window.addEventListener('resize', this.onResize);
    this.onResize();
    // a ref to an element around the switch is only set after this, so paint once more before the screen does
    this.start();
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.painted && lead.get(this.painted) === this) lead.delete(this.painted);
    this.observer?.disconnect();
    this.forced?.removeEventListener?.('change', this.onResize);
    window.removeEventListener('resize', this.onResize);
  }

  /** Let go of the knob without choosing. Returns null when it wasn't being dragged. */
  drop(): Theme | null { return this.hold ? this.release(this.hold.id, true) : null; }

  /** Read the size, the pixel density and the ink colours again. */
  measure(): void {
    const { root, canvas } = this.parts;
    this.unit = root.offsetHeight / TRACK_H;
    this.density = window.devicePixelRatio;
    const px = Math.max(1, Math.round(KNOB * this.unit * (this.density || 1)));
    // check both: a new canvas is 300 x 150, and 300 can be the right width
    if (canvas.width !== px || canvas.height !== px) canvas.width = canvas.height = px;
    const css = getComputedStyle(root);
    this.nightInk = css.getPropertyValue('--ku-ts-ink-night').trim() || this.nightInk;
    this.dayInk = css.getPropertyValue('--ku-ts-ink-day').trim() || this.dayInk;
  }

  /** Send the knob to a theme. Does nothing when it is already on its way there. */
  go(theme: Theme): void {
    if (this.hold?.dragging || this.to === positionOf(theme)) return;
    this.to = positionOf(theme);
    const page = this.page();
    if (page && lead.get(page)?.to !== this.to) lead.set(page, this);
    this.angleTo = turnTo(this.angle, LIGHT_ANGLE[theme]);
    this.start();
  }

  // ------------------------------------------------------------------ holding the knob

  /** A finger or the mouse button went down. */
  grab(id: number, clientX: number): void {
    if (this.hold) return;
    const page = this.page();
    if (page) lead.set(page, this);
    const width = this.parts.root.getBoundingClientRect().width;
    this.down = true;
    this.hold = {
      id, startX: clientX, startPosition: this.x, travel: Math.max(1, (width * TRAVEL) / TRACK_W),
      dragging: false, at: this.x, trail: [{ t: performance.now(), x: clientX }],
    };
    this.start();
  }

  /** It moved. `slop` is how far it may wander, in px, and still be a click. Returns true while it is a drag. */
  move(id: number, clientX: number, slop: number): boolean {
    const hold = this.hold;
    if (!hold || hold.id !== id) return false;
    if (!hold.dragging) {
      if (Math.abs(clientX - hold.startX) < slop) return false;
      // start from where the knob is now, so catching it half way doesn't make it jump
      hold.dragging = true;
      hold.startX = clientX;
      hold.startPosition = this.x;
    }
    hold.at = soften(hold.startPosition + (clientX - hold.startX) / hold.travel);
    const now = performance.now();
    hold.trail.push({ t: now, x: clientX });
    while (hold.trail.length > 2 && now - hold.trail[0]!.t > 80) hold.trail.shift();
    this.start();
    return true;
  }

  /** Let go. Returns the theme the knob was thrown towards, or null when it was only a click. */
  release(id: number, cancelled = false): Theme | null {
    const hold = this.hold;
    if (!hold || hold.id !== id) return null;
    this.hold = null;
    this.down = false;
    this.start();
    if (!hold.dragging) return null;

    const first = hold.trail[0], last = hold.trail[hold.trail.length - 1];
    if (!first || !last) return null;
    const still = performance.now() - last.t > 60;
    const speed = still || last.t - first.t < 8 ? 0 : (last.x - first.x) / hold.travel / ((last.t - first.t) / 1000);
    this.v = clamp(speed, -6, 6);
    // where it would coast to on its own decides the side, so a quick flick is enough
    const theme: Theme = cancelled ? (this.to === 1 ? 'light' : 'dark') : this.x + speed * 0.099 > 0.5 ? 'light' : 'dark';
    this.to = positionOf(theme);
    // stay on the turn the light is on, so it goes back the way it came
    this.angleTo = LIGHT_ANGLE[theme] + nearest(this.angleTo, this.heldAngle()) - this.heldAngle();
    return theme;
  }

  /** Where the light belongs while the knob is held: part of the way between its two resting places. */
  private heldAngle(): number {
    return LIGHT_ANGLE.dark + (LIGHT_ANGLE.light - LIGHT_ANGLE.dark) * clamp(this.x, 0, 1);
  }

  // ------------------------------------------------------------------ frames

  /** Ask for frames until everything is at rest. */
  start(): void {
    if (this.raf) return;
    // the window may have moved to a screen with another pixel density
    if (window.devicePixelRatio !== this.density) this.measure();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    const real = clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;
    const more = this.advance(real * this.timeScale, real);
    this.paint();
    this.raf = more ? requestAnimationFrame(this.tick) : 0;
  };

  /** Move everything on by `dt` seconds. Returns false once it has all come to rest. */
  private advance(dt: number, real: number): boolean {
    const held = this.hold?.dragging ? this.hold : null;
    const plain = !!this.reduce?.matches;

    if (held) {
      // the finger moves in real time, also when timeScale slows everything else down
      if (real > 0) this.v += ((held.at - this.x) / real - this.v) * (1 - Math.exp(-real / 0.05));
      this.x = held.at;
      this.angleTo = nearest(this.angle, this.heldAngle());
    } else if (plain) {
      this.x = this.to;
      this.v = 0;
    }
    if (plain) {
      this.angle = this.angleTo;
      this.angleV = 0;
    }

    // small fixed steps keep the springs the same on a 60 Hz and a 120 Hz screen
    const steps = Math.ceil(dt * 240);
    const h = steps ? dt / steps : 0;
    for (let i = 0; i < steps && !plain; i++) {
      if (!held) {
        const past = Math.max(0, (this.x < 0 ? -this.x : this.x - 1) - WALL);
        this.v += (-KNOB_K * (1 + past * WALL_K) * (this.x - this.to) - KNOB_D * this.v) * h;
        this.x += this.v * h;
      }
      this.angleV += (-LIGHT_K * (this.angle - this.angleTo) - LIGHT_D * this.angleV) * h;
      this.angle += this.angleV * h;
    }

    const fade = (from: number, to: number, seconds: number) => to + (from - to) * Math.exp(-dt / seconds);
    this.press = fade(this.press, this.down ? 1 : 0, 0.05);

    const light = daylightAt(this.x);
    if (plain) {
      const most = dt / 0.22;
      this.daylight += clamp(light - this.daylight, -most, most);
      this.progress = this.daylight;
    } else {
      this.daylight = light;
      // the pixels break up with the knob, then drop in one by one just after it has landed
      const aim = clamp(this.x, 0, 1);
      const landing = (aim - this.progress) * (this.progress - 0.5) > 0;
      this.progress = fade(this.progress, aim, landing ? 0.03 + 0.24 * Math.abs(this.progress - 0.5) : 0.012);
    }

    if (held || this.down) return true;
    const resting =
      Math.abs(this.x - this.to) < 0.0006 && Math.abs(this.v) < 0.01 &&
      Math.abs(this.angle - this.angleTo) < 0.1 && Math.abs(this.angleV) < 1 &&
      this.press < 0.01 && Math.abs(this.progress - this.to) < 0.001 && Math.abs(this.daylight - this.to) < 0.001;
    if (!resting) return true;

    this.x = this.daylight = this.progress = this.to;
    this.v = this.angleV = this.press = 0;
    this.angle = this.angleTo = LIGHT_ANGLE[this.to === 1 ? 'light' : 'dark'];
    return false;
  }

  private paint(): void {
    const { root, knob, shape, canvas } = this.parts;
    const plain = !!this.reduce?.matches;
    const { sx, sy } = plain ? { sx: 1, sy: 1 } : knobShape(this.x, this.v);
    const dip = 1 - 0.035 * this.press;

    knob.style.transform = `translate3d(${(this.x * TRAVEL * this.unit).toFixed(2)}px, 0, 0)`;
    shape.style.transform = `scale(${(sx * dip).toFixed(4)}, ${(sy * dip).toFixed(4)})`;
    canvas.style.transform = `scale(${dip.toFixed(4)})`;
    root.style.setProperty('--ku-ts-day', this.daylight.toFixed(4));
    root.style.setProperty('--ku-ts-angle', `${this.angle.toFixed(2)}deg`);
    const page = this.page();
    if (page) {
      if (!lead.has(page)) lead.set(page, this);
      if (lead.get(page) === this) page.style.setProperty('--ku-daylight', this.daylight.toFixed(4));
    }
    this.painted = page;

    if (this.ctx && this.unit > 0) {
      // a small switch gets a larger icon: at 32 px the moon would otherwise be a smudge
      const grow = 1 + 0.4 * clamp((96 - this.unit * TRACK_H) / 64, 0, 1);
      drawPixels(this.ctx, canvas.width, canvas.height, {
        progress: this.progress, daylight: this.daylight, nightInk: this.nightInk, dayInk: this.dayInk,
        step: (canvas.width / KNOB_PIXELS) * grow, plain,
      });
    }
  }
}
