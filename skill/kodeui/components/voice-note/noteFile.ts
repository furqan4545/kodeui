/** File helpers for voice notes: the extension for a recording's type, a dated file name, and the m:ss clock. */

/** The file extension for an audio type: MediaRecorder gives audio/webm (Chrome, Edge, Firefox), audio/mp4 (Safari) or audio/ogg. */
export function audioExtension(mimeType: string): string {
  if (/mp4/.test(mimeType)) return 'm4a';
  if (/ogg/.test(mimeType)) return 'ogg';
  if (/wav/.test(mimeType)) return 'wav';
  if (/mpeg/.test(mimeType)) return 'mp3';
  return 'webm';
}

const two = (n: number) => String(n).padStart(2, '0');

/** voice-note-YYYYMMDD-HHMMSS.<ext>, in local time. */
export function voiceNoteFileName(mimeType: string, at: Date = new Date()): string {
  const day = `${at.getFullYear()}${two(at.getMonth() + 1)}${two(at.getDate())}`;
  const time = `${two(at.getHours())}${two(at.getMinutes())}${two(at.getSeconds())}`;
  return `voice-note-${day}-${time}.${audioExtension(mimeType)}`;
}

/** 0:07, 1:32. */
export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${two(whole % 60)}`;
}
