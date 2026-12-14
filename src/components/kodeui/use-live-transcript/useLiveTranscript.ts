import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

/*
 * useLiveTranscript: speech to text while you talk, with the browser's own
 * speech recognition (the Web Speech API).
 *
 * Privacy: the recognition is done by the browser's speech service, not on
 * this page. Chrome sends the audio to Google's servers and Edge sends it to
 * Microsoft's. Safari uses Apple's service. Firefox has no service, so
 * `supported` is false there. Only start it when the person has asked for it.
 */

// The Web Speech API is not in TypeScript's DOM types, so here is the part we use.
interface SpeechResultEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}
interface SpeechErrorEvent extends Event {
  readonly error: string;
}
interface SpeechEngine extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechResultEvent) => void) | null;
  onerror: ((ev: SpeechErrorEvent) => void) | null;
  onend: ((ev: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechEngineClass = new () => SpeechEngine;

/** The browser's speech recognition class, or null where there is none (and on the server). */
export function getSpeechRecognition(): SpeechEngineClass | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: SpeechEngineClass; webkitSpeechRecognition?: SpeechEngineClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export interface LiveTranscriptOptions {
  /** BCP 47 language, e.g. 'en-GB'. Default: the browser's language, else 'en-US'. */
  lang?: string;
  /** Keep listening through pauses (and start again when the service ends a session). Default true. */
  continuous?: boolean;
  /** Report words that are still being worked out, in `interim`. Default true. */
  interim?: boolean;
}

export interface LiveTranscript {
  /** false where the browser has no speech recognition (Firefox) and while rendering on the server. */
  supported: boolean;
  listening: boolean;
  /** Every final word since the last reset(), across start() / stop() cycles. */
  text: string;
  /** Words not final yet. Show them greyed out after `text`. */
  interim: string;
  /** A plain sentence when something went wrong, else null. */
  error: string | null;
  start(): void;
  /** Stop listening; words already heard still arrive in `text`. */
  stop(): void;
  /** Stop at once and drop the words not final yet. */
  abort(): void;
  /** Clear `text`, `interim` and `error`. */
  reset(): void;
}

// errors after which starting again would only fail again
const FATAL = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported', 'bad-grammar']);

function describeError(code: string): string {
  switch (code) {
    case 'not-allowed': return 'Microphone blocked: allow it in the address bar.';
    case 'service-not-allowed': return 'Speech to text is turned off in this browser.';
    case 'audio-capture': return 'No microphone found.';
    case 'network': return 'The speech service could not be reached.';
    case 'language-not-supported': return 'This language is not supported by the speech service.';
    default: return `Speech to text stopped (${code}).`;
  }
}

const noSubscribe = () => () => {};
const hasSpeech = () => getSpeechRecognition() !== null;
const onServer = () => false;

export function useLiveTranscript(opts: LiveTranscriptOptions = {}): LiveTranscript {
  const supported = useSyncExternalStore(noSubscribe, hasSpeech, onServer);
  const [listening, setListening] = useState(false);
  const [text, setText] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);

  const optsRef = useRef(opts);
  optsRef.current = opts;

  // live session: the engine, whether the caller still wants it running, the final words so far
  const live = useRef({ engine: null as SpeechEngine | null, wanted: false, heard: '', shortRuns: 0, startedAt: 0, alive: true });

  const detach = (engine: SpeechEngine) => {
    engine.onresult = null;
    engine.onerror = null;
    engine.onend = null;
  };

  const start = useCallback(() => {
    const s = live.current;
    const Engine = getSpeechRecognition();
    if (!Engine) { setError('This browser cannot turn speech into text.'); return; }
    if (s.engine) { s.wanted = true; return; }

    const { lang, continuous = true, interim: wantInterim = true } = optsRef.current;
    const engine = new Engine();
    engine.continuous = continuous;
    engine.interimResults = wantInterim;
    engine.lang = lang || (typeof navigator !== 'undefined' && navigator.language) || 'en-US';

    engine.onresult = (ev) => {
      if (live.current.engine !== engine) return;
      let finals = '';
      let pending = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i]!;
        if (r.isFinal) finals += r[0]!.transcript;
        else pending += r[0]!.transcript;
      }
      if (finals) { s.heard += finals; setText(s.heard); }
      setInterim(pending);
    };
    engine.onerror = (ev) => {
      if (live.current.engine !== engine) return;
      if (ev.error === 'no-speech' || ev.error === 'aborted') return;   // a quiet room, or our own abort
      setError(describeError(ev.error));
      if (FATAL.has(ev.error)) s.wanted = false;
    };
    engine.onend = () => {
      if (live.current.engine !== engine) return;
      // the service ends a session after a pause; start a new one while the caller still wants it
      if (s.wanted && continuous) {
        const ran = performance.now() - s.startedAt;
        s.shortRuns = ran < 300 ? s.shortRuns + 1 : 0;
        if (s.shortRuns < 4) {
          try { s.startedAt = performance.now(); engine.start(); return; } catch { /* fall through */ }
        }
      }
      detach(engine);
      s.engine = null;
      s.wanted = false;
      setInterim('');
      setListening(false);
    };

    s.engine = engine;
    s.wanted = true;
    s.shortRuns = 0;
    s.startedAt = performance.now();
    setError(null);
    setListening(true);
    try {
      engine.start();
    } catch {
      detach(engine);
      s.engine = null;
      s.wanted = false;
      setListening(false);
      setError('Speech to text could not start.');
    }
  }, []);

  const stop = useCallback(() => {
    const s = live.current;
    s.wanted = false;
    if (!s.engine) return;
    try { s.engine.stop(); } catch { /* already stopped */ }
  }, []);

  const abort = useCallback(() => {
    const s = live.current;
    s.wanted = false;
    const engine = s.engine;
    s.engine = null;
    if (engine) {
      detach(engine);
      try { engine.abort(); } catch { /* already stopped */ }
    }
    setInterim('');
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    live.current.heard = '';
    setText('');
    setInterim('');
    setError(null);
  }, []);

  useEffect(() => {
    const s = live.current;
    s.alive = true;
    return () => {
      s.alive = false;
      s.wanted = false;
      const engine = s.engine;
      s.engine = null;
      if (engine) {
        detach(engine);
        try { engine.abort(); } catch { /* already stopped */ }
      }
      setListening(false);
      setInterim('');
    };
  }, []);

  return { supported, listening, text, interim, error, start, stop, abort, reset };
}
