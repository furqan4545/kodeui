# Blur-in Text

Words fade in one by one from a 10 px blur (0.5 s each, 0.08 s apart). Made for hero headlines.

**Folder:** `blur-in-text` · **Needs:** nothing · **Exports:** `BlurInText`

Props: `text` (required), `as` (element, default `span`; use `h1`/`h2`), `stagger` (0.08),
`duration` (0.5), `blur` (px, 10), `delay` (s, 0), plus any HTML attribute.

```tsx
import { BlurInText } from '@/components/kodeui/blur-in-text';

<BlurInText as="h1" text="Build your ideas faster" />
<BlurInText as="p" text="Free while in beta." stagger={0.12} duration={0.8} blur={6} delay={0.4} />
```

Pure CSS, so it is fine in server components. It plays on mount; change `key` to replay.
