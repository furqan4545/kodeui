# Launch Chip

An announcement pill. After `delay` it blurs in; with `intro="splash"` a gradient pill wipes in
across it with a word and 8 tiny glowing icons that drift and fade, then collapses into a 26 px
round badge; the label slides in, and if there is a `secondaryLabel` it rolls up to it and back
(the pill's width follows) in one 8 s cycle. It is a `<button>`.

**Folder:** `launch-chip` · **Needs:** nothing · **Exports:** `LaunchChip`

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | string | required | Main line, e.g. "v2 is here" |
| `secondaryLabel` | string | | The line it rolls to |
| `word` | string | | Big word in the splash, e.g. "Bloom" |
| `badge` | string | | 1-2 characters in the round badge, e.g. "2" |
| `intro` | `'splash' \| 'grid' \| 'none'` | `'splash'` | `grid` = the timing to use with a Bloom Wall |
| `delay` | seconds | 1.3 | Before it enters |
| `icons` | ReactNode[] (8) | night-garden set | Replace the tiny splash icons |
| button props, `ref` | | | `onClick`, `onMouseEnter`, `aria-*`… |

## Example

```tsx
import { LaunchChip } from '@/components/kodeui/launch-chip';

<LaunchChip label="Acme 2.0 is here" secondaryLabel="Now with team spaces" word="New" badge="2" delay={0.4}
  onClick={() => router.push('/changelog')} />
```

## Traps

- The intro plays once on mount; remount (change `key`) to replay it.
- To place it above a headline like the original, wrap the headline in `position: relative` and
  give the chip `position: absolute; bottom: calc(100% + 24px); left: 50%; transform: translateX(-50%)`.
- Its ref is the natural `origin` for a Bloom Wall.
