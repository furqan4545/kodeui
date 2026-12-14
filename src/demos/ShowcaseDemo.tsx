/*
 * Showcase: the whole app page, every component working together.
 *   Hover the chip      the Bloom Wall grows out of it and the page turns to glass, one layer after another
 *   Leave the chip      the wall folds back into it and the glass settles over 2.65 s
 *   Click the chip      the quick fold
 *   H                   lock the hover on / off (like a held mouse)
 *
 * URL params (after the route, e.g. #/showcase?active=1):
 *   ?active=1           start hovered
 *   ?lock=1             start with the hover locked on (same as pressing H)
 *   ?leaveAt=<s>        with active or lock: leave <s> seconds after load (scaled by the 0.25x button)
 *   ?fast=1             with leaveAt: the quick fold, as after a click
 *   ?seek=<s>           jump to <s> seconds after load and hold that frame: the wall is stepped in exact
 *                       1/60 s frames and every CSS animation and transition is paused at that moment
 *                       (for screenshots: headless browsers under a virtual time budget give
 *                       requestAnimationFrame only a few frames)
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Logo } from '../brand/Logo';
import { BloomWall, type BloomWallHandle } from '../components/kodeui/bloom-wall';
import { BlurInText } from '../components/kodeui/blur-in-text';
import { GLASS_FADE_SECONDS, Glass, GlassReveal } from '../components/kodeui/glass-reveal';
import { GlowCard, GlowCardText, GlowCardTitle } from '../components/kodeui/glow-card';
import { LaunchChip } from '../components/kodeui/launch-chip';
import { AuroraInputAction } from '../components/kodeui/aurora-input';
import { VoiceInput } from '../components/kodeui/voice-input';
import { useDemoParams, useSpeed } from '../showcase/speed';
import './showcase.css';

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const icons = {
  sprout: <svg viewBox="0 0 24 24" {...stroke}><path d="M12 20.5v-7.5" /><path d="M12 13c0-4.4 2.9-6.9 7.2-6.9 0 4.4-2.9 6.9-7.2 6.9Z" /><path d="M12 15.6c0-3.3-2.3-5.4-5.8-5.4 0 3.3 2.3 5.4 5.8 5.4Z" /></svg>,
  rings: <svg viewBox="0 0 24 24" {...stroke}><circle cx="12" cy="12" r="8.2" /><path d="M12 7.6a4.4 4.4 0 1 1-4.2 3.1" /><circle cx="12" cy="12" r="1.2" /></svg>,
  plus: <svg viewBox="0 0 24 24" {...stroke}><rect x="4" y="4" width="16" height="16" rx="5" /><path d="M12 8.8v6.4M8.8 12h6.4" /></svg>,
  leaves: <svg viewBox="0 0 24 24" {...stroke}><path d="M12 4.5 20 8.5l-8 4-8-4 8-4Z" /><path d="m4 12.5 8 4 8-4M4 16.5l8 4 8-4" /></svg>,
  hills: <svg viewBox="0 0 24 24" {...stroke}><rect x="3.5" y="5" width="17" height="14" rx="3" /><path d="m4 16.5 5-4.5 3.5 3 2.5-2 5 3.5" /><circle cx="15.8" cy="9" r="1.3" /></svg>,
  book: <svg viewBox="0 0 24 24" {...stroke}><path d="M12 6.5c-2-1.4-4.6-1.9-7.5-1.6v12.6c2.9-.3 5.5.2 7.5 1.6 2-1.4 4.6-1.9 7.5-1.6V4.9c-2.9-.3-5.5.2-7.5 1.6Z" /><path d="M12 6.5v12.6" /></svg>,
  moon: <svg viewBox="0 0 24 24" {...stroke}><path d="M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.2 6.2 0 0 0 10.1 10.1Z" /></svg>,
  compass: <svg viewBox="0 0 24 24" {...stroke}><circle cx="12" cy="12" r="8.2" /><path d="m14.8 9.2-1.7 3.9-3.9 1.7 1.7-3.9 3.9-1.7Z" /></svg>,
  search: <svg viewBox="0 0 24 24" {...stroke}><circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 4.5 4.5" /></svg>,
  acorn: <svg viewBox="0 0 24 24" {...stroke}><path d="M6 10.2c0-2.6 2.7-4.4 6-4.4s6 1.8 6 4.4H6Z" /><path d="M7 10.2c0 4.6 2.2 8 5 8.8 2.8-.8 5-4.2 5-8.8" /><path d="M12 5.8V3.8" /></svg>,
  sliders: <svg viewBox="0 0 24 24" {...stroke}><path d="M4 8h9M17 8h3M4 16h3M11 16h9" /><circle cx="15" cy="8" r="2" /><circle cx="9" cy="16" r="2" /></svg>,
  add: <svg viewBox="0 0 24 24" {...stroke}><circle cx="12" cy="12" r="8.2" /><path d="M12 8.6v6.8M8.6 12h6.8" /></svg>,
  chevron: <svg viewBox="0 0 24 24" {...stroke} strokeWidth={1.8}><path d="M7.5 10l4.5 4.5 4.5-4.5" /></svg>,
  /** a dewdrop with a glint */
  drop: <svg className="ku-show-drop" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.2c3.4 4.3 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 2.6-6.7 6-11Z" /><path d="M9.4 14.6a2.8 2.8 0 0 0 2.4 2.6" fill="none" stroke="#0e1712" strokeWidth="1.4" strokeLinecap="round" opacity=".55" /></svg>,
  arrow: <svg width="14" height="14" viewBox="0 0 24 24" {...stroke} strokeWidth={2}><path d="M5 12h13M13 7l5 5-5 5" /></svg>,
};

const NAV: { label: string; items: [string, ReactNode, boolean?][] }[] = [
  { label: 'Explore', items: [['Playground', icons.sprout], ['History', icons.rings]] },
  { label: 'Build', items: [['New app', icons.plus, true], ['My apps', icons.leaves], ['Gallery', icons.hills]] },
  { label: 'Learn', items: [['Docs', icons.book]] },
];

const PILLS: [string, string][] = [
  ['Plan a garden', 'var(--ku-fern, #5ee08a)'],
  ['Map a hiking trail', 'conic-gradient(var(--ku-coral, #ff6b6b) 0 25%, var(--ku-amber, #ffc14d) 0 50%, var(--ku-fern, #5ee08a) 0 75%, var(--ku-lagoon, #4da8ff) 0)'],
  ['Make a firefly game', 'var(--ku-firefly, #e6f36a)'],
  ['3D forest scene', 'var(--ku-aurora, #9d8bf7)'],
];

const CARDS = ['is-meadow', 'is-lagoon', 'is-ember', 'is-bloom'];

const isTyping = (el: EventTarget | null) => {
  const n = el as HTMLElement | null;
  return !!n && (n.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName));
};

export default function ShowcaseDemo() {
  const params = useDemoParams();
  const speed = useSpeed();
  const startLocked = params.get('lock') === '1';
  const startOn = params.get('active') === '1' || startLocked;
  const leaveAtRaw = params.get('leaveAt');
  const fastLeave = params.get('fast') === '1';
  const seekRaw = params.get('seek');
  const seek = seekRaw !== null && Number(seekRaw) >= 0 ? Number(seekRaw) : null;
  const leaveAt = leaveAtRaw !== null && Number(leaveAtRaw) >= 0 ? Number(leaveAtRaw) : null;
  // while a seek holds the page still, the glass's own fade clock is held too: stopped mid-fade,
  // or run out at once when the moment is past the end of the fade
  const glassScale = seek === null ? speed : leaveAt !== null && seek - leaveAt >= GLASS_FADE_SECONDS ? 1e6 : 1e-3;

  const rootRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLElement>(null);
  const wallRef = useRef<BloomWallHandle>(null);
  const seekPhase = useRef<'idle' | 'left' | 'done'>('idle');
  const [on, setOn] = useState(false);
  const [fast, setFast] = useState(false);
  const onRef = useRef(false);
  const pointerIn = useRef(false);
  const locked = useRef(startLocked);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  // hover in: the wall grows out of the chip and the page turns to glass
  const enter = useCallback(() => {
    if (onRef.current) return;
    onRef.current = true;
    setFast(false);
    setOn(true);
  }, []);
  // hover out: the wall folds (quickly after a click), the glass settles back on its own clock
  const leave = useCallback((quick: boolean) => {
    if (!onRef.current) return;
    onRef.current = false;
    setFast(quick);
    setOn(false);
  }, []);
  const sync = useCallback(() => (pointerIn.current || locked.current ? enter() : leave(false)), [enter, leave]);

  // ?active=1: hover once the first frame is on screen, so every layer transitions in as on a real hover
  useEffect(() => {
    if (!startOn) return;
    void rootRef.current?.offsetWidth;
    enter();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ?leaveAt=<s>: leave on a timer, for screenshots
  useEffect(() => {
    if (!startOn || leaveAt === null || seek !== null) return;
    const at = leaveAt;
    const t = window.setTimeout(() => {
      locked.current = false;
      pointerIn.current = false;
      leave(fastLeave);
    }, (at * 1000) / (speedRef.current > 0 ? speedRef.current : 1));
    return () => window.clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ?seek=<s>: step the wall to that moment and hold every CSS animation and transition there.
  // Runs after the wall's own effects, so the hover has already reached the engine.
  useEffect(() => {
    if (seek === null || seekPhase.current === 'done') return;
    const root = rootRef.current;
    const hold = (ms: (a: Animation) => number) => {
      root?.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = Math.max(0, ms(a)); a.pause(); });
    };
    const isTransition = (a: Animation) => typeof CSSTransition !== 'undefined' && a instanceof CSSTransition;
    if (seekPhase.current === 'left') {
      // the fold's transitions began at leaveAt, everything else at load
      seekPhase.current = 'done';
      hold((a) => (isTransition(a) ? (seek - (leaveAt ?? 0)) * 1000 : seek * 1000));
      return;
    }
    if (startOn && !on) return;   // wait for the hover to reach the wall
    const engine = wallRef.current?.engine;
    const leaveTime = startOn && leaveAt !== null && leaveAt < seek ? leaveAt : null;
    if (engine && startOn) {
      const frame = 1 / 60;
      let left = false;
      for (let t = 0; t < seek - 1e-9; t += frame) {
        if (!left && leaveTime !== null && t >= leaveTime - 1e-9) {
          left = true;
          engine.setFastFade(fastLeave);
          engine.setActive(false);
        }
        engine.step(frame);
      }
      engine.stop();
    }
    if (leaveTime === null) {
      seekPhase.current = 'done';
      hold(() => seek * 1000);
      return;
    }
    // settle the hover's transitions at the moment of leaving, then leave: the fold starts from there
    hold((a) => (isTransition(a) ? leaveTime * 1000 : seek * 1000));
    seekPhase.current = 'left';
    locked.current = false;
    pointerIn.current = false;
    leave(fastLeave);
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps

  // H locks the hover on, like a held mouse
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === 'h' || e.key === 'H') { locked.current = !locked.current; sync(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sync]);

  return (
    <div className="ku-show" ref={rootRef}>
      <div className="ku-show-layout">
        {/* ------------------------------------------------ app sidebar */}
        <nav className="ku-show-nav" aria-label="Example app">
          <a className="ku-show-lockup" href="#/showcase"><Logo size={22} title="" />kodeui</a>
          <div className="ku-show-list">
            {NAV.map((group) => (
              <div key={group.label}>
                <div className="ku-show-label">{group.label}</div>
                {group.items.map(([name, icon, current]) => (
                  <div key={name} className={'ku-show-item' + (current ? ' is-on' : '')} aria-current={current ? 'page' : undefined}>
                    {icon}{name}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="ku-show-promo">
            <GlowCard aria-label="KodeUI 1.0: 12 design components, free">
              <GlowCardTitle>KodeUI 1.0</GlowCardTitle>
              <GlowCardText>12 design components, free</GlowCardText>
            </GlowCard>
          </div>
          <div className="ku-show-bottom" aria-hidden="true">
            <span>{icons.moon}</span>
            <span>{icons.compass}</span>
            <span>{icons.search}</span>
            <span>{icons.acorn}</span>
          </div>
          <div className="ku-show-account"><i />you@example.com</div>
        </nav>

        {/* ------------------------------------------------ main panel, the wall behind the content */}
        <main className="ku-show-panel">
          <BloomWall ref={wallRef} active={on} fastFade={fast} origin={chipRef} timeScale={speed} />
          <div className="ku-show-scroll">
            <GlassReveal active={on} timeScale={glassScale} className="ku-show-wrap">
              <Glass step={2} kind="button" as="button" type="button" className="ku-show-settings" aria-label="Settings">
                {icons.sliders}
              </Glass>

              <div className="ku-show-main">
                <div className="ku-show-title">
                  <div className="ku-show-hero">
                    <Glass
                      step={1}
                      kind="chip"
                      as={LaunchChip}
                      ref={chipRef}
                      className="ku-show-chip"
                      label="KodeUI 1.0 is here"
                      secondaryLabel="12 design components, free"
                      word="Bloom"
                      badge="1"
                      intro="grid"
                      delay={0.4}
                      onMouseEnter={() => { pointerIn.current = true; sync(); }}
                      onMouseLeave={() => { pointerIn.current = false; sync(); }}
                      onClick={() => { if (!locked.current) leave(false); }}
                    />
                    <Glass step={4} kind="text" as="h2" className="ku-show-h">
                      <BlurInText text="Build your ideas with KodeUI" />
                    </Glass>
                  </div>
                </div>

                <div className="ku-show-form">
                  <VoiceInput
                    timeScale={speed}
                    placeholder="Describe an idea, or click the mic and say it"
                    aria-label="Describe an idea"
                    leftActions={<AuroraInputAction round aria-label="Add a file">{icons.add}</AuroraInputAction>}
                    rightActions={<AuroraInputAction className="ku-show-quick">Quick mode {icons.chevron}</AuroraInputAction>}
                    trailingActions={<AuroraInputAction>{icons.drop}Surprise me</AuroraInputAction>}
                  />
                </div>

                <div className="ku-show-pills" aria-label="Ideas">
                  {PILLS.map(([label, color]) => (
                    <Glass key={label} step={2} kind="pill" as="button" type="button" className="ku-show-pill">
                      <i style={{ background: color }} aria-hidden="true" />{label}
                    </Glass>
                  ))}
                </div>
              </div>

              <Glass step={4} kind="panel" as="section" className="ku-show-gallery" aria-label="Gallery">
                <div className="ku-show-head">
                  <Glass step={4} kind="heading" as="h3" className="ku-show-h3">Explore what people built with KodeUI</Glass>
                  <Glass step={4} kind="link" as="a" href="#/showcase" className="ku-show-link" onClick={(e: { preventDefault(): void }) => e.preventDefault()}>
                    Browse the gallery {icons.arrow}
                  </Glass>
                </div>
                <div className="ku-show-cards" aria-hidden="true">
                  {CARDS.map((c) => <Glass key={c} step={4} kind="tile" className={'ku-show-card ' + c} />)}
                </div>
              </Glass>

              <p className="ku-show-hint">Hover the chip above the title. Click it for the quick fold. <kbd>H</kbd> keeps it open.</p>
            </GlassReveal>
          </div>
        </main>
      </div>
    </div>
  );
}

export const usage = `
import { useRef, useState } from 'react';
import { BloomWall } from './kodeui/bloom-wall';
import { GlassReveal, Glass } from './kodeui/glass-reveal';
import { LaunchChip } from './kodeui/launch-chip';
import { BlurInText } from './kodeui/blur-in-text';
import { VoiceInput } from './kodeui/voice-input';

export function Home() {
  const chip = useRef<HTMLElement>(null);
  const [on, setOn] = useState(false);
  const [fast, setFast] = useState(false);
  return (
    <main style={{ position: 'relative', overflow: 'hidden', isolation: 'isolate' }}>
      <BloomWall active={on} fastFade={fast} origin={chip} />
      <GlassReveal active={on} style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ position: 'relative' }}>
          <Glass step={1} kind="chip" as={LaunchChip} ref={chip}
            label="KodeUI 1.0 is here" secondaryLabel="12 design components, free"
            word="Bloom" badge="1" intro="grid" delay={0.4}
            style={{ position: 'absolute', bottom: 'calc(100% + 24px)', left: '50%', transform: 'translateX(-50%)' }}
            onMouseEnter={() => { setFast(false); setOn(true); }}
            onMouseLeave={() => setOn(false)}
            onClick={() => setOn(false)} />
          <Glass step={4} kind="text" as="h1"><BlurInText text="Build your ideas with KodeUI" /></Glass>
        </div>
        <VoiceInput placeholder="Describe an idea, or click the mic and say it" />
        <Glass step={2} kind="pill" as="button">Plan a garden</Glass>
        <Glass step={4} kind="panel" as="section">…</Glass>
      </GlassReveal>
    </main>
  );
}
`;

export const files: string[] = [
  'src/components/kodeui/bloom-wall/',
  'src/components/kodeui/glass-reveal/',
  'src/components/kodeui/glow-card/',
  'src/components/kodeui/aurora-input/',
  'src/components/kodeui/launch-chip/',
  'src/components/kodeui/blur-in-text/',
  'src/components/kodeui/voice-input/',
  'src/components/kodeui/voice-note/',
  'src/components/kodeui/use-live-transcript/',
];
