/*
 * Ring Reveal demo: the same headline and trigger pill as the Bloom Wall, with only the ring.
 * The stage has a faint dotted pattern so you can see the ring darken it.
 * Hover the pill = open, leave = fold, click = quick fold, H = lock the hover on / off.
 *
 * URL params (after the route, e.g. #/ring-reveal?active=1):
 *   ?active=1     open the ring at load, as if the pill were hovered
 *   ?lock=1       start with the hover locked on (same as pressing H)
 *   ?leaveAt=2    with active or lock: fold 2 s after load (scaled by the 0.25x button)
 *   ?fast=1       with leaveAt: use the quick fold, as after a click
 *   ?seek=2.5     jump to 2.5 s after load in exact 1/60 s steps and hold that frame (for screenshots:
 *                 headless browsers give requestAnimationFrame only a few frames under a virtual time budget)
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { RingReveal, type RingRevealHandle } from '../components/kodeui/ring-reveal';
import { useDemoParams, useSpeed } from '../showcase/speed';

const CSS = `
.rrd-root {
  position: absolute; inset: 0; overflow: hidden; border-radius: inherit;
  background:
    radial-gradient(circle at 1.5px 1.5px, rgba(162, 182, 170, .5) 1.2px, transparent 2px) 0 0 / 22px 22px,
    radial-gradient(70% 60% at 22% 18%, rgba(94, 224, 138, .16), transparent 70%),
    radial-gradient(60% 55% at 82% 78%, rgba(60, 214, 196, .13), transparent 70%),
    radial-gradient(50% 45% at 85% 12%, rgba(157, 139, 247, .1), transparent 70%),
    var(--ku-panel, #0e1712);
}
/* the hero sits in the middle of the stage (the pill floats 62 px above the title), the hint at the bottom */
.rrd-content { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; align-items: center; padding: 96px 24px 32px; }
.rrd-hero { position: relative; display: flex; justify-content: center; margin-top: auto; }
.rrd-pill {
  position: absolute; bottom: calc(100% + 24px); left: 50%; transform: translateX(-50%);
  display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; cursor: pointer;
  height: 38px; padding: 0 16px 0 12px; border-radius: 9999px;
  border: 1px solid var(--ku-outline, #24342c); background-color: var(--ku-panel, #0e1712);
  color: var(--ku-text, #e8f1eb); font: 500 14px/20px var(--ku-font, inherit);
  transition: background-color .2s;
}
.rrd-pill:hover, .rrd-pill:focus-visible { background-color: var(--ku-surface-high, #192620); outline: none; }
.rrd-pill i { width: 8px; height: 8px; border-radius: 50%; background: var(--ku-seaglass, #3cd6c4); box-shadow: 0 0 10px var(--ku-seaglass, #3cd6c4); }
.rrd-title { margin: 0; text-align: center; color: var(--ku-text, #e8f1eb); font: 300 36px/1.2 var(--ku-font-display, serif); letter-spacing: -.01em; }
.rrd-hint { margin-top: auto; color: var(--ku-text-3, #6e8579); font-size: 12px; text-align: center; }
.rrd-hint kbd { display: inline-grid; place-items: center; min-width: 18px; height: 18px; padding: 0 4px; border: 1px solid var(--ku-outline-strong, #33463c); border-radius: 5px; font: 600 10px/1 var(--ku-font, inherit); color: var(--ku-text-2, #a2b6aa); }
@media (max-width: 760px) { .rrd-title { font-size: 28px; } }
`;

export default function RingRevealDemo() {
  const params = useDemoParams();
  const speed = useSpeed();
  const startOpen = params.get('active') === '1' || params.get('lock') === '1';
  const leaveAt = params.get('leaveAt');
  const fastLeave = params.get('fast') === '1';
  const seek = params.get('seek');
  const ring = useRef<RingRevealHandle>(null);

  const pill = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(startOpen);
  const [fast, setFast] = useState(false);
  const openRef = useRef(startOpen);
  const pointerIn = useRef(false);
  const locked = useRef(params.get('lock') === '1');
  const speedRef = useRef(speed);
  speedRef.current = speed;

  const enter = useCallback(() => {
    if (openRef.current) return;
    openRef.current = true;
    setFast(false);
    setOpen(true);
  }, []);
  const leave = useCallback((quick: boolean) => {
    if (!openRef.current) return;
    openRef.current = false;
    setFast(quick);
    setOpen(false);
  }, []);
  const sync = useCallback(() => (pointerIn.current || locked.current ? enter() : leave(false)), [enter, leave]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))) return;
      if (e.key === 'h' || e.key === 'H') { locked.current = !locked.current; sync(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sync]);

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
    const engine = ring.current?.engine;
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

  return (
    <div className="rrd-root">
      <style>{CSS}</style>
      <RingReveal ref={ring} active={open} fastFade={fast} origin={pill} timeScale={speed} />
      <div className="rrd-content">
        <div className="rrd-hero">
          <button
            ref={pill}
            type="button"
            className="rrd-pill"
            onMouseEnter={() => { pointerIn.current = true; sync(); }}
            onMouseLeave={() => { pointerIn.current = false; sync(); }}
            onClick={() => { if (!locked.current) leave(false); }}
          >
            <i aria-hidden="true" />
            Hover me
          </button>
          <h2 className="rrd-title">Build your ideas with KodeUI</h2>
        </div>
        <p className="rrd-hint">Hover the pill. Click it for the quick fold. <kbd>H</kbd> keeps it open.</p>
      </div>
    </div>
  );
}

export const usage = `import { useRef, useState } from 'react';
import { RingReveal } from './components/kodeui/ring-reveal';

export function Hero() {
  const pill = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    // the ring fills the nearest positioned parent and sits under the content
    <section style={{ position: 'relative', overflow: 'hidden', minHeight: 600 }}>
      <RingReveal active={open} origin={pill} color="#060c09" />
      <div style={{ position: 'relative', zIndex: 1 }}>
        <button ref={pill} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
          Hover me
        </button>
        <h1>Build your ideas with KodeUI</h1>
      </div>
    </section>
  );
}
`;

export const files: string[] = [
  'src/components/kodeui/ring-reveal/index.ts',
  'src/components/kodeui/ring-reveal/RingReveal.tsx',
  'src/components/kodeui/ring-reveal/ring-reveal.css',
  'src/components/kodeui/ring-reveal/ring.ts',
];
