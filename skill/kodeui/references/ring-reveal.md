# Ring Reveal

The Bloom Wall's reveal on its own: a soft-edged ring grows out of an element (0.85 s, a faster
0.588 s when re-entered mid-fold) and fills its parent with a dark colour, then folds back toward
the element when it ends. Good for a spotlight / focus mode behind a hovered button or card.

**Folder:** `ring-reveal` · **Needs:** nothing · **Exports:** `RingReveal`

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `active` | boolean | required | Open or fold |
| `origin` | ref or `() => ({x, y})` | centre | Where the ring starts |
| `color` | CSS colour | `#060c09` | The backdrop colour |
| `fastFade` | boolean | `false` | Quicker fold |
| `timeScale` | number | 1 | Slow motion |
| `onIdle` | () => void | | Fold finished |
| `className`, `style` | | | On the canvas |

## Example

```tsx
const pill = useRef<HTMLButtonElement>(null);
const [open, setOpen] = useState(false);

<section style={{ position: 'relative', overflow: 'hidden' }}>
  <RingReveal active={open} origin={pill} color="#060c09" />
  <div style={{ position: 'relative', zIndex: 1 }}>
    <button ref={pill} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>Focus</button>
  </div>
</section>
```

Same positioning rule as Bloom Wall: it fills the nearest positioned parent, under the content.
