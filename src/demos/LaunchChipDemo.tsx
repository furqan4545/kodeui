/*
 * Launch Chip demo: the chip floats 24px above the headline, placed in the stage the same way as in
 * the reference page (centred column, headline 212px from the top). The intro plays on mount; Replay remounts.
 *
 * Params:
 *   ?intro=splash|grid|none   which intro plays (default grid: the timing used with a Bloom Wall intro)
 *   ?delay=<s>                seconds before the chip enters (default 0.4)
 *   ?secondary=<text>         the line the label rolls to (default "11 design components, free");
 *                             a shorter one shows the narrowing variant
 */
import type { CSSProperties } from 'react';
import { LaunchChip } from '../components/kodeui/launch-chip';
import { BlurInText } from '../components/kodeui/blur-in-text';
import { useDemoParams } from '../showcase/speed';

const scroller: CSSProperties = { position: 'absolute', inset: 0, overflowX: 'hidden', overflowY: 'auto' };
// the chip and headline sit in the middle of the stage, a little above centre (the chip floats 62 px above the headline)
const content: CSSProperties = { position: 'relative', minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 24px 64px' };
const column: CSSProperties = { width: '100%', maxWidth: 874, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, paddingTop: 62 };
const titleRow: CSSProperties = { display: 'flex', justifyContent: 'center', width: '100%' };
const titleWrap: CSSProperties = { position: 'relative', display: 'flex', justifyContent: 'center' };
const chipPlace: CSSProperties = { position: 'absolute', bottom: 'calc(100% + 24px)', left: '50%', transform: 'translateX(-50%)' };
const headline: CSSProperties = { margin: 0, color: 'var(--ku-text)', font: '300 clamp(28px, 4.8vw, 36px)/1.2em var(--ku-font-display)', letterSpacing: '-.01em', textAlign: 'center' };

export default function LaunchChipDemo() {
  const params = useDemoParams();
  const raw = params.get('intro');
  const intro = raw === 'splash' || raw === 'none' ? raw : 'grid';
  const delay = num(params.get('delay'), 0.4);
  const secondary = params.get('secondary') || '11 design components, free';

  return (
    <div style={scroller} key={`${intro}-${delay}-${secondary}`}>
      <div style={content}>
        <div style={column}>
          <div style={titleRow}>
            <div style={titleWrap}>
              <LaunchChip
                label="KodeUI 1.0 is here"
                secondaryLabel={secondary}
                word="Bloom"
                badge="1"
                intro={intro}
                delay={delay}
                style={chipPlace}
              />
              <BlurInText as="h2" text="Build your ideas with KodeUI" style={headline} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function num(v: string | null, fallback: number) {
  const n = v === null ? NaN : Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export const usage = `
import { LaunchChip } from './kodeui/launch-chip';

<LaunchChip
  label="KodeUI 1.0 is here"
  secondaryLabel="11 design components, free"
  word="Bloom"
  badge="1"
  intro="splash"        // or "grid" with a Bloom Wall, or "none"
  delay={1.3}           // seconds before it enters
  onClick={() => openReleaseNotes()}
/>
`;

export const files: string[] = [
  'src/components/kodeui/launch-chip/LaunchChip.tsx',
  'src/components/kodeui/launch-chip/launch-chip.css',
  'src/components/kodeui/launch-chip/icons.tsx',
  'src/components/kodeui/launch-chip/index.ts',
];
