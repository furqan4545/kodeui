/*
 * Aurora Input demo: the prompt box at full width (874 px at most) under a headline.
 * URL params:
 *   ?value=Some%20text   start with this text in the box
 */
import { useRef, useState } from 'react';
import { AuroraInput, AuroraInputAction } from '../components/kodeui/aurora-input';
import { useDemoParams } from '../showcase/speed';
import { Annotation } from '../showcase/Annotation';

const CSS = `
.ku-demo-ai { position: absolute; inset: 0; overflow: auto; }
.ku-demo-ai-content { display: flex; flex-direction: column; align-items: center; gap: 24px; min-height: 100%; box-sizing: border-box;
  padding: clamp(110px, 22vh, 212px) 24px 32px; }
.ku-demo-ai-title { margin: 0; text-align: center; font: 300 36px/1.2 var(--ku-font-display); letter-spacing: -.01em; color: var(--ku-text); }
.ku-demo-ai-form { width: 100%; max-width: 874px; }
.ku-demo-ai-note { min-height: 20px; margin: -8px 0 0; color: var(--ku-text-3); font-size: 13px; text-align: center; }
.ku-demo-ai-note b { color: var(--ku-text-2); font-weight: 500; }
.ku-demo-ai-spark { color: var(--ku-fern); }
.ku-demo-ai-annot { align-self: center; width: 100%; max-width: 874px; box-sizing: border-box; margin-top: 34px; padding-left: 30%; }
.ku-demo-ai-annot .sc-annot { max-width: 440px; }
@media (max-width: 760px) { .ku-demo-ai-annot { padding-left: 22%; margin-top: 44px; } }
@media (max-width: 760px) { .ku-demo-ai-title { font-size: 28px; } }
/* one page scroll on a phone, not a box inside the page */
@media (max-width: 760px) {
  .ku-demo-ai { position: relative; inset: auto; overflow: visible; }
  .ku-demo-ai-content { min-height: 640px; }
}
`;

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const actionIcons = {
  attach: <svg viewBox="0 0 24 24" {...stroke}><rect x="4.5" y="4.5" width="15" height="15" rx="5" /><path d="M12 9v6M9 12h6" /></svg>,
  chevron: <svg viewBox="0 0 24 24" {...stroke} strokeWidth={1.8}><path d="m8 10.5 4 4 4-4" /></svg>,
  mic: <svg viewBox="0 0 24 24" {...stroke}><rect x="9.2" y="3.5" width="5.6" height="10.5" rx="2.8" /><path d="M6 11.5a6 6 0 0 0 12 0M12 17.5v3M9.5 20.5h5" /></svg>,
  sprout: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.2 21v-6.4C7.4 14.4 5 12 5 8.2c3.9 0 6.3 2.2 6.9 5.4.4-4.5 3-7.3 7.4-7.3 0 4.6-2.6 7.6-6.5 8.1V21z" /></svg>,
};

export default function AuroraInputDemo() {
  const params = useDemoParams();
  const [value, setValue] = useState(() => params.get('value') ?? '');
  const [sent, setSent] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLDivElement>(null);

  const send = (text: string) => {
    if (!text.trim()) return;
    setSent(text.trim());
    setValue('');
  };

  return (
    <div className="ku-demo-ai" ref={root}>
      <style>{CSS}</style>
      <div className="ku-demo-ai-content">
        <h2 className="ku-demo-ai-title">Build your ideas with KodeUI</h2>
        <div className="ku-demo-ai-form" ref={form}>
          <AuroraInput
            value={value}
            onChange={setValue}
            onSubmit={send}
            placeholder="Describe an idea, or click the mic and say it"
            leftActions={<AuroraInputAction round aria-label="Attach a file">{actionIcons.attach}</AuroraInputAction>}
            rightActions={
              <>
                <AuroraInputAction>Quick mode {actionIcons.chevron}</AuroraInputAction>
                <AuroraInputAction round aria-label="Speak your idea">{actionIcons.mic}</AuroraInputAction>
                <AuroraInputAction onClick={() => send(value)}>
                  <span className="ku-demo-ai-spark">{actionIcons.sprout}</span>Grow it
                </AuroraInputAction>
              </>
            }
          />
        </div>
        <p className="ku-demo-ai-note" aria-live="polite">
          {sent ? <>Sent: <b>{sent.length > 80 ? sent.slice(0, 80) + '…' : sent}</b></> : 'Enter sends · Shift+Enter adds a line'}
        </p>
        <div className="ku-demo-ai-annot">
          <Annotation
            root={root}
            target={form}
            text={"If you want a glowing input bar like this,\nuse this component."}
            accent="use this component"
            from="top"
            fromAt={0.08}
            to={{ x: 0.2, y: 1 }}
            gap={10}
            bend={-34}
            delay={0.9}
            done={value.length > 0}
          />
        </div>
      </div>
    </div>
  );
}

export const usage = `
import { AuroraInput, AuroraInputAction } from './kodeui/aurora-input';

<AuroraInput
  placeholder="Describe an idea, or click the mic and say it"
  onSubmit={(text) => send(text)}
  leftActions={<AuroraInputAction round aria-label="Attach">+</AuroraInputAction>}
  rightActions={<AuroraInputAction onClick={send}>Grow it</AuroraInputAction>}
/>

// options: value / defaultValue / onChange, stepEvery={3}, colors={['#3cd6c4', '#5ee08a', '#9d8bf7', '#ff8fc8']},
// top={<VoiceNote />} (above the text), overlay={<Glow />} (behind the text), textareaRef
`;

export const files: string[] = [
  'src/components/kodeui/aurora-input/AuroraInput.tsx',
  'src/components/kodeui/aurora-input/aurora-input.css',
  'src/components/kodeui/aurora-input/index.ts',
];
