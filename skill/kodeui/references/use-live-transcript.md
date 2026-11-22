# useLiveTranscript

A hook around the browser's speech recognition: words arrive while the user talks.

**Folder:** `use-live-transcript` · **Needs:** nothing · **Exports:** `useLiveTranscript`

`useLiveTranscript({ lang?, continuous = true, interim = true })` returns
`{ supported, listening, text, interim, error, start(), stop(), abort(), reset() }`.
`text` is every final word since the last `reset()`; `interim` is words still being worked out
(show them greyed after `text`). `supported` is false in Firefox and during server rendering.

```tsx
import { useLiveTranscript } from '@/components/kodeui/use-live-transcript';

function Dictation() {
  const { supported, listening, text, interim, error, start, stop } = useLiveTranscript({ lang: 'en-US' });
  if (!supported) return <p>This browser can't turn speech into text.</p>;
  return (
    <>
      <button onClick={listening ? stop : start}>{listening ? 'Stop' : 'Dictate'}</button>
      <p>{text} <span style={{ opacity: 0.5 }}>{interim}</span></p>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
```

Privacy: Chrome sends the audio to Google and Edge to Microsoft. Say so to the user.
