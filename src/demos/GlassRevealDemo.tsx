/*
 * Glass Reveal demo: a home screen (header button, toggle chip, headline, prompt box, idea pills,
 * gallery panel) in front of a dark, softly moving night sky drawn in CSS. The toggle turns the
 * UI to glass in four stagger slots; turning it off settles everything back over 2.65 s.
 * URL params:
 *   ?active=1              start with the glass on
 *   ?active=1&leaveAt=2    start on, turn off after 2 s (scaled by the 0.25x button)
 */
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { AuroraInput, AuroraInputAction } from '../components/kodeui/aurora-input';
import { Glass, GlassReveal } from '../components/kodeui/glass-reveal';
import { useDemoParams, useSpeed } from '../showcase/speed';

const CSS = `
.ku-demo-gr { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; }

/* ---------- the night sky behind the UI: a soft ring grows out of the chip and folds back
   into it (the mask is set every frame by the demo, using the same curves as the study) */
.ku-demo-gr-sky {
  position: absolute; inset: 0; overflow: hidden; pointer-events: none; visibility: hidden;
  background:
    radial-gradient(120% 70% at 50% 110%, rgba(36, 74, 52, .55), transparent 60%),
    radial-gradient(90% 60% at 50% -10%, rgba(24, 40, 70, .5), transparent 65%),
    var(--ku-night);
}
.ku-demo-gr-sky i { position: absolute; border-radius: 50%; display: block; }
.ku-demo-gr-sky .l1 { width: 46%; aspect-ratio: 1; left: -6%; top: 8%;  background: radial-gradient(circle, rgba(94, 224, 138, .4), transparent 68%); animation: ku-demo-gr-a 19s ease-in-out infinite alternate; }
.ku-demo-gr-sky .l2 { width: 40%; aspect-ratio: 1; right: -4%; top: -10%; background: radial-gradient(circle, rgba(77, 168, 255, .38), transparent 68%); animation: ku-demo-gr-b 23s ease-in-out infinite alternate; }
.ku-demo-gr-sky .l3 { width: 34%; aspect-ratio: 1; left: 34%; top: 30%; background: radial-gradient(circle, rgba(157, 139, 247, .34), transparent 68%); animation: ku-demo-gr-c 17s ease-in-out infinite alternate; }
.ku-demo-gr-sky .l4 { width: 38%; aspect-ratio: 1; right: 2%; bottom: -14%; background: radial-gradient(circle, rgba(255, 143, 200, .3), transparent 68%); animation: ku-demo-gr-a 21s ease-in-out -6s infinite alternate; }
.ku-demo-gr-sky .l5 { width: 30%; aspect-ratio: 1; left: 6%; bottom: -8%; background: radial-gradient(circle, rgba(60, 214, 196, .36), transparent 68%); animation: ku-demo-gr-b 25s ease-in-out -9s infinite alternate; }
.ku-demo-gr-sky .l6 { width: 22%; aspect-ratio: 1; left: 58%; top: 4%; background: radial-gradient(circle, rgba(255, 193, 77, .28), transparent 68%); animation: ku-demo-gr-c 15s ease-in-out -4s infinite alternate; }
.ku-demo-gr-grid {
  position: absolute; inset: 0;
  background-image: linear-gradient(rgba(232, 241, 235, .07) 1px, transparent 1px), linear-gradient(90deg, rgba(232, 241, 235, .07) 1px, transparent 1px);
  background-size: 58px 58px; background-position: -1px -1px;
}
.ku-demo-gr-sky b { position: absolute; display: block; pointer-events: none; }
/* fireflies: a dot with a soft halo, drifting and blinking on their own clocks */
.ku-demo-gr-sky .fly {
  width: var(--s); height: var(--s); border-radius: 50%; background: var(--c);
  box-shadow: 0 0 calc(var(--s) * 2) calc(var(--s) * .6) color-mix(in srgb, var(--c) 55%, transparent);
  animation: ku-demo-gr-float var(--d) ease-in-out var(--dl) infinite alternate, ku-demo-gr-blink var(--b) ease-in-out var(--dl) infinite alternate;
}
/* lily-pad rings and leaves: crisp shapes for the glass to frost */
.ku-demo-gr-sky .ring {
  width: var(--s); aspect-ratio: 1; border-radius: 50%; border: 1.5px solid color-mix(in srgb, var(--c) 70%, transparent);
  box-shadow: 0 0 14px color-mix(in srgb, var(--c) 40%, transparent), inset 0 0 10px color-mix(in srgb, var(--c) 30%, transparent);
  animation: ku-demo-gr-breathe var(--d) ease-in-out var(--dl) infinite alternate;
}
.ku-demo-gr-sky .leaf {
  width: var(--s); aspect-ratio: 1 / .56; border-radius: 0 100% 0 100%;
  background:
    linear-gradient(152deg, transparent 47%, color-mix(in srgb, var(--c) 85%, white) 48.5% 50%, transparent 51.5%),
    linear-gradient(135deg, color-mix(in srgb, var(--c) 62%, transparent), color-mix(in srgb, var(--c) 18%, transparent));
  box-shadow: 0 0 18px color-mix(in srgb, var(--c) 30%, transparent);
  transform: rotate(var(--r));
  animation: ku-demo-gr-sway var(--d) ease-in-out var(--dl) infinite alternate;
}
@keyframes ku-demo-gr-float { to { translate: var(--dx) var(--dy); } }
@keyframes ku-demo-gr-blink { 0%, 30% { opacity: .25; } 100% { opacity: 1; } }
@keyframes ku-demo-gr-breathe { from { transform: scale(.9); opacity: .6; } to { transform: scale(1.06); opacity: 1; } }
@keyframes ku-demo-gr-sway { to { transform: rotate(calc(var(--r) + 14deg)) translateY(-8px); } }
@keyframes ku-demo-gr-a { to { transform: translate(14%, 10%) scale(1.12); } }
@keyframes ku-demo-gr-b { to { transform: translate(-12%, 14%) scale(.9); } }
@keyframes ku-demo-gr-c { to { transform: translate(10%, -12%) scale(1.15); } }
@media (prefers-reduced-motion: reduce) {
  .ku-demo-gr-sky i, .ku-demo-gr-sky b { animation: none; }
}

/* ---------- the UI in front */
.ku-demo-gr-scroll { position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; }
.ku-demo-gr-wrap {
  position: relative; z-index: 1; min-height: 100%; box-sizing: border-box;
  display: flex; flex-direction: column; align-items: center; padding: 0 24px 32px;
  font-size: 14px; line-height: 20px; color: var(--ku-text);
}
.ku-demo-gr-settings {
  position: absolute; top: 16px; right: 16px; width: 40px; height: 40px; border-radius: 12px; padding: 0;
  display: grid; place-items: center; border: 1px solid transparent; color: var(--ku-text);
  background-color: var(--ku-surface-highest); cursor: pointer;
}
.ku-demo-gr-settings svg { width: 18px; height: 18px; }
.ku-demo-gr-main {
  width: 100%; max-width: 874px; display: flex; flex-direction: column; align-items: center; gap: 24px;
  padding-top: clamp(110px, 22vh, 212px); position: relative; z-index: 1;
}
.ku-demo-gr-title { display: flex; justify-content: center; width: 100%; }
.ku-demo-gr-hero { position: relative; display: flex; justify-content: center; }
.ku-demo-gr-h { margin: 0; text-align: center; color: var(--ku-text); font: 300 36px/1.2em var(--ku-font-display); letter-spacing: -.01em; }
.ku-demo-gr-chip {
  position: absolute; bottom: calc(100% + 24px); left: 50%; transform: translateX(-50%);
  display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; padding: 6px 12px 6px 6px; margin: 0;
  border: 1px solid var(--ku-outline); border-radius: 9999px; background-color: transparent; color: var(--ku-text);
  font: 500 14px/21px var(--ku-font); cursor: pointer; transition: background-color .2s;
}
.ku-demo-gr-chip:hover, .ku-demo-gr-chip:focus-visible { background-color: var(--ku-surface-high); outline: none; }
.ku-demo-gr-chip:focus-visible { box-shadow: 0 0 0 2px var(--ku-fern); }
.ku-demo-gr-orb {
  width: 26px; height: 26px; border-radius: 50%; flex: none; display: grid; place-items: center; color: #0c1a12;
  background:
    radial-gradient(circle at 72% 78%, #e6f36a 0, rgba(230, 243, 106, .35) 28%, transparent 56%),
    radial-gradient(circle at 24% 22%, #0f3b2a 0, #1f6b49 40%, transparent 72%),
    linear-gradient(140deg, #0f3324, #2f9e6a 45%, #5ee08a 75%, #c9f7a4);
}
.ku-demo-gr-orb svg { width: 14px; height: 14px; }
.ku-demo-gr-form { width: 100%; max-width: 874px; }
.ku-demo-gr-spark { color: var(--ku-fern); }
/* idea pills wrap onto a second row instead of being cut off at the edge */
.ku-demo-gr-pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; width: 100%; position: relative; }
.ku-demo-gr-pill {
  flex-shrink: 0; display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 9999px;
  background-color: var(--ku-surface-high); border: 1px solid var(--ku-outline); color: var(--ku-text); font-weight: 500; cursor: pointer;
}
.ku-demo-gr-pill i { width: 14px; height: 14px; border-radius: 4px; }
.ku-demo-gr-gallery {
  width: 100%; max-width: 874px; margin-top: 64px; position: relative; z-index: 1; box-sizing: border-box;
  background-color: var(--ku-surface); border: 1px solid var(--ku-outline); border-radius: 24px; padding: 20px 32px 32px;
}
.ku-demo-gr-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.ku-demo-gr-h3 { margin: 0; font: 300 24px/1.3 var(--ku-font-display); color: var(--ku-text); }
.ku-demo-gr-link {
  height: 32px; padding: 0 14px; border-radius: 9999px; display: inline-flex; align-items: center; gap: 6px; box-sizing: border-box;
  background-color: var(--ku-surface-highest); border: 1px solid transparent; color: var(--ku-text);
  text-decoration: none; font-weight: 500; white-space: nowrap;
}
.ku-demo-gr-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; margin-top: 20px; }
.ku-demo-gr-card { height: 120px; border-radius: 16px; border: 1px solid var(--ku-outline); background-color: var(--ku-surface-high); }
@media (max-width: 760px) {
  /* one page scroll on a phone, not a box inside the page */
  .ku-demo-gr { position: relative; inset: auto; min-height: 640px; }
  .ku-demo-gr-scroll { position: relative; inset: auto; overflow: visible; }
  .ku-demo-gr-main { padding-top: 150px; }
  .ku-demo-gr-h { font-size: 28px; }
  .ku-demo-gr-head { flex-wrap: wrap; }
  .ku-demo-gr-gallery { padding: 20px 16px 24px; }
  /* one row of buttons in the prompt box: drop "Quick mode" */
  .ku-demo-gr .ku-aurora-input__actions { flex-wrap: nowrap; }
  .ku-demo-gr-quick { display: none; }
}
`;

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const icons = {
  sliders: <svg viewBox="0 0 24 24" {...stroke}><path d="M4 8h9M17 8h3M4 16h3M11 16h9" /><circle cx="15" cy="8" r="2" /><circle cx="9" cy="16" r="2" /></svg>,
  leaf: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 19c0-8.3 5.7-14 14-14 0 8.3-5.7 14-14 14Zm1.2-.2 7-7-.9-.9-7 7 .9.9Z" /></svg>,
  attach: <svg viewBox="0 0 24 24" {...stroke}><rect x="4.5" y="4.5" width="15" height="15" rx="5" /><path d="M12 9v6M9 12h6" /></svg>,
  chevron: <svg viewBox="0 0 24 24" {...stroke} strokeWidth={1.8}><path d="m8 10.5 4 4 4-4" /></svg>,
  mic: <svg viewBox="0 0 24 24" {...stroke}><rect x="9.2" y="3.5" width="5.6" height="10.5" rx="2.8" /><path d="M6 11.5a6 6 0 0 0 12 0M12 17.5v3M9.5 20.5h5" /></svg>,
  sprout: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.2 21v-6.4C7.4 14.4 5 12 5 8.2c3.9 0 6.3 2.2 6.9 5.4.4-4.5 3-7.3 7.4-7.3 0 4.6-2.6 7.6-6.5 8.1V21z" /></svg>,
  arrow: <svg width="14" height="14" viewBox="0 0 24 24" {...stroke} strokeWidth={2}><path d="M5 12h13M13 7l5 5-5 5" /></svg>,
};

const PILLS: [string, string][] = [
  ['Build a garden journal', 'var(--ku-fern)'],
  ['Moon phase clock', 'var(--ku-aurora)'],
  ['Make a firefly game', 'var(--ku-firefly)'],
  ['Tide chart app', 'var(--ku-lagoon)'],
  ['Bird song quiz', 'var(--ku-coral)'],
];

// the sky's small lights, placed by a seeded random so every load looks the same
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SKY: { kind: string; style: CSSProperties }[] = (() => {
  const rnd = seeded(20261123);
  const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)];
  const lights = ['#e6f36a', '#e6f36a', '#7fe3b0', '#3cd6c4', '#ffc14d'];
  const shapes = ['#5ee08a', '#3cd6c4', '#4da8ff', '#9d8bf7', '#ff8fc8', '#ffc14d'];
  const out: { kind: string; style: CSSProperties }[] = [];
  const at = (kind: string, vars: Record<string, string>) => out.push({ kind, style: vars as CSSProperties });
  for (let i = 0; i < 11; i++) {
    const ring = i % 2 === 0;
    at(ring ? 'ring' : 'leaf', {
      left: `${(4 + rnd() * 88).toFixed(1)}%`, top: `${(3 + rnd() * 88).toFixed(1)}%`,
      '--s': `${Math.round(ring ? 34 + rnd() * 70 : 30 + rnd() * 34)}px`, '--c': shapes[i % shapes.length],
      '--r': `${Math.round(rnd() * 360)}deg`, '--d': `${(7 + rnd() * 7).toFixed(1)}s`, '--dl': `${(-rnd() * 8).toFixed(1)}s`,
    });
  }
  for (let i = 0; i < 44; i++) {
    at('fly', {
      left: `${(rnd() * 100).toFixed(1)}%`, top: `${(rnd() * 100).toFixed(1)}%`,
      '--s': `${(1.6 + rnd() * 2.4).toFixed(1)}px`, '--c': pick(lights),
      '--dx': `${Math.round(-26 + rnd() * 52)}px`, '--dy': `${Math.round(-30 + rnd() * 40)}px`,
      '--d': `${(6 + rnd() * 8).toFixed(1)}s`, '--b': `${(1.8 + rnd() * 3).toFixed(1)}s`, '--dl': `${(-rnd() * 6).toFixed(1)}s`,
    });
  }
  return out;
})();

// ---- the sky's reveal: how much of it shows at distance d (0 at the chip, 1 at the far corner)
const REVEAL = 0.85;          // s, ring out of the chip
const REVEAL_AGAIN = 0.588;   // s, when it comes back mid-fade
const FOLD = 2.45;            // s, back into the chip
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smoother = (x: number) => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const outCubic = (x: number) => 1 - (1 - x) ** 3;
const ringIn = (d: number, t: number, dur: number) => (t <= 0 ? 0 : t >= dur ? 1 : smoother((outCubic(t / dur) * 1.42 - d) / 0.42));
const ringOut = (d: number, t: number) => {
  if (t <= 0) return 1;
  if (t >= FOLD) return 0;
  const lead = (1 - d) * 0.16;
  return 1 - smoother((clamp01(t / FOLD) - lead) / Math.max(0.05, 0.9 - d * 0.32 - lead));
};
const STOPS = 10;

/** Drives the sky's mask: grows on `active`, folds back on leave, picks up from what shows. */
function useSkyReveal(active: boolean, speed: number, sky: RefObject<HTMLDivElement | null>, origin: () => { x: number; y: number; far: number }) {
  const st = useRef({
    seen: false, phase: 'idle' as 'idle' | 'in' | 'out', settled: true, t: 0,
    from: null as number[] | null, dur: REVEAL, shown: new Array(STOPS + 1).fill(0) as number[],
  });
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const originRef = useRef(origin);
  originRef.current = origin;

  useEffect(() => {
    const s = st.current;
    const el = sky.current;
    if (!el) return;
    const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (active !== s.seen) {
      s.seen = active;
      if (active) {
        s.from = s.phase === 'out' ? s.shown.slice() : null;   // on again mid-fold: keep what shows
        s.dur = s.phase === 'out' ? REVEAL_AGAIN : REVEAL;
        s.phase = 'in';
      } else {
        s.from = s.shown.slice();
        s.phase = 'out';
      }
      s.t = 0;
      s.settled = false;
    }
    if (s.settled) return;

    let raf = 0;
    let last = performance.now();
    const paint = () => {
      const { x, y, far } = originRef.current();
      let full = true;
      let none = true;
      for (let i = 0; i <= STOPS; i++) {
        const d = i / STOPS;
        let v: number;
        if (reduced) v = s.phase === 'in' ? Math.max(s.from ? s.from[i] : 0, smoother(s.t / 0.45)) : (s.from ? s.from[i] : 1) * (1 - smoother(s.t / 0.45));
        else if (s.phase === 'in') v = Math.max(s.from ? s.from[i] : 0, ringIn(d, s.t, s.dur));
        else v = (s.from ? s.from[i] : 1) * ringOut(d, s.t);
        s.shown[i] = v;
        if (v < 0.999) full = false;
        if (v > 0.001) none = false;
      }
      if (none) {
        el.style.visibility = 'hidden';
      } else {
        el.style.visibility = 'visible';
        const stops = s.shown.map((v, i) => `rgba(0,0,0,${v.toFixed(3)}) ${(i * 100) / STOPS}%`).join(', ');
        const mask = full ? 'none' : `radial-gradient(circle ${far}px at ${x}px ${y}px, ${stops})`;
        el.style.setProperty('mask-image', mask);
        el.style.setProperty('-webkit-mask-image', mask);
      }
      return { full, none };
    };
    // frames come from requestAnimationFrame, with a timer as a backup for throttled
    // or headless pages (whichever fires first runs the frame and cancels the other)
    let timer = 0;
    const frame = () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      raf = 0;
      const now = performance.now();
      s.t += (Math.max(0, now - last) / 1000) * (speedRef.current > 0 ? speedRef.current : 1);
      last = now;
      const { full, none } = paint();
      if ((s.phase === 'in' && full) || (s.phase === 'out' && none)) {
        if (s.phase === 'out') s.phase = 'idle';
        s.settled = true;
        return;
      }
      schedule();
    };
    const schedule = () => {
      raf = requestAnimationFrame(frame);
      timer = window.setTimeout(frame, 40);
    };
    paint();
    schedule();
    return () => { cancelAnimationFrame(raf); window.clearTimeout(timer); };
  }, [active, sky]);
}

export default function GlassRevealDemo() {
  const params = useDemoParams();
  const speed = useSpeed();
  const [active, setActive] = useState(() => params.get('active') === '1');

  // ?leaveAt=2: turn the glass off after that many seconds
  const leaveAt = Number(params.get('leaveAt'));
  const startOn = params.get('active') === '1';
  useEffect(() => {
    if (!startOn || !(leaveAt >= 0) || params.get('leaveAt') == null) return;
    const t = window.setTimeout(() => setActive(false), (leaveAt * 1000) / (speed > 0 ? speed : 1));
    return () => window.clearTimeout(t);
  }, []); // once per mount: the shell remounts the demo on Replay

  // the sky grows out of the chip and reaches the far corner
  const rootRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  useSkyReveal(active, speed, skyRef, () => {
    const root = rootRef.current;
    const chip = chipRef.current;
    if (!root || !chip) return { x: 0, y: 0, far: 1 };
    const s = root.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    const x = c.left + c.width / 2 - s.left;
    const y = c.top + c.height / 2 - s.top;
    const far = Math.max(1, Math.hypot(x, y), Math.hypot(s.width - x, y), Math.hypot(x, s.height - y), Math.hypot(s.width - x, s.height - y));
    return { x, y, far };
  });

  return (
    <div className="ku-demo-gr" ref={rootRef}>
      <style>{CSS}</style>
      <div className="ku-demo-gr-sky" ref={skyRef} aria-hidden="true">
        <i className="l1" /><i className="l2" /><i className="l3" /><i className="l4" /><i className="l5" /><i className="l6" />
        <div className="ku-demo-gr-grid" />
        {SKY.map((m, i) => <b key={i} className={m.kind} style={m.style} />)}
      </div>

      <div className="ku-demo-gr-scroll">
        <GlassReveal active={active} timeScale={speed} className="ku-demo-gr-wrap">
          <Glass step={2} kind="button" as="button" type="button" className="ku-demo-gr-settings" aria-label="Settings">
            {icons.sliders}
          </Glass>

          <div className="ku-demo-gr-main">
            <div className="ku-demo-gr-title">
              <div className="ku-demo-gr-hero">
                <Glass
                  step={1}
                  kind="chip"
                  as="button"
                  type="button"
                  ref={chipRef}
                  className="ku-demo-gr-chip"
                  aria-pressed={active}
                  onClick={() => setActive((a) => !a)}
                >
                  <span className="ku-demo-gr-orb">{icons.leaf}</span>
                  {active ? 'Back to normal' : 'Turn the UI to glass'}
                </Glass>
                <Glass step={4} kind="text" as="h2" className="ku-demo-gr-h">Build your ideas with KodeUI</Glass>
              </div>
            </div>

            <div className="ku-demo-gr-form">
              <AuroraInput
                placeholder="Describe an idea, or click the mic and say it"
                leftActions={<AuroraInputAction round aria-label="Attach a file">{icons.attach}</AuroraInputAction>}
                rightActions={
                  <>
                    <AuroraInputAction className="ku-demo-gr-quick">Quick mode {icons.chevron}</AuroraInputAction>
                    <AuroraInputAction round aria-label="Speak your idea">{icons.mic}</AuroraInputAction>
                    <AuroraInputAction><span className="ku-demo-gr-spark">{icons.sprout}</span>Grow it</AuroraInputAction>
                  </>
                }
              />
            </div>

            <div className="ku-demo-gr-pills">
              {PILLS.map(([label, color]) => (
                <Glass key={label} step={2} kind="pill" as="span" className="ku-demo-gr-pill">
                  <i style={{ background: color }} />{label}
                </Glass>
              ))}
            </div>
          </div>

          <Glass step={4} kind="panel" as="section" className="ku-demo-gr-gallery" aria-label="Gallery">
            <div className="ku-demo-gr-head">
              <Glass step={4} kind="heading" as="h3" className="ku-demo-gr-h3">Explore ideas built with KodeUI</Glass>
              <Glass step={4} kind="link" as="a" href="#/glass-reveal" className="ku-demo-gr-link" onClick={(e: { preventDefault(): void }) => e.preventDefault()}>
                Browse the gallery {icons.arrow}
              </Glass>
            </div>
            <div className="ku-demo-gr-cards">
              {[0, 1, 2, 3].map((i) => <Glass key={i} step={4} kind="tile" className="ku-demo-gr-card" />)}
            </div>
          </Glass>
        </GlassReveal>
      </div>
    </div>
  );
}

export const usage = `
import { GlassReveal, Glass } from './kodeui/glass-reveal';

// put your glowing background behind the wrapper, then:
<GlassReveal active={hovering}>
  <Glass step={1} kind="chip" as="button" className="my-chip" onMouseEnter={on} onMouseLeave={off}>New</Glass>
  <Glass step={2} kind="pill" as="span" className="my-pill">Build a garden journal</Glass>
  <AuroraInput placeholder="Describe an idea" />          {/* turns to glass on step 3 by itself */}
  <Glass step={4} kind="panel" as="section" className="my-panel">…</Glass>
</GlassReveal>

// kinds: chip, button, pill, panel, link (frosted), tile (tint), text, heading (ink + dark halo)
// the element's own background-color, border and color are the look it starts and ends with
`;

export const files: string[] = [
  'src/components/kodeui/glass-reveal/GlassReveal.tsx',
  'src/components/kodeui/glass-reveal/glass-reveal.css',
  'src/components/kodeui/glass-reveal/index.ts',
];
