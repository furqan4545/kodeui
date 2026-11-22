import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { VoiceBeam, getAudioContext, LOBE_SPAN } from 'voice-glow';
import type { VoiceBeamMotion } from 'voice-glow';
import { AuroraInput, AuroraInputAction } from '../aurora-input';
import type { AuroraInputProps } from '../aurora-input';
import { VoiceNote } from '../voice-note';
import type { VoiceNoteHandle } from '../voice-note';
import { useLiveTranscript } from '../use-live-transcript';
import { useVoiceRecorder } from './useVoiceRecorder';
import type { VoiceNoteInfo, VoiceRecorderState } from './useVoiceRecorder';
import { CloseIcon, MicIcon, StopIcon } from './icons';
import './voice-input.css';

/*
 * VoiceInput: the Aurora Input with a microphone.
 *
 *   Click the mic   the glow rises from the bottom of the box with your voice while it records,
 *                   and (where the browser can) your words are typed into the box as you speak.
 *   Click it again  the glow gathers into one beam that sweeps side to side ("Thinking…") for at
 *                   least 1.6 s while the recording is finished, then a voice note appears.
 *   ✕ or Escape     cancels: nothing is kept and the text goes back to what it was.
 *   Play the note   the glow listens to the recording while it plays.
 *
 * Privacy: the recording itself never leaves the page. The live words (`transcribe`, on by default)
 * come from the browser's speech service, which sends the audio away: Chrome to Google, Edge to
 * Microsoft. Pass transcribe={false} to keep everything on the device.
 */

/** Seconds for one left → right → left pass of the thinking sweep. */
export const SWEEP_PERIOD = 1.9;

/** The glow's lobe colours, centre first, then the pairs outward: fern, lagoon, bloom, sea glass, amber, aurora, firefly. */
export const NATURE_GLOW_COLORS: readonly string[] = ['#5ee08a', '#4da8ff', '#ff8fc8', '#3cd6c4', '#ffc14d', '#9d8bf7', '#e6f36a'];

const easeOut3 = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

/** The glow is tuned for a ~350 px input; wider boxes scale it up, from 1 at 440 px to at most 1.5. */
export function glowScaleFor(boxWidth: number): number {
  return Math.min(1.5, Math.max(1, boxWidth / 440));
}

/**
 * The thinking sweep at `t` seconds: the lobes gather into one beam in 0.35 s, and the beam swings
 * across the box (reaching full swing in 0.5 s), a little wider where it moves fastest.
 */
export function sweepMotion(t: number, boxWidth: number): VoiceBeamMotion {
  const s = glowScaleFor(boxWidth);
  const halfRing = (LOBE_SPAN / 2) * s;            // offset is measured in half-widths of the scaled lobe ring
  const swing = Math.max(0.6, (boxWidth / 2 - 90 * s) / halfRing);
  const phase = (t / SWEEP_PERIOD) * Math.PI * 2;
  return {
    gather: easeOut3(t / 0.35),
    offset: swing * Math.sin(phase) * easeOut3(t / 0.5),
    stretch: 0.45 * Math.abs(Math.cos(phase)),
    heldLevel: 0.55,
    cornerFollow: 0,
  };
}

export interface VoiceInputProps extends Omit<AuroraInputProps, 'overlay' | 'top'> {
  /**
   * Live words while you speak, from the browser's speech service. Default true.
   * Privacy: Chrome sends that audio to Google and Edge to Microsoft; false keeps it on the device.
   */
  transcribe?: boolean;
  /** Language for the live words, e.g. 'en-GB'. Default: the browser's language. */
  lang?: string;
  /** voice-glow lobe colours, centre first. Default NATURE_GLOW_COLORS. */
  glowColors?: readonly string[];
  /** A recording is ready. The url is revoked when the note is removed or replaced. */
  onVoiceNote?: (note: VoiceNoteInfo) => void;
  /** Buttons after the mic and cancel buttons (rightActions come before them). */
  trailingActions?: ReactNode;
  /** 1 = real time. Scales the thinking time and the sweep. */
  timeScale?: number;
}

export interface VoiceInputHandle {
  start(): void;
  finish(): void;
  cancel(): void;
  /** Clear the voice note from the box (e.g. after you sent it). */
  removeNote(): void;
  readonly state: VoiceRecorderState;
}

export const VoiceInput = forwardRef<VoiceInputHandle, VoiceInputProps>(function VoiceInput(props, ref) {
  const {
    transcribe = true, lang, glowColors = NATURE_GLOW_COLORS, onVoiceNote, trailingActions, timeScale = 1,
    value, defaultValue, onChange, placeholder = '', rightActions, className, disabled, ...rest
  } = props;

  // ---- the text: controlled when `value` is given
  const [ownText, setOwnText] = useState(defaultValue ?? '');
  const controlled = value !== undefined;
  const text = controlled ? value : ownText;
  const live = useRef({ text, controlled, onChange, onVoiceNote, transcribe });
  live.current = { text, controlled, onChange, onVoiceNote, transcribe };
  const setText = useCallback((next: string) => {
    live.current.text = next;
    if (!live.current.controlled) setOwnText(next);
    live.current.onChange?.(next);
  }, []);

  // ---- live words: added after the text that was there when recording began
  const speech = useLiveTranscript({ lang, continuous: true, interim: true });
  const speechRef = useRef(speech);
  speechRef.current = speech;
  const session = useRef<{ base: string; text: string; interim: string } | null>(null);

  const noteRef = useRef<VoiceNoteHandle>(null);
  const rec = useVoiceRecorder({
    timeScale,
    onListen: () => {
      session.current = null;
      const sp = speechRef.current;
      if (!live.current.transcribe || !sp.supported) return;
      sp.reset();
      session.current = { base: live.current.text.trim(), text: '', interim: '' };
      sp.start();
    },
    onMicClosed: (kept) => {
      const s = session.current;
      if (!s) return;
      if (kept) {
        speechRef.current.stop();      // words still on their way are added when they arrive
      } else {
        speechRef.current.abort();
        session.current = null;
        setText(s.base);
      }
    },
    onVoiceNote: (note) => live.current.onVoiceNote?.(note),
    onStopPlayback: () => noteRef.current?.stop(),
  });

  useEffect(() => {
    const s = session.current;
    if (!s || (s.text === speech.text && s.interim === speech.interim)) return;
    s.text = speech.text;
    s.interim = speech.interim;
    const said = (speech.text + speech.interim).trim();
    setText(s.base ? (said ? s.base + ' ' + said : s.base) : said);
  }, [speech.text, speech.interim, setText]);

  // ---- Escape cancels a recording (or the open microphone prompt)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = rec.getState();
      if (e.key === 'Escape' && (st === 'listening' || st === 'requesting')) rec.cancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rec.getState, rec.cancel]);

  useImperativeHandle(ref, () => ({
    start: () => { void rec.start(); },
    finish: () => { void rec.finish(); },
    cancel: rec.cancel,
    removeNote: rec.removeNote,
    get state() { return rec.getState(); },
  }), [rec.start, rec.finish, rec.cancel, rec.removeNote, rec.getState]);

  // ---- the glow: scaled with the box, gathered into a sweeping beam while thinking
  const hostRef = useRef<HTMLDivElement>(null);
  const boxWidth = useRef(0);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    let first = true;
    const measure = () => {
      boxWidth.current = el.clientWidth;
      const next = glowScaleFor(el.clientWidth);
      setScale((prev) => (first || Math.abs(next - prev) > 0.02 ? next : prev));
      first = false;
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const level = useCallback(() => (rec.getState() === 'thinking' ? 0.5 : 0), [rec.getState]);
  const motion = useCallback(() => {
    const t = rec.sweepTime();
    return t === null ? null : sweepMotion(t, boxWidth.current || hostRef.current?.clientWidth || 0);
  }, [rec.sweepTime]);

  const { state } = rec;
  const listening = state === 'listening';
  const hearing = listening || state === 'playing';
  const shownPlaceholder = listening ? 'Listening…' : state === 'thinking' ? 'Thinking…' : (rec.message ?? placeholder);
  const status = listening ? 'Listening' : state === 'thinking' ? 'Finishing the voice note' : (rec.message ?? '');

  const overlay = (
    <div className="ku-voice-glow" ref={hostRef} data-state={state}>
      <VoiceBeam
        stream={hearing ? rec.stream : null}
        level={level}
        motion={motion}
        active={hearing || state === 'thinking'}
        borderRadius={24}
        scale={scale}
        colors={glowColors as string[]}
        style={{ position: 'absolute', inset: 0 }}
      >
        <div className="ku-voice-glow-host" />
      </VoiceBeam>
    </div>
  );

  const note = rec.note && (
    <VoiceNote
      key={rec.note.url}
      ref={noteRef}
      src={rec.note.url}
      seconds={rec.note.seconds}
      fileName={rec.note.fileName}
      playable={state === 'idle' || state === 'playing'}
      onBeforePlay={getAudioContext}
      onPlayingChange={rec.setPlaying}
      onRemove={rec.removeNote}
    />
  );

  const actions = (
    <>
      {rightActions}
      <AuroraInputAction
        round
        className={'ku-voice-btn ku-voice-mic' + (listening ? ' is-recording' : '')}
        aria-pressed={listening}
        aria-label={listening ? 'Stop and keep the recording' : 'Record your voice'}
        disabled={disabled || state === 'requesting' || state === 'thinking'}
        onClick={rec.toggle}
      >
        {listening ? <StopIcon /> : <MicIcon />}
      </AuroraInputAction>
      <AuroraInputAction
        round
        className="ku-voice-btn ku-voice-cancel"
        aria-label="Cancel the recording"
        hidden={!(listening || state === 'requesting')}
        onClick={rec.cancel}
      >
        <CloseIcon />
      </AuroraInputAction>
      {trailingActions}
      <span className="ku-voice-status" role="status" aria-live="polite">{status}</span>
    </>
  );

  const busy = state !== 'idle' && state !== 'playing';
  return (
    <AuroraInput
      {...rest}
      value={text}
      onChange={setText}
      placeholder={shownPlaceholder}
      disabled={disabled}
      className={'ku-voice-input' + (busy ? ' is-voice' : '') + (className ? ' ' + className : '')}
      overlay={overlay}
      top={note || undefined}
      rightActions={actions}
    />
  );
});
