/*
 * Voice Input demo: the prompt box under the headline, at the study's width (874 px max).
 *
 * URL params (after #/voice-input?):
 *   autostart=1   start recording on mount (for screenshots with a fake microphone)
 *   thinkAt=<s>   finish the recording <s> seconds after mount (then "Thinking…", then the voice note)
 *   text=<words>  start with these words in the box (the live words are added after them)
 *   transcribe=0  no live words
 */
import { useEffect, useRef, useState } from 'react';
import { AuroraInputAction } from '../components/kodeui/aurora-input';
import { VoiceInput } from '../components/kodeui/voice-input';
import type { VoiceInputHandle } from '../components/kodeui/voice-input';
import { useDemoParams, useSpeed } from '../showcase/speed';

const CSS = `
.vi-demo { position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; }
.vi-demo-col {
  box-sizing: border-box; width: 100%; max-width: 922px; margin: 0 auto; padding: 132px 24px 32px;
  display: flex; flex-direction: column; align-items: center; gap: 24px;
}
.vi-demo-title {
  margin: 0; text-align: center; color: var(--ku-text, #e8f1eb);
  font: 300 36px/1.2 var(--ku-font-display, Georgia, serif); letter-spacing: -.01em;
}
.vi-demo-title em { font-style: normal; color: var(--ku-fern, #5ee08a); }
.vi-demo-box { width: 100%; max-width: 874px; }
.vi-demo-pills {
  display: flex; gap: 10px; width: 100%; max-width: 874px; overflow: hidden;
  -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 96px), transparent calc(100% - 44px));
          mask-image: linear-gradient(90deg, #000 calc(100% - 96px), transparent calc(100% - 44px));
}
.vi-demo-pill {
  flex-shrink: 0; display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 9999px;
  background: var(--ku-surface-high, #192620); border: 1px solid var(--ku-outline, #24342c);
  color: var(--ku-text, #e8f1eb); font-weight: 500; font-size: 14px; line-height: 20px;
}
.vi-demo-pill i { width: 14px; height: 14px; border-radius: 4px; }
.vi-demo-note { max-width: 874px; margin: 4px 0 0; color: var(--ku-text-3, #6e8579); font-size: 12px; line-height: 18px; text-align: center; }
.vi-demo-spark { color: var(--ku-firefly, #e6f36a); }
@media (max-width: 760px) {
  .vi-demo-col { padding-top: 72px; padding-left: 16px; padding-right: 16px; }
  .vi-demo-title { font-size: 28px; }
}
`;

const PILLS: [string, string][] = [
  ['Plan a vegetable garden', 'var(--ku-fern, #5ee08a)'],
  ['Map a forest trail', 'var(--ku-lagoon, #4da8ff)'],
  ['Make a firefly game', 'var(--ku-firefly, #e6f36a)'],
  ['3D scenes of the woods', 'var(--ku-aurora, #9d8bf7)'],
  ['A night sky app', 'var(--ku-seaglass, #3cd6c4)'],
];

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 8.6v6.8M8.6 12h6.8" />
    </svg>
  );
}
function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7.5 10l4.5 4.5 4.5-4.5" />
    </svg>
  );
}
/** a firefly: a bright body and four short glints */
function FireflyIcon() {
  return (
    <svg className="vi-demo-spark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none" />
      <path d="M12 3.2v3M12 17.8v3M3.2 12h3M17.8 12h3" strokeWidth="1.7" />
      <path d="M6.6 6.6l1.4 1.4M16 16l1.4 1.4M17.4 6.6L16 8M8 16l-1.4 1.4" strokeWidth="1.3" opacity=".7" />
    </svg>
  );
}

export default function VoiceInputDemo() {
  const speed = useSpeed();
  const params = useDemoParams();
  const autostart = params.get('autostart') === '1';
  const thinkAt = Number(params.get('thinkAt'));
  const transcribe = params.get('transcribe') !== '0';
  const [text, setText] = useState(() => params.get('text') ?? '');
  const voice = useRef<VoiceInputHandle>(null);

  useEffect(() => {
    if (!autostart) return;
    voice.current?.start();
    if (!(thinkAt >= 0) || params.get('thinkAt') === null) return;
    const due = performance.now() + (thinkAt * 1000) / speed;
    let timer = 0;
    const tryFinish = () => {
      const state = voice.current?.state;
      if (state === 'listening') { voice.current?.finish(); return; }
      if (state === 'requesting') timer = window.setTimeout(tryFinish, 30);   // the mic is still opening
    };
    timer = window.setTimeout(tryFinish, Math.max(0, due - performance.now()));
    return () => { window.clearTimeout(timer); voice.current?.cancel(); };
    // a fresh demo mounts for every Replay, so the params of the first render are the ones that count
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="vi-demo">
      <style>{CSS}</style>
      <div className="vi-demo-col">
        <h2 className="vi-demo-title">Build your ideas with <em>KodeUI</em></h2>
        <div className="vi-demo-box">
          <VoiceInput
            ref={voice}
            value={text}
            onChange={setText}
            onSubmit={() => setText('')}
            transcribe={transcribe}
            timeScale={speed}
            placeholder="Describe an idea, or click the mic and say it"
            aria-label="Describe an idea"
            leftActions={<AuroraInputAction round aria-label="Add a file"><PlusIcon /></AuroraInputAction>}
            rightActions={<AuroraInputAction>Quick mode <ChevronIcon /></AuroraInputAction>}
            trailingActions={<AuroraInputAction><FireflyIcon />Surprise me</AuroraInputAction>}
          />
        </div>
        <div className="vi-demo-pills" aria-label="Ideas">
          {PILLS.map(([label, color]) => (
            <span className="vi-demo-pill" key={label}><i style={{ background: color }} />{label}</span>
          ))}
        </div>
        <p className="vi-demo-note">
          The recording stays on this page. The live words come from your browser&rsquo;s speech service,
          which sends the audio away (Chrome to Google, Edge to Microsoft). Turn them off with <code>transcribe=&#123;false&#125;</code>.
        </p>
      </div>
    </div>
  );
}

export const usage = `
import { VoiceInput } from './components/kodeui/voice-input';

export function Prompt() {
  const [text, setText] = useState('');
  return (
    <VoiceInput
      value={text}
      onChange={setText}
      onSubmit={(words) => send(words)}
      onVoiceNote={({ blob, seconds, fileName }) => upload(blob, fileName, seconds)}
      placeholder="Describe an idea, or click the mic and say it"
      // transcribe={false}  keeps the audio on the device (no live words)
    />
  );
}
`;

export const files: string[] = [
  'src/components/kodeui/voice-input/VoiceInput.tsx',
  'src/components/kodeui/voice-input/useVoiceRecorder.ts',
  'src/components/kodeui/voice-input/icons.tsx',
  'src/components/kodeui/voice-input/voice-input.css',
  'src/components/kodeui/voice-input/index.ts',
  'src/components/kodeui/voice-note/VoiceNote.tsx',
  'src/components/kodeui/voice-note/noteFile.ts',
  'src/components/kodeui/voice-note/voice-note.css',
  'src/components/kodeui/voice-note/index.ts',
  'src/components/kodeui/use-live-transcript/useLiveTranscript.ts',
  'src/components/kodeui/use-live-transcript/index.ts',
  'src/components/kodeui/aurora-input/AuroraInput.tsx',
  'src/components/kodeui/aurora-input/aurora-input.css',
  'src/components/kodeui/aurora-input/index.ts',
];
