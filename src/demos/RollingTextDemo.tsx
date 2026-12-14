/*
 * Rolling Text demo: the chip's label on its own, in a pill that grows to fit the second line,
 * and a three-line version in a sentence. Replay remounts it.
 *
 * Params:
 *   ?loop=0|1     repeat the cycle (default 1); 0 plays it once, like the chip
 *   ?delay=<s>    wait before the first cycle (default 0.5)
 *   ?duration=<s> seconds per two-line cycle (default 8)
 */
import type { CSSProperties } from 'react';
import { RollingText } from '../components/kodeui/rolling-text';
import { Logo } from '../brand/Logo';
import { useDemoParams } from '../showcase/speed';

const stage: CSSProperties = { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '157px 24px 32px', gap: 72 };
const pill: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 12px 6px 6px', whiteSpace: 'nowrap',
  border: '1px solid var(--ku-outline)', borderRadius: 9999, color: 'var(--ku-text)', font: '500 14px/21px var(--ku-font)',
};
const mark: CSSProperties = { display: 'inline-grid', placeItems: 'center', width: 26, height: 26, borderRadius: 9999, background: 'var(--ku-surface-high)' };
const sentence: CSSProperties = { display: 'flex', alignItems: 'center', gap: '0 .3em', color: 'var(--ku-text-2)', font: '300 30px/1.3 var(--ku-font-display)', whiteSpace: 'nowrap' };
const lit: CSSProperties = { color: 'var(--ku-text)' };

export default function RollingTextDemo() {
  const p = useDemoParams();
  const loop = p.get('loop') !== '0';
  const delay = num(p.get('delay'), 0.5);
  const duration = num(p.get('duration'), 8) || 8;
  return (
    <div style={stage} key={`${loop}-${delay}-${duration}`}>
      <span style={pill}>
        <span style={mark}><Logo size={18} title="" /></span>
        <RollingText items={['KodeUI 1.0 is here', '12 design components, free']} delay={delay} duration={duration} loop={loop} />
      </span>
      <div style={sentence}>
        <span>Made for</span>
        <RollingText items={['landing pages', 'dashboards', 'side projects']} delay={delay + 1} duration={duration} loop={loop} style={lit} />
      </div>
    </div>
  );
}

function num(v: string | null, fallback: number) {
  const n = v === null ? NaN : Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export const usage = `
import { RollingText } from './kodeui/rolling-text';

<span className="my-pill">
  <RollingText items={['KodeUI 1.0 is here', '12 design components, free']} loop />
</span>
`;

export const files: string[] = [
  'src/components/kodeui/rolling-text/RollingText.tsx',
  'src/components/kodeui/rolling-text/roll.ts',
  'src/components/kodeui/rolling-text/rolling-text.css',
  'src/components/kodeui/rolling-text/index.ts',
];
