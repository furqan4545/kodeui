import { useEffect, useMemo, useRef, useState } from 'react';
import { getAudioContext } from 'voice-glow';
import { voiceNoteFileName } from '../voice-note/noteFile';

/** Seconds the "thinking" sweep runs at least, so it reads as thinking even when the file is ready at once. */
export const THINK_MIN = 1.6;
/** How long an error stays in the box, ms. */
const MESSAGE_MS = 3500;

/**
 * idle       nothing is happening (a voice note may be showing)
 * requesting waiting for the browser's microphone prompt
 * listening  recording
 * thinking   the recording is being finished (at least THINK_MIN seconds)
 * playing    the voice note is playing back
 */
export type VoiceRecorderState = 'idle' | 'requesting' | 'listening' | 'thinking' | 'playing';

export interface VoiceNoteInfo {
  blob: Blob;
  /** An object URL for the blob. It is revoked when the note is removed or replaced, or the recorder unmounts. */
  url: string;
  seconds: number;
  mimeType: string;
  /** voice-note-YYYYMMDD-HHMMSS.webm (or .m4a / .ogg, from the recorder's type). */
  fileName: string;
}

export interface UseVoiceRecorderOptions {
  /** 1 = real time. Scales the thinking time and the message timer. */
  timeScale?: number;
  /** Seconds the thinking state lasts at least. Default THINK_MIN (1.6). */
  thinkMin?: number;
  /** Recording has begun (the mic is live). A good moment to start a live transcript. */
  onListen?: () => void;
  /** The mic has closed: kept = true after finish() (the file is ready), false after cancel(). */
  onMicClosed?: (kept: boolean) => void;
  /** A new voice note is ready. */
  onVoiceNote?: (note: VoiceNoteInfo) => void;
  /** start() was called while the note plays: stop the playback. */
  onStopPlayback?: () => void;
}

export interface VoiceRecorder {
  state: VoiceRecorderState;
  /** The live microphone while listening, the playing note's stream while playing, else null. */
  stream: MediaStream | null;
  /** The last voice note, until it is removed. */
  note: VoiceNoteInfo | null;
  /** A short sentence after a failure (blocked mic, no mic, no recording support). Clears itself after 3.5 s. */
  message: string | null;
  start(): Promise<void>;
  finish(): Promise<void>;
  cancel(): void;
  /** finish() while listening, start() otherwise. */
  toggle(): void;
  removeNote(): void;
  /** Wire a voice note's onPlayingChange here, so the state becomes 'playing' and `stream` the note's audio. */
  setPlaying(playing: boolean, stream: MediaStream | null): void;
  /** The state right now, outside React's render (for animation frames and key handlers). */
  getState(): VoiceRecorderState;
  /** Seconds since thinking began (scaled by timeScale), or null when not thinking. */
  sweepTime(): number | null;
}

// the browser's voice clean-up is off, so a glow sees the real dynamics of the voice
const MIC_CONSTRAINTS: MediaStreamConstraints = {
  audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
};

const stopTracks = (s: MediaStream | null) => s?.getTracks().forEach((t) => t.stop());

/**
 * Records a voice note with MediaRecorder: idle → requesting → listening → thinking → idle (with a note),
 * and idle ⇄ playing while the note plays. Works in every browser with getUserMedia and MediaRecorder;
 * the audio stays on the page.
 */
export function useVoiceRecorder(options: UseVoiceRecorderOptions = {}): VoiceRecorder {
  const opts = useRef(options);
  opts.current = options;

  const [state, setStateView] = useState<VoiceRecorderState>('idle');
  const [stream, setStreamView] = useState<MediaStream | null>(null);
  const [note, setNote] = useState<VoiceNoteInfo | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const r = useRef({
    state: 'idle' as VoiceRecorderState,
    mic: null as MediaStream | null,
    recorder: null as MediaRecorder | null,
    chunks: [] as Blob[],
    recStart: 0,
    sweepStart: 0,
    request: 0,            // bumps on every start / cancel, so a late microphone answer can tell it is stale
    noteUrl: null as string | null,
    timers: new Set<ReturnType<typeof setTimeout>>(),
    messageTimer: 0 as ReturnType<typeof setTimeout> | 0,
    alive: true,
  });

  const api = useMemo<Omit<VoiceRecorder, 'state' | 'stream' | 'note' | 'message'>>(() => {
    const s = r.current;
    const scale = () => Math.max(0.01, opts.current.timeScale ?? 1);
    const now = (): VoiceRecorderState => s.state;   // read through a call: the state changes while we await

    const wait = (ms: number) => new Promise<void>((resolve) => {
      const id = setTimeout(() => { s.timers.delete(id); resolve(); }, ms);
      s.timers.add(id);
    });

    const setState = (next: VoiceRecorderState) => {
      s.state = next;
      setStateView(next);
      if (next !== 'idle') clearMessage();
    };
    const setStream = (next: MediaStream | null) => setStreamView(next);

    const clearMessage = () => {
      if (s.messageTimer) clearTimeout(s.messageTimer);
      s.messageTimer = 0;
      setMessage(null);
    };
    const flash = (text: string) => {
      if (s.messageTimer) clearTimeout(s.messageTimer);
      setMessage(text);
      s.messageTimer = setTimeout(() => { s.messageTimer = 0; setMessage(null); }, MESSAGE_MS / scale());
    };

    const closeMic = () => {
      stopTracks(s.mic);
      s.mic = null;
    };

    const setPlaying = (playing: boolean, playStream: MediaStream | null) => {
      if (playing) {
        if (s.state !== 'idle') return;
        setStream(playStream);
        setState('playing');
      } else if (s.state === 'playing') {
        setStream(null);
        setState('idle');
      }
    };

    const start = async () => {
      if (s.state === 'playing') {
        opts.current.onStopPlayback?.();
        setPlaying(false, null);
      }
      if (s.state !== 'idle') return;
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        flash('This browser cannot record audio.');
        return;
      }
      setState('requesting');
      getAudioContext();   // inside the click, so Safari lets the audio context start
      const ticket = ++s.request;
      let mic: MediaStream;
      try {
        mic = await navigator.mediaDevices.getUserMedia(MIC_CONSTRAINTS);
      } catch (err) {
        if (ticket !== s.request || !s.alive) return;
        setState('idle');
        flash(err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Microphone blocked: allow it in the address bar.'
          : 'No microphone found.');
        return;
      }
      // cancelled (or unmounted) while the prompt was open
      if (ticket !== s.request || now() !== 'requesting' || !s.alive) { stopTracks(mic); return; }

      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(mic);
      } catch {
        stopTracks(mic);
        setState('idle');
        flash('This browser cannot record audio.');
        return;
      }
      s.mic = mic;
      s.chunks = [];
      recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size) s.chunks.push(ev.data); };
      recorder.start(250);
      s.recorder = recorder;
      s.recStart = performance.now();
      setStream(mic);
      opts.current.onListen?.();
      setState('listening');
    };

    const showNote = (blob: Blob, seconds: number) => {
      if (s.noteUrl) URL.revokeObjectURL(s.noteUrl);
      const url = URL.createObjectURL(blob);
      s.noteUrl = url;
      const info: VoiceNoteInfo = { blob, url, seconds, mimeType: blob.type, fileName: voiceNoteFileName(blob.type) };
      setNote(info);
      opts.current.onVoiceNote?.(info);
    };

    const finish = async () => {
      const recorder = s.recorder;
      if (s.state !== 'listening' || !recorder) return;
      const seconds = (performance.now() - s.recStart) / 1000;
      s.sweepStart = performance.now();
      setState('thinking');
      const blob = await new Promise<Blob>((resolve) => {
        const pack = () => resolve(new Blob(s.chunks, { type: recorder.mimeType || 'audio/webm' }));
        recorder.onstop = pack;
        try { recorder.stop(); } catch { pack(); }
      });
      if (s.recorder === recorder) s.recorder = null;
      if (!s.alive || now() !== 'thinking') return;
      closeMic();
      setStream(null);
      opts.current.onMicClosed?.(true);
      const thinkMs = (opts.current.thinkMin ?? THINK_MIN) * 1000 / scale();
      const left = thinkMs - (performance.now() - s.sweepStart);
      if (left > 0) await wait(left);
      if (!s.alive || now() !== 'thinking') return;
      showNote(blob, seconds);
      setState('idle');
    };

    const cancel = () => {
      if (s.state === 'requesting') { s.request++; setState('idle'); return; }
      if (s.state !== 'listening') return;
      const recorder = s.recorder;
      s.recorder = null;
      if (recorder) {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        try { recorder.stop(); } catch { /* already stopped */ }
      }
      s.chunks = [];
      closeMic();
      setStream(null);
      opts.current.onMicClosed?.(false);
      setState('idle');
    };

    const toggle = () => { if (s.state === 'listening') void finish(); else void start(); };

    const removeNote = () => {
      setPlaying(false, null);
      if (s.noteUrl) URL.revokeObjectURL(s.noteUrl);
      s.noteUrl = null;
      setNote(null);
    };

    const getState = () => s.state;
    const sweepTime = () => (s.state === 'thinking' ? ((performance.now() - s.sweepStart) / 1000) * scale() : null);

    return { start, finish, cancel, toggle, removeNote, setPlaying, getState, sweepTime };
  }, []);

  useEffect(() => {
    const s = r.current;
    s.alive = true;
    return () => {
      s.alive = false;
      s.request++;
      const recorder = s.recorder;
      s.recorder = null;
      if (recorder) {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        try { recorder.stop(); } catch { /* already stopped */ }
      }
      s.chunks = [];
      stopTracks(s.mic);
      s.mic = null;
      s.timers.forEach(clearTimeout);
      s.timers.clear();
      if (s.messageTimer) clearTimeout(s.messageTimer);
      s.messageTimer = 0;
      if (s.noteUrl) URL.revokeObjectURL(s.noteUrl);
      s.noteUrl = null;
      // leave a clean slate, so a remount (StrictMode, hot reload) starts from idle
      s.state = 'idle';
      setStateView('idle');
      setStreamView(null);
      setNote(null);
      setMessage(null);
    };
  }, []);

  return { state, stream, note, message, ...api };
}
