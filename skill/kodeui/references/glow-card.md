# Glow Card

A card framed by a 1 px border of four colours that slowly spins (one turn in 40 s, 8 s on hover)
with a blurred copy of that border behind it as a glow; on hover the colours brighten over 0.6 s.
Keyboard focus lights it like hover. Ideal for an upgrade / pro card in a sidebar, a featured
pricing plan or a "what's new" card.

**Folder:** `glow-card` · **Needs:** nothing · **Exports:** `GlowCard`, `GlowCardTitle`, `GlowCardText`

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `as` | `'button' \| 'a' \| 'div'` | `'button'` | The element inside the frame |
| `colors` | `[c1, c2, c3, c4]` | lagoon, fern, amber, coral | The four lights, in the order they run round |
| `spin` | seconds | 40 | One turn at rest |
| `hoverSpin` | seconds | 8 | One turn while hovered |
| `radius` | px | 16 | Outer corner radius |
| `hovered` | boolean | | Force the hover look |
| `className`, `style` | | | On the outer frame |
| anything else | | | `onClick`, `href`, `aria-*`… go on the inner element |

## Example

```tsx
import { GlowCard, GlowCardTitle, GlowCardText } from '@/components/kodeui/glow-card';

<GlowCard as="a" href="/pricing" colors={['#7c3aed', '#ec4899', '#f59e0b', '#06b6d4']}>
  <GlowCardTitle>Go Pro</GlowCardTitle>
  <GlowCardText>Unlimited projects and priority support.</GlowCardText>
</GlowCard>
```

## Traps

- The glow spreads a little outside the card: leave some room, and don't clip it with a parent's
  `overflow: hidden` right at the card's edge.
- **Brand colours:** pass all four `colors`. With a two-colour brand use `[a, b, a, b]` (exact
  brand colours) or `[a, lighter a, b, lighter b]` for more movement. Very dark brand colours (a
  deep violet like `#7C3AED`) read dim on a dark card: mention it, and offer a lighter tint.
- **The rest of the card is still KodeUI green-grey.** `colors` only sets the border lights. To
  match a brand fully, set these on the card's `className` (or a parent):
  `--ku-glow-card-bg` (the card surface), `--ku-glow-card-bg-hover`, `--ku-glow-card-neutral` (the
  dim part of the border), `--ku-text` / `--ku-text-2` (title and text) and `--ku-fern` (the
  keyboard focus ring).
- **Host link and button styles leak in.** The inner element is an `<a>` or `<button>`, so a host
  rule like `.sidebar a { padding: 8px; border-radius: 8px }` overrides the card's own padding
  and corners. Scope that rule (`.sidebar > a`) or exclude `[class*="ku-"]`.
