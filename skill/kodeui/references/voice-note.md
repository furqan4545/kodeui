# Voice Note

A pill for a recording: a round play / pause button, bars that move while it plays, the length as
m:ss, a Save link (downloads the file) and an optional ✕. Pops in with a short blur.

**Folder:** `voice-note` · **Needs:** nothing · **Exports:** `VoiceNote`

Props: `src` (audio URL, required), `seconds` (required), `fileName` (Save's file name, default
"voice-note"), `onRemove` (shows the ✕), `onPlayingChange(playing, stream)` (stream = the audio as
a MediaStream for a glow), `onBeforePlay`, `playable` (default true), `label` ("Voice note"),
`saveLabel` ("Save"), `className`. A ref gives `{ play(), stop(), playing, audio }`.

```tsx
import { VoiceNote } from '@/components/kodeui/voice-note';

<VoiceNote src={note.url} seconds={note.seconds} fileName="memo.webm" onRemove={() => setNote(null)} />
```

The folder also exports `formatClock(seconds)` (`72` → `"1:12"`), handy for chat messages like
"🎤 voice note (1:12)".

`src` can be any audio URL, including `URL.createObjectURL(blob)`; revoke object URLs you make.
