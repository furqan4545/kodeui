/*
 * Bloom Wall demo: a headline with a trigger pill 24 px above it, the wall behind both.
 * Hover the pill = open, leave = fold, click = quick fold, H = lock the hover on / off.
 *
 * URL params (after the route, e.g. #/bloom-wall?active=1):
 *   ?active=1     open the wall at load, as if the pill were hovered
 *   ?lock=1       start with the hover locked on (same as pressing H)
 *   ?leaveAt=2    with active or lock: fold the wall 2 s after load (scaled by the 0.25x button)
 *   ?fast=1       with leaveAt: use the quick fold, as after a click
 *   ?seek=2.5     jump to 2.5 s after load in exact 1/60 s steps and hold that frame (for screenshots:
 *                 headless browsers give requestAnimationFrame only a few frames under a virtual time budget)
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { BloomWall, type BloomWallHandle } from '../components/kodeui/bloom-wall';
import { useDemoParams, useSpeed } from '../showcase/speed';

const CSS = `
.bwd-root { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; }
/* the hero sits in the middle of the stage (the pill floats 62 px above the title), the hint at the bottom */
.bwd-content { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; align-items: center; padding: 96px 24px 32px; }
.bwd-hero { position: relative; display: flex; justify-content: center; margin-top: auto; }
.bwd-pill {
  position: absolute; bottom: calc(100% + 24px); left: 50%; transform: translateX(-50%);
  display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; cursor: pointer;
  height: 38px; padding: 0 16px 0 12px; border-radius: 9999px;
  border: 1px solid var(--ku-outline, #24342c); background-color: transparent;
  color: var(--ku-text, #e8f1eb); font: 500 14px/20px var(--ku-font, inherit);
  transition: background-color .2s;
}
.bwd-pill:hover, .bwd-pill:focus-visible { background-color: var(--ku-surface-high, #192620); outline: none; }
.bwd-pill i { width: 8px; height: 8px; border-radius: 50%; background: var(--ku-fern, #5ee08a); box-shadow: 0 0 10px var(--ku-fern, #5ee08a); }
.bwd-title { margin: 0; text-align: center; color: var(--ku-text, #e8f1eb); font: 300 36px/1.2 var(--ku-font-display, serif); letter-spacing: -.01em; }
.bwd-hint { margin-top: auto; color: var(--ku-text-3, #6e8579); font-size: 12px; text-align: center; }
.bwd-hint kbd { display: inline-grid; place-items: center; min-width: 18px; height: 18px; padding: 0 4px; border: 1px solid var(--ku-outline-strong, #33463c); border-radius: 5px; font: 600 10px/1 var(--ku-font, inherit); color: var(--ku-text-2, #a2b6aa); }

/* glass while open: the pill settles first, the headline ink after it; out slower than in */
.bwd-root.is-open { --bwd-t1: .4s; --bwd-ink: .14s; }
.bwd-root.is-fading { --bwd-t1: 1.1s; --bwd-ink: 1.225s; }
.bwd-root:is(.is-open, .is-fading) .bwd-pill {
  transition: background-color var(--bwd-t1) var(--ku-ease-out, cubic-bezier(.22,1,.36,1)), border-color var(--bwd-t1) var(--ku-ease-out, cubic-bezier(.22,1,.36,1)),
    box-shadow var(--bwd-t1) var(--ku-ease-out, cubic-bezier(.22,1,.36,1)), backdrop-filter var(--bwd-t1) var(--ku-ease-out, cubic-bezier(.22,1,.36,1));
}
.bwd-root:is(.is-open, .is-fading) .bwd-title {
  transition: color .22s var(--ku-ease-out, cubic-bezier(.22,1,.36,1)) var(--bwd-ink), text-shadow .22s var(--ku-ease-out, cubic-bezier(.22,1,.36,1)) var(--bwd-ink);
}
.bwd-root.is-open .bwd-pill {
  -webkit-backdrop-filter: blur(20px) saturate(145%); backdrop-filter: blur(20px) saturate(145%);
  background-color: rgba(19, 30, 24, .74); border-color: rgba(232, 241, 235, .1);
  box-shadow: inset 0 1px 0 rgba(232, 241, 235, .3), inset 0 -1px 0 rgba(0, 0, 0, .26), 0 12px 32px -6px rgba(0, 0, 0, .56);
}
.bwd-root.is-open .bwd-title { text-shadow: 0 2px 18px rgba(2, 6, 4, .88), 0 0 36px rgba(2, 6, 4, .74); }
@media (max-width: 760px) { .bwd-title { font-size: 28px; } }
`;

export default function BloomWallDemo() {
  const params = useDemoParams();
  const speed = useSpeed();
  const startOpen = params.get('active') === '1' || params.get('lock') === '1';
  const leaveAt = params.get('leaveAt');
  const fastLeave = params.get('fast') === '1';
  const seek = params.get('seek');
  const wall = useRef<BloomWallHandle>(null);

  const pill = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(startOpen);
  const [fast, setFast] = useState(false);
  const [fading, setFading] = useState(false);
  const openRef = useRef(startOpen);
  const pointerIn = useRef(false);
  const locked = useRef(params.get('lock') === '1');
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const fadeTimer = useRef<number | undefined>(undefined);

  const enter = useCallback(() => {
    if (openRef.current) return;
    openRef.current = true;
    window.clearTimeout(fadeTimer.current);
    setFading(false);
    setFast(false);
    setOpen(true);
  }, []);
  const leave = useCallback((quick: boolean) => {
    if (!openRef.current) return;
    openRef.current = false;
    setFast(quick);
    setOpen(false);
    setFading(true);
    window.clearTimeout(fadeTimer.current);
    fadeTimer.current = window.setTimeout(() => setFading(false), 2650 / (speedRef.current || 1));
  }, []);
  const sync = useCallback(() => (pointerIn.current || locked.current ? enter() : leave(false)), [enter, leave]);

  // H locks the hover on, like a held mouse
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))) return;
      if (e.key === 'h' || e.key === 'H') { locked.current = !locked.current; sync(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sync]);

  // ?leaveAt=<s>: fold on a timer, for screenshots
  useEffect(() => {
    if (leaveAt === null || !startOpen || seek !== null) return;
    const t = window.setTimeout(() => {
      locked.current = false;
      pointerIn.current = false;
      leave(fastLeave);
    }, (Number(leaveAt) * 1000) / (speedRef.current || 1));
    return () => window.clearTimeout(t);
  }, [leaveAt, startOpen, fastLeave, leave, seek]);

  // ?seek=<s>: step the engine at a fixed 60 fps to that moment, then hold still
  useEffect(() => {
    const engine = wall.current?.engine;
    if (seek === null || !engine) return;
    const end = Number(seek);
    const leaveTime = startOpen && leaveAt !== null ? Number(leaveAt) : Infinity;
    const frame = 1 / 60;
    let left = false;
    for (let t = 0; t < end - 1e-9; t += frame) {
      if (!left && t >= leaveTime - 1e-9) {
        left = true;
        engine.setFastFade(fastLeave);
        engine.setActive(false);
      }
      engine.step(frame);
    }
    engine.stop();
    if (left) { locked.current = false; leave(fastLeave); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => window.clearTimeout(fadeTimer.current), []);

  return (
    <div className={'bwd-root' + (open ? ' is-open' : fading ? ' is-fading' : '')}>
      <style>{CSS}</style>
      <BloomWall ref={wall} active={open} fastFade={fast} origin={pill} timeScale={speed} />
      <div className="bwd-content">
        <div className="bwd-hero">
          <button
            ref={pill}
            type="button"
            className="bwd-pill"
            onMouseEnter={() => { pointerIn.current = true; sync(); }}
            onMouseLeave={() => { pointerIn.current = false; sync(); }}
            onClick={() => { if (!locked.current) leave(false); }}
          >
            <i aria-hidden="true" />
            Hover me
          </button>
          <h2 className="bwd-title">Build your ideas with KodeUI</h2>
        </div>
        <p className="bwd-hint">Hover the pill. Click it for the quick fold. <kbd>H</kbd> keeps it open.</p>
      </div>
    </div>
  );
}

export const usage = `import { useRef, useState } from 'react';
import { BloomWall } from './components/kodeui/bloom-wall';

export function Hero() {
  const pill = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [fast, setFast] = useState(false);
  return (
    // the wall fills the nearest positioned parent and sits under the content
    <section style={{ position: 'relative', overflow: 'hidden', minHeight: 600 }}>
      <BloomWall active={open} fastFade={fast} origin={pill} />
      <div style={{ position: 'relative', zIndex: 1 }}>
        <button
          ref={pill}
          onMouseEnter={() => { setFast(false); setOpen(true); }}
          onMouseLeave={() => setOpen(false)}
          onClick={() => setOpen(false)}
        >
          Hover me
        </button>
        <h1>Build your ideas with KodeUI</h1>
      </div>
    </section>
  );
}
`;

export const files: string[] = [
  'src/components/kodeui/bloom-wall/index.ts',
  'src/components/kodeui/bloom-wall/BloomWall.tsx',
  'src/components/kodeui/bloom-wall/bloom-wall.css',
  'src/components/kodeui/bloom-wall/engine.ts',
  'src/components/kodeui/bloom-wall/paint.ts',
  'src/components/kodeui/bloom-wall/palettes.ts',
  'src/components/kodeui/bloom-wall/icons/index.ts',
  'src/components/kodeui/bloom-wall/icons/types.ts',
  'src/components/kodeui/bloom-wall/icons/icons-a.ts',
  'src/components/kodeui/bloom-wall/icons/icons-b.ts',
];
