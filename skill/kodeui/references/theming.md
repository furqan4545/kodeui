# Theming

The components read CSS variables with built-in fallbacks, so they look right with nothing set.
Change the look in two ways.

## 1. Props (per instance)

| Component | Prop | Example |
|---|---|---|
| Glow Card | `colors` (4) | `colors={['#7c3aed', '#ec4899', '#f59e0b', '#06b6d4']}` |
| Aurora Input / Voice Input | `colors` | `colors={['#22d3ee', '#a78bfa', '#f472b6', '#34d399']}` |
| Voice Input | `glowColors` | centre first, then pairs outward (up to 7) |
| Theme Switch | `moonlight`, `sunlight` | `moonlight="#a78bfa" sunlight="#fb923c"` |
| Bloom Wall | `palettes` | `[{ id: 'violet', name: 'Violet', primary: '#a78bfa', secondary: '#f472b6', accent: '#22d3ee', glow: '#a78bfa' }, …]` |
| Ring Reveal | `color` | the backdrop colour |

To match a brand, use the brand's own colours. The lights are drawn on dark surfaces at part
strength, so very dark colours look dim: say so, and offer lighter tints. Lists of four with
only two brand colours can repeat them (`[a, b, a, b]`) or alternate each with a lighter tint.
The border lights move best with at least two clearly different hues.

## 2. CSS variables (for the whole app)

`node add.mjs … --tokens` copies `tokens.css` next to the components. Import it once (root layout
or main entry) and edit the values, or set the same variables in the user's own CSS:

| Variable | Default | Used for |
|---|---|---|
| `--ku-night`, `--ku-bg`, `--ku-panel` | `#060c09`, `#0a120e`, `#0e1712` | Backdrops |
| `--ku-surface`, `--ku-surface-high`, `--ku-surface-highest` | `#131e18`, `#192620`, `#213029` | Inputs, pills, buttons |
| `--ku-outline`, `--ku-outline-strong` | `#24342c`, `#33463c` | Borders |
| `--ku-text`, `--ku-text-2`, `--ku-text-3`, `--ku-link` | `#e8f1eb`, `#a2b6aa`, `#6e8579`, `#7fe3b0` | Text |
| `--ku-fern`, `--ku-firefly`, `--ku-amber`, `--ku-seaglass` | `#5ee08a`, `#e6f36a`, `#ffc14d`, `#3cd6c4` | Lights |
| `--ku-lagoon`, `--ku-coral`, `--ku-bloom`, `--ku-aurora` | `#4da8ff`, `#ff6b6b`, `#ff8fc8`, `#9d8bf7` | Lights |

Component surfaces have their own variables too (set them on the component's `className` or a
parent): Glow Card `--ku-glow-card-bg`, `--ku-glow-card-bg-hover`, `--ku-glow-card-neutral`;
Aurora Input and Voice Input `--ku-aurora-input-bg`, `--ku-aurora-input-neutral`; Theme Switch
`--ku-theme-switch-moonlight`, `--ku-theme-switch-sunlight` and, when the `size` prop is left out,
`--ku-theme-switch-size` (handy for a smaller switch on phones). Text uses
`--ku-text*` and focus rings use `--ku-fern`.

Scope them to a section (`.my-hero { --ku-panel: #0b0b14; }`) to theme one area only.

## Fonts

Components inherit the page font. The KodeUI site uses Inter for text and Fraunces for
headlines; nothing requires them.
