/*
 * Glow Card demo: the card at the foot of a narrow app sidebar, as it sits in a real app.
 * URL params:
 *   ?hover=1   show the hover look without a pointer (full-strength lights, bigger glow, 8 s spin)
 */
import { useRef, useState } from 'react';
import { Logo } from '../brand/Logo';
import { GlowCard, GlowCardText, GlowCardTitle } from '../components/kodeui/glow-card';
import { useDemoParams } from '../showcase/speed';
import { Annotation } from '../showcase/Annotation';

const CSS = `
.ku-demo-gc { position: absolute; inset: 0; display: grid; place-items: center; padding: 20px 16px; overflow: hidden; }
/* the app is just its sidebar; the note sits on the stage beside it, so there is no empty main pane */
.ku-demo-gc-row { display: flex; align-items: flex-end; height: min(780px, 100%); max-width: 100%; }
.ku-demo-gc-window {
  display: flex; flex: none; height: 100%;
  background: var(--ku-surface); border: 1px solid var(--ku-outline); border-radius: 18px; overflow: hidden;
  font-size: 14px; line-height: 20px; color: var(--ku-text);
  box-shadow: 0 30px 80px -30px rgba(0, 0, 0, .6);
}
.ku-demo-gc-nav { width: 220px; flex-shrink: 0; padding: 0 8px; display: flex; flex-direction: column; min-height: 0; position: relative; z-index: 0; }
.ku-demo-gc-lockup { height: 64px; flex: none; display: flex; align-items: center; gap: 9px; padding: 0 12px; font: 650 16px/1 var(--ku-font); letter-spacing: -.025em; color: var(--ku-text); }
.ku-demo-gc-list { flex: 1; min-height: 0; overflow: hidden; }
.ku-demo-gc-label { font-size: 11px; letter-spacing: .04em; text-transform: uppercase; color: var(--ku-text-3); padding: 14px 12px 6px; }
.ku-demo-gc-item { display: flex; align-items: center; gap: 10px; height: 28px; padding: 0 12px; border-radius: 8px; color: var(--ku-text-2); font-size: 13px; }
.ku-demo-gc-item svg { width: 16px; height: 16px; opacity: .8; flex: none; }
.ku-demo-gc-item.is-on { background: var(--ku-surface-highest); color: var(--ku-text); }
.ku-demo-gc-promo { display: block; margin-bottom: 12px; padding: 0 8px; }
.ku-demo-gc-bottom { display: flex; gap: 8px; padding: 0 8px 8px; position: relative; }
.ku-demo-gc-bottom span { flex: 1; height: 32px; border-radius: 10px; border: 1px solid var(--ku-outline); display: grid; place-items: center; color: var(--ku-text-2); }
.ku-demo-gc-bottom svg { width: 15px; height: 15px; opacity: .75; }
.ku-demo-gc-account { position: relative; margin: 0 8px 12px; height: 36px; flex: none; border-radius: 10px; border: 1px solid var(--ku-outline); display: flex; align-items: center; gap: 8px; padding: 0 10px; font-size: 12px; color: var(--ku-text-2); }
.ku-demo-gc-account i { width: 18px; height: 18px; border-radius: 50%; background: linear-gradient(135deg, #4f7a5c, #1d2d24); }
.ku-demo-gc-aside { flex: none; width: 300px; padding: 0 0 220px 64px; }
.ku-demo-gc-aside .sc-annot { max-width: 220px; }
@media (max-width: 560px) {
  .ku-demo-gc-aside { display: none; }
}
`;

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const icons = {
  sprout: <svg viewBox="0 0 24 24" {...stroke}><path d="M12 20v-7" /><path d="M12 13c0-4.2 2.8-6.6 7-6.6 0 4.2-2.8 6.6-7 6.6Z" /><path d="M12 15.5c0-3.2-2.2-5.2-5.6-5.2 0 3.2 2.2 5.2 5.6 5.2Z" /></svg>,
  hourglass: <svg viewBox="0 0 24 24" {...stroke}><path d="M7 4h10M7 20h10" /><path d="M8 4c0 4.5 8 5 8 8s-8 3.5-8 8M16 4c0 4.5-8 5-8 8s8 3.5 8 8" /></svg>,
  newIdea: <svg viewBox="0 0 24 24" {...stroke}><rect x="4" y="4" width="16" height="16" rx="5" /><path d="M12 9v6M9 12h6" /></svg>,
  layers: <svg viewBox="0 0 24 24" {...stroke}><path d="M12 4.5 20 8.5l-8 4-8-4 8-4Z" /><path d="m4 12.5 8 4 8-4M4 16.5l8 4 8-4" /></svg>,
  picture: <svg viewBox="0 0 24 24" {...stroke}><rect x="3.5" y="5" width="17" height="14" rx="3" /><path d="m4 16 4.5-4 3 2.5 3.5-4 5 5" /><circle cx="16.5" cy="8.8" r="1.2" /></svg>,
  bars: <svg viewBox="0 0 24 24" {...stroke}><path d="M5.5 19v-7M10.5 19V6.5M15.5 19v-4.5M20 19V9.5" /></svg>,
  book: <svg viewBox="0 0 24 24" {...stroke}><path d="M5 18.5V6a2.5 2.5 0 0 1 2.5-2.5H19v13H7.5A2.5 2.5 0 0 0 5 19a2.5 2.5 0 0 0 2.5 2.5H19" /></svg>,
  moon: <svg viewBox="0 0 24 24" {...stroke}><path d="M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.2 6.2 0 0 0 10.1 10.1Z" /></svg>,
  leaf: <svg viewBox="0 0 24 24" {...stroke}><path d="M5 19c0-8.3 5.7-14 14-14 0 8.3-5.7 14-14 14Z" /><path d="m5 19 7.5-7.5" /></svg>,
  search: <svg viewBox="0 0 24 24" {...stroke}><circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 4.5 4.5" /></svg>,
  sliders: <svg viewBox="0 0 24 24" {...stroke}><path d="M4 8h9M17 8h3M4 16h3M11 16h9" /><circle cx="15" cy="8" r="2" /><circle cx="9" cy="16" r="2" /></svg>,
};

export default function GlowCardDemo() {
  const params = useDemoParams();
  const hovered = params.get('hover') === '1';
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [found, setFound] = useState(false);

  return (
    <div className="ku-demo-gc" ref={root}>
      <style>{CSS}</style>
      <div className="ku-demo-gc-row">
        <div className="ku-demo-gc-window">
          <nav className="ku-demo-gc-nav" aria-label="Example app">
            <div className="ku-demo-gc-lockup"><Logo size={22} title="" />kodeui</div>
            <div className="ku-demo-gc-list">
              <div className="ku-demo-gc-label">Explore</div>
              <div className="ku-demo-gc-item">{icons.sprout}Garden</div>
              <div className="ku-demo-gc-item">{icons.hourglass}Recent</div>
              <div className="ku-demo-gc-label">Build</div>
              <div className="ku-demo-gc-item is-on">{icons.newIdea}New idea</div>
              <div className="ku-demo-gc-item">{icons.layers}My ideas</div>
              <div className="ku-demo-gc-item">{icons.picture}Gallery</div>
              <div className="ku-demo-gc-label">Manage</div>
              <div className="ku-demo-gc-item">{icons.bars}Usage</div>
              <div className="ku-demo-gc-item">{icons.book}Docs</div>
            </div>
  
            <div className="ku-demo-gc-promo" ref={card} onMouseEnter={() => setFound(true)} onFocus={() => setFound(true)}>
              <GlowCard hovered={hovered} aria-label="KodeUI 1.0: 11 design components, free">
                <GlowCardTitle>KodeUI 1.0</GlowCardTitle>
                <GlowCardText>11 design components, free. Copy them into your app.</GlowCardText>
              </GlowCard>
            </div>
            <div className="ku-demo-gc-bottom" aria-hidden="true">
              <span>{icons.moon}</span>
              <span>{icons.leaf}</span>
              <span>{icons.search}</span>
              <span>{icons.sliders}</span>
            </div>
            <div className="ku-demo-gc-account"><i />you@example.com</div>
          </nav>
        </div>
        <div className="ku-demo-gc-aside">
          <Annotation
            root={root}
            target={card}
            text="Hover your cursor here"
            accent="here"
            from="left"
            fromAt={0.6}
            to={{ x: 1, y: 0.5 }}
            gap={14}
            bend={-46}
            delay={0.5}
            done={found || hovered}
          />
        </div>
      </div>
    </div>
  );
}

export const usage = `
import { GlowCard, GlowCardTitle, GlowCardText } from './kodeui/glow-card';

<GlowCard onClick={() => openReleaseNotes()}>
  <GlowCardTitle>KodeUI 1.0</GlowCardTitle>
  <GlowCardText>11 design components, free. Copy them into your app.</GlowCardText>
</GlowCard>

// options: as="a" href="/notes", colors={[c1, c2, c3, c4]}, spin={40}, hoverSpin={8}, radius={16}, hovered
`;

export const files: string[] = [
  'src/components/kodeui/glow-card/GlowCard.tsx',
  'src/components/kodeui/glow-card/glow-card.css',
  'src/components/kodeui/glow-card/index.ts',
];
