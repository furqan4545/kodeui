# Voice Input

The Aurora Input with a microphone. Click the mic: a colourful glow (the `voice-glow` library)
rises from the bottom of the box and moves with the voice, the mic becomes a stop button and an ✕
appears. Click stop: the glow gathers into one beam and sweeps side to side ("Thinking…", at least
1.6 s), then a voice note appears in the box with play, length, Save and remove. Playing the note
makes the glow react to it. ✕ or Escape cancels. With `transcribe` on, the words appear in the
box while you speak.

**Folder:** `voice-input` · **Needs:** `aurora-input`, `voice-note`, `use-live-transcript`, npm `voice-glow` ·
**Exports:** `VoiceInput`, `useVoiceRecorder`

## Props

Everything Aurora Input takes (except `overlay` and `top`), plus:

| Prop | Type | Default | What it does |
|---|---|---|---|
| `onVoiceNote(note)` | | | A recording is ready: `{ blob, url, seconds, mimeType, fileName }` |
| `transcribe` | boolean | `true` | Live words while speaking (browser speech service) |
| `lang` | string | browser | e.g. `'en-GB'` for the transcript |
| `glowColors` | string[] | nature lights | Glow lobe colours, centre first |
| `trailingActions` | ReactNode | | Buttons after the mic and ✕ |
| `timeScale` | number | 1 | Slow motion |

A ref gives `{ start(), finish(), cancel(), removeNote(), state }`. `removeNote()` clears the
note from the box (and revokes its `url`, so upload the `blob`, not the url).

## Example

```tsx
import { VoiceInput } from '@/components/kodeui/voice-input';

const [text, setText] = useState('');
<VoiceInput
  value={text}
  onChange={setText}
  onSubmit={(t) => send(t)}
  onVoiceNote={({ blob, fileName, seconds }) => upload(blob, fileName, seconds)}
  placeholder="Ask anything, or click the mic"
/>
```

## Traps

- Install `voice-glow` (the add script prints the command).
- The mic works only on https or localhost, and only after a click. A blocked or missing mic
  shows a short message in the box.
- Privacy: the live transcript sends audio to the browser's speech service (Chrome: Google,
  Edge: Microsoft). Use `transcribe={false}` when the audio must stay on the device, and tell the
  user either way. The recording itself never leaves the page unless their `onVoiceNote` uploads it.
- Firefox has no speech recognition: recording works, live words don't.
- **Send-as-soon-as-ready chats:** the note stays in the box after `onVoiceNote` until it is
  removed, so call `ref.current?.removeNote()` after sending. And `transcribe` types the spoken
  words into the box as a draft, which would duplicate the voice note as text: use
  `transcribe={false}` there, or clear the draft when the note is sent.
- **Recording format** depends on the browser: WebM/Opus in Chrome, Edge and Firefox, MP4/AAC in
  Safari. `note.mimeType` and `note.fileName` (with the right extension) say which; servers should
  accept both.
- `useVoiceRecorder` is the state machine on its own, for building a different voice UI.
