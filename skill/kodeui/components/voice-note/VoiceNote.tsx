import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { formatClock } from './noteFile';
import './voice-note.css';

export interface VoiceNoteProps {
  /** The recording: an object URL or any audio URL. */
  src: string;
  /** Its length, shown as m:ss. */
  seconds: number;
  /** Name for the Save link's download. Default "voice-note". */
  fileName?: string;
  /** Show the ✕ and call this when it is clicked. */
  onRemove?: () => void;
  /**
   * Playback started or stopped. While playing, `stream` is the note's audio as a
   * MediaStream (from captureStream, where the browser has it), so a glow can listen to it.
   */
  onPlayingChange?: (playing: boolean, stream: MediaStream | null) => void;
  /** Called inside the play click, before playback starts (e.g. to wake an AudioContext in Safari). */
  onBeforePlay?: () => void;
  /** false = the play button does nothing (used while a new recording is under way). Default true. */
  playable?: boolean;
  /** The pill's words. Default "Voice note". */
  label?: string;
  /** The download link's words. Default "Save". */
  saveLabel?: string;
  className?: string;
}

export interface VoiceNoteHandle {
  /** Play from the start. */
  play(): void;
  /** Stop playback. */
  stop(): void;
  readonly playing: boolean;
  readonly audio: HTMLAudioElement | null;
}

type CapturableAudio = HTMLAudioElement & {
  captureStream?: () => MediaStream;
  mozCaptureStream?: () => MediaStream;
};

const BARS = 12;

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M9 6.9c0-.8.9-1.3 1.6-.9l8.2 5.1c.6.4.6 1.4 0 1.8L10.6 18c-.7.4-1.6-.1-1.6-.9z" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="7.4" y="6" width="3.3" height="12" rx="1.3" />
      <rect x="13.3" y="6" width="3.3" height="12" rx="1.3" />
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <path d="M7.6 7.6l8.8 8.8M16.4 7.6l-8.8 8.8" />
    </svg>
  );
}

/**
 * A voice note pill: play / stop, moving bars while it plays, its length, Save and remove.
 * It pops in (rise, unblur, fade) when it mounts; give it a new `key` to pop in again.
 */
export const VoiceNote = forwardRef<VoiceNoteHandle, VoiceNoteProps>(function VoiceNote(props, ref) {
  const {
    src, seconds, fileName = 'voice-note', onRemove, onPlayingChange, onBeforePlay,
    playable = true, label = 'Voice note', saveLabel = 'Save', className,
  } = props;

  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<CapturableAudio | null>(null);
  const captured = useRef<MediaStream | null>(null);
  const playingRef = useRef(false);
  const latest = useRef({ onPlayingChange, onBeforePlay, playable });
  latest.current = { onPlayingChange, onBeforePlay, playable };

  const release = useCallback(() => {
    captured.current?.getTracks().forEach((t) => t.stop());
    captured.current = null;
  }, []);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    const was = playingRef.current;
    playingRef.current = false;
    setPlaying(false);
    if (was) latest.current.onPlayingChange?.(false, null);
    release();
  }, [release]);

  const play = useCallback(() => {
    const audio = audioRef.current;
    const { playable: canPlay, onBeforePlay: before } = latest.current;
    if (!audio || !canPlay || playingRef.current) return;
    before?.();
    audio.currentTime = 0;
    audio.play().then(() => {
      if (audioRef.current !== audio || audio.paused) return;
      // let a glow listen to the note while it plays (Chrome, Edge, Firefox)
      const capture = audio.captureStream ?? audio.mozCaptureStream;
      let stream: MediaStream | null = null;
      try { stream = capture ? capture.call(audio) : null; } catch { stream = null; }
      release();
      captured.current = stream;
      playingRef.current = true;
      setPlaying(true);
      latest.current.onPlayingChange?.(true, stream);
    }).catch(() => { /* autoplay refused or the source failed */ });
  }, [release]);

  useEffect(() => {
    const audio = new Audio(src) as CapturableAudio;
    audio.preload = 'auto';
    audio.onended = () => { if (audioRef.current === audio) stop(); };
    audioRef.current = audio;
    return () => {
      audio.onended = null;
      audio.pause();
      if (audioRef.current === audio) audioRef.current = null;
      if (playingRef.current) {
        playingRef.current = false;
        setPlaying(false);
        latest.current.onPlayingChange?.(false, null);
      }
      release();
      audio.removeAttribute('src');
      audio.load();
    };
  }, [src, stop, release]);

  useImperativeHandle(ref, () => ({
    play,
    stop,
    get playing() { return playingRef.current; },
    get audio() { return audioRef.current; },
  }), [play, stop]);

  return (
    <div className={'ku-voice-note' + (playing ? ' is-playing' : '') + (className ? ' ' + className : '')}>
      <button
        type="button"
        className="ku-voice-note-play"
        aria-label={playing ? `Stop the ${label.toLowerCase()}` : `Play the ${label.toLowerCase()}`}
        onClick={() => (playingRef.current ? stop() : play())}
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
      <span className="ku-voice-note-bars" aria-hidden="true">
        {Array.from({ length: BARS }, (_, i) => <i key={i} />)}
      </span>
      <span className="ku-voice-note-label">{label}</span>
      <span className="ku-voice-note-time">{formatClock(seconds)}</span>
      <a className="ku-voice-note-save" href={src} download={fileName}>{saveLabel}</a>
      {onRemove && (
        <button type="button" className="ku-voice-note-remove" aria-label={`Remove the ${label.toLowerCase()}`} onClick={onRemove}>
          <CloseIcon />
        </button>
      )}
    </div>
  );
});
