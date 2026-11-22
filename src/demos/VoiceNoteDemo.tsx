/*
 * Voice Note demo: a note made from a short chime built in code (a WAV blob, no files),
 * in a box where the glow listens to it while it plays.
 *
 * URL params (after #/voice-note?):
 *   play=1   try to play on mount (works where the browser allows autoplay)
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { VoiceBeam, getAudioContext } from 'voice-glow';
import { VoiceNote } from '../components/kodeui/voice-note';
import type { VoiceNoteHandle } from '../components/kodeui/voice-note';
import { NATURE_GLOW_COLORS, glowScaleFor } from '../components/kodeui/voice-input';
import { useDemoParams } from '../showcase/speed';

const CSS = `
.vn-demo { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: 24px; box-sizing: border-box; }
.vn-demo-box {
  position: relative; isolation: isolate; box-sizing: border-box; width: 100%; max-width: 560px; min-height: 140px;
  display: flex; flex-direction: column; gap: 20px; padding: 20px 16px; border-radius: 24px;
  background: var(--ku-surface, #131e18); border: 1px solid var(--ku-outline, #24342c);
}
.vn-demo-glow { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; z-index: 0; }
.vn-demo-glow-host { width: 100%; height: 100%; border-radius: 24px; }
.vn-demo-box > :not(.vn-demo-glow) { position: relative; z-index: 1; }
.vn-demo-text { margin: 0; color: var(--ku-text-2, #a2b6aa); font-size: 14px; line-height: 20px; }
.vn-demo-empty { color: var(--ku-text-3, #6e8579); font-size: 14px; line-height: 40px; }
.vn-demo-btn {
  height: 36px; padding: 0 14px; border-radius: 9999px; cursor: pointer; font: inherit; font-weight: 500;
  background: var(--ku-surface-highest, #213029); border: 1px solid var(--ku-outline, #24342c); color: var(--ku-text, #e8f1eb);
}
.vn-demo-btn:focus-visible { outline: 2px solid var(--ku-fern, #5ee08a); outline-offset: 2px; }
.vn-demo-row { display: flex; align-items: center; gap: 10px; }
`;

/** A soft four-note chime (C, E, G, high C) as a 16-bit mono WAV. */
function makeChime(): { blob: Blob; seconds: number } {
  const rate = 24000;
  const seconds = 2.6;
  const n = Math.round(rate * seconds);
  const pcm = new Float32Array(n);
  const notes: [number, number][] = [[0, 523.25], [0.42, 659.25], [0.84, 783.99], [1.38, 1046.5]];
  for (const [at, freq] of notes) {
    const from = Math.round(at * rate);
    for (let i = from; i < n; i++) {
      const t = (i - from) / rate;
      const env = Math.min(1, t / 0.008) * Math.exp(-t * 3.2);
      pcm[i] += env * (0.55 * Math.sin(2 * Math.PI * freq * t) + 0.18 * Math.sin(4 * Math.PI * freq * t) + 0.06 * Math.sin(6 * Math.PI * freq * t));
    }
  }
  const bytes = new ArrayBuffer(44 + n * 2);
  const v = new DataView(bytes);
  const text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); text(8, 'WAVE');
  text(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  text(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const fade = Math.min(1, (n - i) / (rate * 0.05));
    const s = Math.max(-1, Math.min(1, pcm[i] * 0.7 * fade));
    v.setInt16(44 + i * 2, Math.round(s * 32767), true);
  }
  return { blob: new Blob([bytes], { type: 'audio/wav' }), seconds };
}

export default function VoiceNoteDemo() {
  const params = useDemoParams();
  const [note, setNote] = useState<{ url: string; seconds: number } | null>(null);
  const [playing, setPlaying] = useState<{ on: boolean; stream: MediaStream | null }>({ on: false, stream: null });
  const noteRef = useRef<VoiceNoteHandle>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const make = useCallback(() => {
    const { blob, seconds } = makeChime();
    setNote({ url: URL.createObjectURL(blob), seconds });
  }, []);

  const made = useRef(false);
  useEffect(() => { if (!made.current) { made.current = true; make(); } }, [make]);
  // revoke each note's URL when it is replaced or the demo goes away
  useEffect(() => () => { if (note) URL.revokeObjectURL(note.url); }, [note]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setScale(glowScaleFor(el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const autoplay = params.get('play') === '1';
  useEffect(() => {
    if (!autoplay || !note) return;
    const id = window.setTimeout(() => noteRef.current?.play(), 300);
    return () => window.clearTimeout(id);
  }, [autoplay, note]);

  return (
    <div className="vn-demo">
      <style>{CSS}</style>
      <div className="vn-demo-box" ref={boxRef}>
        <div className="vn-demo-glow" aria-hidden="true">
          <VoiceBeam
            stream={playing.on ? playing.stream : null}
            active={playing.on}
            borderRadius={24}
            scale={scale}
            colors={NATURE_GLOW_COLORS as string[]}
            style={{ position: 'absolute', inset: 0 }}
          >
            <div className="vn-demo-glow-host" />
          </VoiceBeam>
        </div>
        <p className="vn-demo-text">A short chime made in code. Play it and the glow listens to it.</p>
        {note ? (
          <VoiceNote
            key={note.url}
            ref={noteRef}
            src={note.url}
            seconds={note.seconds}
            fileName="kodeui-chime.wav"
            onBeforePlay={getAudioContext}
            onPlayingChange={(on, stream) => setPlaying({ on, stream })}
            onRemove={() => { setPlaying({ on: false, stream: null }); setNote(null); }}
          />
        ) : (
          <div className="vn-demo-row">
            <span className="vn-demo-empty">The note is gone.</span>
            <button type="button" className="vn-demo-btn" onClick={make}>Make a new one</button>
          </div>
        )}
      </div>
    </div>
  );
}

export const usage = `
import { VoiceNote } from './components/kodeui/voice-note';

<VoiceNote
  src={note.url}                 // e.g. URL.createObjectURL(blob)
  seconds={note.seconds}
  fileName="voice-note.webm"     // what Save downloads
  onRemove={() => setNote(null)}
  onPlayingChange={(playing, stream) => setGlowStream(playing ? stream : null)}
/>
`;

export const files: string[] = [
  'src/components/kodeui/voice-note/VoiceNote.tsx',
  'src/components/kodeui/voice-note/noteFile.ts',
  'src/components/kodeui/voice-note/voice-note.css',
  'src/components/kodeui/voice-note/index.ts',
];
