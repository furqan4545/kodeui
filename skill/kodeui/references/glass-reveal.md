# Glass Reveal

While `active`, every `Glass` surface inside turns to frosted glass, in 4 stagger steps (step 1
first: 0.40 s in, 1.1 s back; step 4 last: 0.56 s in, 2.5 s back), text changes ink and gains a
dark halo so it stays readable over a busy background. After `active` turns false the wrapper
stays in a "fading" state for 2.65 s while everything settles back.

**Folder:** `glass-reveal` · **Needs:** nothing · **Exports:** `GlassReveal`, `Glass`

## Props

`GlassReveal`: `active` (required), `as` (element, default `div`), `timeScale`, `onModeChange(mode)`
with mode `'active' | 'fading' | 'off'`, `className`, `style`, `children`.

`Glass`: `step` 1 to 4 (required), `kind` (`chip`, `button`, `pill`, `panel`, `link` are frosted;
`tile` only tints; `text`, `heading` change ink), `as` (element or a component, e.g. `LaunchChip`),
plus any prop or ref for that element.

## Example

```tsx
import { GlassReveal, Glass } from '@/components/kodeui/glass-reveal';

<GlassReveal active={hovering} style={{ position: 'relative', zIndex: 1 }}>
  <Glass step={1} kind="chip" as="button" onMouseEnter={on} onMouseLeave={off}>New</Glass>
  <Glass step={2} kind="pill" as="span">Plan a trip</Glass>
  <Glass step={4} kind="panel" as="section">…</Glass>
</GlassReveal>
```

## Traps

- It only looks like glass when something bright moves behind it: pair it with Bloom Wall or Ring
  Reveal (share one `active` state) or any glowing background.
- The element's own `background-color`, `border` and `color` are the look it starts and ends
  with, so keep the surfaces' normal styles; Glass adds the frosted state on top.
- An Aurora Input inside a GlassReveal turns to glass on step 3 by itself.
- A frosted kind (`button`, `pill`…) replaces the element's own fill while active, so a
  brand-coloured call-to-action turns to dark glass for a moment. If it must keep its colour,
  leave it unwrapped or use `kind="tile"` (tint only), and tell the user which you chose.
