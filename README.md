# KodeUI

KodeUI is a free kit of 12 design components that Claude can install with the colours of a forest at night: a wall of
glowing nature tiles that grows out of a button, a ring that darkens the page, panels that turn to frosted glass,
a card with a light running round its border, a prompt box with a moving aurora, a theme switch whose moon turns into
a sun, an announcement chip, rolling and blur-in text, and a voice input that glows while you speak. Every component is one folder of plain TypeScript and
CSS that you copy into your own app. This repo is the showcase site: a sidebar lists the components on the left,
and the live demo of the chosen one runs on the right.

## Give Claude the components

```bash
npx kodeui@latest
```

That installs the KodeUI skill in `~/.claude/skills/kodeui`. Then ask Claude Code for what you want, e.g.
"Add the KodeUI glow card to my sidebar". `--project` installs it in this project only, `add <name>` copies a
component without Claude, and Claude.ai users upload `public/kodeui.skill` in Settings → Capabilities → Skills.
The command's package is in `cli/`; `npm run skill` rebuilds the skill, the package's copy and `public/kodeui.skill`.

## Run it

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:5180.

On every page, `R` replays the demo and `S` toggles slow motion (0.25×). On the Showcase page, hover the chip
above the title, and press `H` to keep the hover on.

Other scripts: `npm run typecheck` and `npm run build` (type check + production build into `dist/`).

## The blog

`kodeui.com/blog` is plain HTML, built by `scripts/build-blog.mjs` at the end of `npm run build` (`npm run blog` builds
only the blog, into an existing `dist/`). To add a post, make a folder `blog/posts/<slug>/` with:

- `index.md`: the text, with `title`, `description` and `date` at the top. Copy the one in `blog/posts/table-row-actions/`.
- `hero.jpg`: the card picture, 1200 x 630.
- the post's other pictures, as `.webp` or `.png`.

The blog page, the sitemap and the share card update themselves. A live demo is two files in `blog/demos/`
(`name.html` and `name.js`), placed in the text with `<!-- demo:name -->` ... `<!-- /demo -->`. See it with
`npm run build && npm run preview`.

## The 12 components

| Component | Folder | What it does |
|---|---|---|
| Bloom Wall | `bloom-wall/` | A canvas wall of glowing tiles, drawn with 16 nature icons, that grows out of a button on hover, breathes while you stay, and folds back in when you leave. |
| Ring Reveal | `ring-reveal/` | The wall's soft ring on its own: it grows out of any element, darkens the page behind it, and falls back in. |
| Glass Reveal | `glass-reveal/` | Turns the panels inside it to frosted glass one stagger step after another while something glows behind them. |
| Glow Card | `glow-card/` | A card with a slow light spinning round its 1 px border and a soft glow behind it; it spins faster on hover. |
| Aurora Input | `aurora-input/` | A prompt box whose aurora border light glides to a new spot every 3 seconds. |
| Theme Switch | `theme-switch/` | A light / dark switch you can click or drag: a pixel moon breaks apart and lands as a sun, a light runs round the knob, and the page's colours can follow it. |
| Launch Chip | `launch-chip/` | An announcement pill: a light wipes across it, tiny nature icons drift and fade, then it settles into a badge and rolls its label. |
| Rolling Text | `rolling-text/` | Text that rolls up to a second line and back while its pill grows or shrinks to fit. |
| Blur-in Text | `blur-in-text/` | Headline words that arrive one by one out of a blur. |
| Voice Input | `voice-input/` | The Aurora Input with a microphone: a glow rises with your voice, sweeps while it finishes, then leaves a voice note. |
| Voice Note | `voice-note/` | A playable voice-note pill with moving bars, its length, Save and remove. |
| useLiveTranscript | `use-live-transcript/` | A React hook that turns speech into text while you talk, using the browser's speech service. |

All of them live in `src/components/kodeui/`.

## Use one in your own app

1. Copy the component's folder from `src/components/kodeui/<folder>` into your project, for example
   `src/components/kodeui/glow-card`. Each folder imports its own CSS, so a bundler that handles CSS imports
   (Vite, Next.js, webpack) needs nothing else.
2. Import it from the folder's `index.ts`:

   ```tsx
   import { GlowCard, GlowCardTitle, GlowCardText } from './components/kodeui/glow-card';

   <GlowCard onClick={() => openReleaseNotes()}>
     <GlowCardTitle>KodeUI 1.0</GlowCardTitle>
     <GlowCardText>12 design components, free</GlowCardText>
   </GlowCard>
   ```

3. Voice Input needs one package: `npm install voice-glow`. It also uses three other folders, so copy
   `aurora-input/`, `voice-note/` and `use-live-transcript/` next to `voice-input/`.

The "Code" tab of each page in the showcase shows a usage example and the exact files to copy.

Notes:

- React 18 or 19. Components clean up their animation frames, timers, listeners and media when they unmount.
- Colours come from the CSS tokens in `src/brand/tokens.css`, always with a built-in fallback, so the components
  look right without them. Copy that file too if you want to change the palette in one place.
- Anything animated in JavaScript takes a `timeScale` prop (1 = real time). CSS motion respects
  `prefers-reduced-motion`.
- Privacy: the live words in Voice Input and `useLiveTranscript` come from the browser's speech service, which
  sends the audio to the browser maker's servers. Pass `transcribe={false}` to Voice Input to keep everything on
  the device. The recording itself never leaves the page.

## Credits

- [voice-glow](https://github.com/Jakubantalik/Libraries.dev) by Jakub Antalik (MIT): the sound-reactive glow
  inside Voice Input.
- Fonts: Inter and Fraunces, through Fontsource.

## Licence

MIT. See [LICENSE](LICENSE).
