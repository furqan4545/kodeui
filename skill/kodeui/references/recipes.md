# Recipes

## AI product hero (the full KodeUI look)
Launch Chip as the trigger, Blur-in headline, Voice Input, Glass Reveal over a Bloom Wall.
Add with: `node add.mjs bloom-wall glass-reveal launch-chip blur-in-text voice-input`.

```tsx
'use client';
import { useRef, useState } from 'react';
import { BloomWall } from '@/components/kodeui/bloom-wall';
import { GlassReveal, Glass } from '@/components/kodeui/glass-reveal';
import { LaunchChip } from '@/components/kodeui/launch-chip';
import { BlurInText } from '@/components/kodeui/blur-in-text';
import { VoiceInput } from '@/components/kodeui/voice-input';

export function Hero() {
  const chip = useRef<HTMLElement>(null);
  const [on, setOn] = useState(false);
  return (
    <section style={{ position: 'relative', overflow: 'hidden', isolation: 'isolate', minHeight: 720, background: '#0e1712' }}>
      <BloomWall active={on} origin={chip} />
      <GlassReveal active={on} style={{ position: 'relative', zIndex: 1, display: 'grid', justifyItems: 'center', gap: 24, padding: '200px 24px 64px' }}>
        <div style={{ position: 'relative' }}>
          <Glass step={1} kind="chip" as={LaunchChip} ref={chip}
            label="Acme 2.0 is here" secondaryLabel="Now with voice" word="New" badge="2" intro="grid" delay={0.4}
            style={{ position: 'absolute', bottom: 'calc(100% + 24px)', left: '50%', transform: 'translateX(-50%)' }}
            onMouseEnter={() => setOn(true)} onMouseLeave={() => setOn(false)} onClick={() => setOn(false)} />
          <Glass step={4} kind="text" as="h1"><BlurInText text="Build your ideas with Acme" /></Glass>
        </div>
        <div style={{ width: '100%', maxWidth: 874 }}>
          <VoiceInput placeholder="Describe an idea, or click the mic and say it" />
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Glass step={2} kind="pill" as="button">Plan a trip</Glass>
          <Glass step={2} kind="pill" as="button">Write a story</Glass>
        </div>
      </GlassReveal>
    </section>
  );
}
```

## Chat composer with voice
`node add.mjs voice-input`, then at the bottom of the chat (full width, up to about 874 px):

```tsx
const voice = useRef<VoiceInputHandle>(null);
<VoiceInput
  ref={voice}
  value={draft}
  onChange={setDraft}
  onSubmit={sendText}
  transcribe={false}                         // the note itself is the message
  onVoiceNote={async (note) => {
    addMessage(`🎤 voice note (${formatClock(note.seconds)})`);
    voice.current?.removeNote();             // clear the box for the next one
    const body = new FormData();
    body.append('audio', note.blob, note.fileName);
    await fetch('/api/voice', { method: 'POST', body });
  }}
/>
```

`VoiceInputHandle` comes from the voice-input folder and `formatClock` from voice-note.

## Sidebar upgrade card
`node add.mjs glow-card`, then at the bottom of the sidebar:
`<GlowCard as="a" href="/upgrade"><GlowCardTitle>Go Pro</GlowCardTitle><GlowCardText>…</GlowCardText></GlowCard>`.
It is designed for a narrow (about 200 px) dark sidebar.

## "What's new" banner
`node add.mjs launch-chip` and place the chip above the page title; or `rolling-text` alone inside
an existing pill when the splash is too much.

## Focus mode behind a card
`node add.mjs ring-reveal glass-reveal`: hovering a card opens a dark ring from it, and the rest
of the page goes to glass.

## Dark mode switch in the header
`node add.mjs theme-switch`, then in the header, at the height of the buttons next to it:

```tsx
<ThemeSwitch theme={theme} onThemeChange={setTheme} follow="page" size={32} />
```

`follow="page"` puts `--ku-daylight` (0 = night, 1 = day) on `<html>` while the knob moves. Mix the page's
background and text with it and they change under the finger. `references/theme-switch.md` has the CSS, with
the two lines that stop a dark flash on load, and shows how to connect the theme the app already has (a `dark`
class, next-themes).
