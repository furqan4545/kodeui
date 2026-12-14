import {
  forwardRef, useEffect, useLayoutEffect, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties, type ReactNode,
} from 'react';
import { NATURE_GLOWS, NATURE_ICONS } from './icons';
import './launch-chip.css';

export interface LaunchChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** The main line, e.g. "KodeUI 1.0 is here". */
  label: string;
  /** A second line the label rolls up to and back from. The chip widens or narrows to fit it. */
  secondaryLabel?: string;
  /** The word shown big in the splash pill, e.g. "Bloom". */
  word?: string;
  /** Text on the round badge at the left, e.g. "1". */
  badge?: string;
  /**
   * 'splash' = the pill wipe with drifting icons, then the badge.
   * 'grid'   = the same splash on the slower timing used when a Bloom Wall intro plays with it.
   * 'none'   = the chip just fades in.
   */
  intro?: 'splash' | 'grid' | 'none';
  /** Seconds before the chip enters. Default 1.3. */
  delay?: number;
  /** Eight tiny SVGs for the splash. Default: the KodeUI night-garden set. */
  icons?: ReactNode[];
}

type Motion = 'spin' | 'orbit' | 'pulse' | 'float';
interface Slot {
  motion: Motion;
  delay: number;  // s after the chip enters
  dur: number;    // s
  dx: number;     // px
  dy: number;     // px
  peak: number;   // peak opacity
  size: number;   // px
  left: number;   // % of the chip
  top: number;    // % of the chip
  z?: number;
}

/** Where each splash icon sits and how it moves. */
const SLOTS: readonly Slot[] = [
  { motion: 'orbit', delay: 0.5, dur: 2.95, dx: 4, dy: -3, peak: 0.96, size: 15, left: 6, top: 24 },
  { motion: 'spin', delay: 0.62, dur: 2.75, dx: -3, dy: -4, peak: 0.94, size: 13, left: 16, top: 52, z: 2 },
  { motion: 'float', delay: 0.72, dur: 2.65, dx: 4, dy: 3, peak: 0.9, size: 12, left: 26.5, top: 18 },
  { motion: 'pulse', delay: 0.8, dur: 2.55, dx: -3, dy: -3, peak: 0.86, size: 11, left: 32, top: 62 },
  { motion: 'spin', delay: 0.68, dur: 2.8, dx: 3, dy: -3, peak: 0.9, size: 12, left: 66, top: 18 },
  { motion: 'spin', delay: 0.58, dur: 2.9, dx: -4, dy: -2, peak: 0.95, size: 14, left: 73.5, top: 58, z: 2 },
  { motion: 'pulse', delay: 0.78, dur: 2.7, dx: 3, dy: 3, peak: 0.92, size: 12.5, left: 82, top: 20 },
  { motion: 'float', delay: 0.54, dur: 3, dx: -4, dy: -3, peak: 0.96, size: 14.5, left: 89.5, top: 48 },
];

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * An announcement pill. With a splash intro a glowing pill wipes across it, tiny icons drift
 * and fade around a word, then the pill shrinks into the round badge, the label slides in and
 * later rolls up to the secondary line and back. Pure CSS motion, measured once in JS so the
 * pill can grow (or shrink) to fit the secondary line. Forwarded ref is the <button>.
 */
export const LaunchChip = forwardRef<HTMLButtonElement, LaunchChipProps>(function LaunchChip(
  { label, secondaryLabel, word, badge, intro = 'splash', delay = 1.3, icons, className, style, type, children: _children, ...rest },
  ref,
) {
  const orbRef = useRef<HTMLSpanElement | null>(null);
  const windowRef = useRef<HTMLSpanElement | null>(null);
  const trackRef = useRef<HTMLSpanElement | null>(null);
  const firstRef = useRef<HTMLSpanElement | null>(null);
  const secondRef = useRef<HTMLSpanElement | null>(null);
  const [delta, setDelta] = useState<number | null>(null);
  const rolls = Boolean(secondaryLabel);
  const splash = intro !== 'none';

  // How much wider (or narrower, if negative) the secondary line is. Measured before the first
  // paint, then again whenever a line changes size (a web font arriving, a new label).
  useIsoLayoutEffect(() => {
    const a = firstRef.current;
    const b = secondRef.current;
    if (!rolls || !a || !b) return;
    const measure = () => {
      const d = b.offsetWidth - a.offsetWidth;
      setDelta((prev) => (prev === d ? prev : d));
    };
    measure();
    let live = true;
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    ro?.observe(a);
    ro?.observe(b);
    document.fonts?.ready.then(() => { if (live) measure(); }, () => {});
    return () => {
      live = false;
      ro?.disconnect();
    };
  }, [rolls, label, secondaryLabel]);

  // A shorter secondary line uses the shrinking schedule. Switching schedule restarts the two
  // CSS animations, so put them back on the chip's own clock.
  const narrowing = delta !== null && delta < 0;
  const wasNarrowing = useRef(false);
  useIsoLayoutEffect(() => {
    if (wasNarrowing.current === narrowing) return;
    wasNarrowing.current = narrowing;
    const orb = orbRef.current;
    if (!orb || typeof orb.getAnimations !== 'function') return;
    // the orb's endless drift started when the chip mounted, like every part of the intro, and never finishes
    const clock = orb.getAnimations().find((a) => (a as CSSAnimation).animationName === 'ku-chip-orb-drift');
    if (!clock) return;
    for (const el of [windowRef.current, trackRef.current]) {
      el?.getAnimations().forEach((a) => {
        if (!(a as CSSAnimation).animationName) return;
        a.playbackRate = clock.playbackRate;
        // a running clock: share its start time (no frame lost); a clock still waiting for its first frame: share its time
        if (clock.startTime !== null) a.startTime = clock.startTime;
        else if (clock.currentTime !== null) a.currentTime = clock.currentTime;
      });
    }
  }, [narrowing]);

  const vars: Vars = { '--ku-chip-delay': `${delay}s` };
  if (delta !== null) vars['--ku-chip-grow'] = `${delta}px`;

  const art = icons ?? NATURE_ICONS;
  const classes = ['ku-launch-chip'];
  if (splash) classes.push('is-splash');
  if (intro === 'grid') classes.push('is-grid');
  if (className) classes.push(className);

  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      className={classes.join(' ')}
      data-intro={intro}
      style={{ ...vars, ...style }}
      {...rest}
    >
      {splash && (
        <span className="ku-launch-chip__splash" aria-hidden="true">
          {SLOTS.slice(0, Math.min(SLOTS.length, art.length)).map((slot, i) => (
            <span key={i} className="ku-launch-chip__spark" data-motion={slot.motion} style={sparkStyle(slot, NATURE_GLOWS[i]!)}>
              {art[i]}
            </span>
          ))}
          {word && <span className="ku-launch-chip__word">{word}</span>}
        </span>
      )}
      <span className="ku-launch-chip__lead" aria-hidden="true">
        <span ref={orbRef} className="ku-launch-chip__orb">
          {badge && <span className="ku-launch-chip__badge">{badge}</span>}
        </span>
      </span>
      <span ref={windowRef} className={'ku-launch-chip__window' + (rolls ? ' is-rolling' : '') + (narrowing ? ' is-narrowing' : '')}>
        <span ref={trackRef} className="ku-launch-chip__track">
          <span ref={firstRef} className="ku-launch-chip__line">{label}</span>
          {rolls && <span ref={secondRef} className="ku-launch-chip__line" aria-hidden="true">{secondaryLabel}</span>}
          {rolls && <span className="ku-launch-chip__line" aria-hidden="true">{label}</span>}
        </span>
      </span>
    </button>
  );
});

function sparkStyle(slot: Slot, glow: string): Vars {
  return {
    '--ku-spark-delay': `${slot.delay}s`,
    '--ku-spark-dur': `${slot.dur}s`,
    '--ku-spark-dx': `${slot.dx}px`,
    '--ku-spark-dy': `${slot.dy}px`,
    '--ku-spark-peak': slot.peak,
    '--ku-spark-size': `${slot.size}px`,
    '--ku-spark-glow': glow,
    left: `${slot.left}%`,
    top: `${slot.top}%`,
    ...(slot.z ? { zIndex: slot.z } : null),
  };
}
