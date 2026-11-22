/*
 * useLiveTranscript demo: start and stop listening, the words appear as you speak
 * (words not final yet in grey), and a plain message where the browser can't do it.
 *
 * URL params (after #/live-transcript?):
 *   lang=<code>   recognition language, e.g. lang=en-GB (default: the browser's)
 */
import { useLiveTranscript } from '../components/kodeui/use-live-transcript';
import { useDemoParams } from '../showcase/speed';

const CSS = `
.lt-demo { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box; }
.lt-demo-card {
  box-sizing: border-box; width: 100%; max-width: 640px; display: flex; flex-direction: column; gap: 16px;
  padding: 20px; border-radius: 24px; background: var(--ku-surface, #131e18); border: 1px solid var(--ku-outline, #24342c);
}
.lt-demo-head { display: flex; align-items: center; gap: 10px; }
.lt-demo-head .grow { flex: 1; }
.lt-demo-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ku-outline-strong, #33463c); }
.lt-demo-dot.is-on { background: var(--ku-coral, #ff6b6b); box-shadow: 0 0 0 4px rgba(255, 107, 107, .18); }
.lt-demo-state { color: var(--ku-text-2, #a2b6aa); font-size: 13px; }
.lt-demo-btn {
  height: 36px; padding: 0 16px; border-radius: 9999px; cursor: pointer; font: inherit; font-weight: 500;
  background: var(--ku-surface-highest, #213029); border: 1px solid var(--ku-outline, #24342c); color: var(--ku-text, #e8f1eb);
}
.lt-demo-btn.is-primary { background: var(--ku-fern, #5ee08a); border-color: transparent; color: var(--ku-night, #060c09); }
.lt-demo-btn.is-stop { background: var(--ku-text, #e8f1eb); border-color: transparent; color: var(--ku-night, #060c09); }
.lt-demo-btn:disabled { opacity: .5; cursor: default; }
.lt-demo-btn:focus-visible { outline: 2px solid var(--ku-fern, #5ee08a); outline-offset: 2px; }
.lt-demo-text {
  min-height: 120px; margin: 0; padding: 14px 16px; border-radius: 16px; background: var(--ku-night, #060c09);
  border: 1px solid var(--ku-outline, #24342c); color: var(--ku-text, #e8f1eb); font-size: 16px; line-height: 24px;
  white-space: pre-wrap; overflow-wrap: anywhere;
}
.lt-demo-interim { color: var(--ku-text-3, #6e8579); }
.lt-demo-hint { color: var(--ku-text-3, #6e8579); }
.lt-demo-msg { margin: 0; padding: 10px 14px; border-radius: 12px; font-size: 13px; line-height: 19px;
  color: var(--ku-amber, #ffc14d); background: rgba(255, 193, 77, .08); border: 1px solid rgba(255, 193, 77, .22); }
.lt-demo-note { margin: 0; color: var(--ku-text-3, #6e8579); font-size: 12px; line-height: 18px; }
`;

export default function LiveTranscriptDemo() {
  const params = useDemoParams();
  const t = useLiveTranscript({ lang: params.get('lang') || undefined, continuous: true, interim: true });
  const empty = !t.text && !t.interim;

  return (
    <div className="lt-demo">
      <style>{CSS}</style>
      <div className="lt-demo-card">
        <div className="lt-demo-head">
          <span className={'lt-demo-dot' + (t.listening ? ' is-on' : '')} aria-hidden="true" />
          <span className="lt-demo-state" role="status">{t.listening ? 'Listening…' : t.supported ? 'Not listening' : 'Not available here'}</span>
          <span className="grow" />
          <button type="button" className="lt-demo-btn" onClick={t.reset} disabled={empty}>Clear</button>
          {t.listening ? (
            <button type="button" className="lt-demo-btn is-stop" onClick={t.stop}>Stop</button>
          ) : (
            <button type="button" className="lt-demo-btn is-primary" onClick={t.start} disabled={!t.supported}>Start listening</button>
          )}
        </div>

        <p className="lt-demo-text" aria-live="polite">
          {empty ? (
            <span className="lt-demo-hint">{t.supported ? 'Press Start listening and say something.' : 'Your words would appear here.'}</span>
          ) : (
            <>
              {t.text.trim()}
              {t.interim && <span className="lt-demo-interim">{t.text.trim() ? ' ' : ''}{t.interim.trim()}</span>}
            </>
          )}
        </p>

        {!t.supported && (
          <p className="lt-demo-msg">
            This browser has no speech to text, so the hook reports <code>supported: false</code>. It works in Chrome, Edge and Safari.
          </p>
        )}
        {t.error && <p className="lt-demo-msg">{t.error}</p>}

        <p className="lt-demo-note">
          Privacy: the browser&rsquo;s speech service does the listening, so your audio is sent away while it runs
          (Chrome sends it to Google, Edge to Microsoft).
        </p>
      </div>
    </div>
  );
}

export const usage = `
import { useLiveTranscript } from './components/kodeui/use-live-transcript';

function Dictation() {
  const { supported, listening, text, interim, error, start, stop, reset } = useLiveTranscript({ lang: 'en-GB' });
  if (!supported) return <p>This browser can't turn speech into text.</p>;
  return (
    <>
      <button onClick={listening ? stop : start}>{listening ? 'Stop' : 'Start'}</button>
      <button onClick={reset}>Clear</button>
      <p>{text} <span style={{ opacity: 0.5 }}>{interim}</span></p>
      {error && <p>{error}</p>}
    </>
  );
}
`;

export const files: string[] = [
  'src/components/kodeui/use-live-transcript/useLiveTranscript.ts',
  'src/components/kodeui/use-live-transcript/index.ts',
];
