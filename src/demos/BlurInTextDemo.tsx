/*
 * Blur-in Text demo: the headline at the reference size, words arriving one by one out of a blur.
 * Replay remounts it.
 *
 * Params:
 *   ?stagger=<s>    gap between words (default 0.08)
 *   ?duration=<s>   time per word (default 0.5)
 *   ?blur=<px>      starting blur (default 10)
 *   ?delay=<s>      wait before the first word (default 0)
 */
import type { CSSProperties } from 'react';
import { BlurInText } from '../components/kodeui/blur-in-text';
import { useDemoParams } from '../showcase/speed';

const stage: CSSProperties = { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 'clamp(150px, 20vw, 212px) 24px 32px', gap: 14, textAlign: 'center' };
const headline: CSSProperties = { margin: 0, color: 'var(--ku-text)', font: '300 clamp(28px, 4.8vw, 36px)/1.2em var(--ku-font-display)', letterSpacing: '-.01em' };
const subline: CSSProperties = { margin: 0, maxWidth: 520, color: 'var(--ku-text-2)', font: '400 16px/1.5 var(--ku-font)' };

export default function BlurInTextDemo() {
  const p = useDemoParams();
  const stagger = num(p.get('stagger'), 0.08);
  const duration = num(p.get('duration'), 0.5);
  const blur = num(p.get('blur'), 10);
  const delay = num(p.get('delay'), 0);
  const key = [stagger, duration, blur, delay].join('-');
  return (
    <div style={stage} key={key}>
      <BlurInText as="h2" text="Build your ideas with KodeUI" stagger={stagger} duration={duration} blur={blur} delay={delay} style={headline} />
      <BlurInText as="p" text="Twelve glowing pieces for React, free to copy into your app." stagger={stagger / 2} duration={duration} blur={blur / 2} delay={delay + 0.5} style={subline} />
    </div>
  );
}

function num(v: string | null, fallback: number) {
  const n = v === null ? NaN : Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export const usage = `
import { BlurInText } from './kodeui/blur-in-text';

<BlurInText as="h1" text="Build your ideas with KodeUI" />

// slower, softer
<BlurInText as="p" text="Free to copy into your app." stagger={0.12} duration={0.8} blur={6} delay={0.4} />
`;

export const files: string[] = [
  'src/components/kodeui/blur-in-text/BlurInText.tsx',
  'src/components/kodeui/blur-in-text/blur-in-text.css',
  'src/components/kodeui/blur-in-text/index.ts',
];
