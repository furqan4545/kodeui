# Bloom Wall

A canvas wall of glowing nature tiles (16 drawn icons, 6 palettes) that grows out of a trigger on
hover: a soft ring opens from the trigger (0.85 s), tiles pop in by distance, they breathe and
some swell while the pointer stays, and on leave the ring folds back in over 2.45 s while a few
tiles linger and sparkle out. It adjusts its own quality on slow devices, pauses in hidden tabs
and follows reduced motion.

**Folder:** `bloom-wall` · **Needs:** nothing · **Exports:** `BloomWall`, `NATURE_PALETTES`, `Palette` (type)

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `active` | boolean | required | `true` grows the wall, `false` folds it back |
| `origin` | `RefObject<HTMLElement>` or `() => ({x, y})` | wall centre | Where the ring starts: an element's centre, or a point in the wall's own px |
| `fastFade` | boolean | `false` | The quicker fold, for when a click opens something else |
| `palettes` | `Palette[]` | `NATURE_PALETTES` | Tile colours: `{ id, name, primary, secondary, accent, glow }` (hex) |
| `timeScale` | number | 1 | 0.25 = slow motion |
| `onIdle` | () => void | | Fold finished, canvas clear |
| `className`, `style` | | | On the canvas |

## Example

```tsx
import { useRef, useState } from 'react';
import { BloomWall } from '@/components/kodeui/bloom-wall';

export function Hero() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <section style={{ position: 'relative', overflow: 'hidden', minHeight: 640, background: '#0e1712' }}>
      <BloomWall active={open} origin={trigger} />
      <div style={{ position: 'relative', zIndex: 1, display: 'grid', placeItems: 'center', gap: 24, paddingTop: 160 }}>
        <button ref={trigger} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
          See what's new
        </button>
        <h1>Build your ideas faster</h1>
      </div>
    </section>
  );
}
```

## Traps

- The canvas fills its **nearest positioned parent** and sits under the content: give the parent
  `position: relative` and `overflow: hidden`, put `<BloomWall>` first, and lift the content with
  `position: relative; z-index: 1`. Without a positioned parent it covers the whole page.
- `origin` must point at the element the pointer enters (a ref on that element). It is a hover
  effect: on a touch screen a tap fires `mouseenter` (the wall opens) and tapping elsewhere fires
  `mouseleave` (it folds). Don't also fold it in `onClick`: a tap fires enter and click together,
  so the wall would open and fold at once. If a click opens something else (a dialog, a page),
  fold it with `fastFade` in that click handler only for mouse clicks, e.g.
  `onPointerUp={(e) => { if (e.pointerType === 'mouse') { setFast(true); setOpen(false); } }}`.
- Pair it with Glass Reveal (same `active` state) so the content turns to glass over the wall,
  and with Launch Chip as the trigger (`intro="grid"`): see `recipes.md`.
- Keep the tiles readable behind text: the wall stays dim in the middle on purpose.
