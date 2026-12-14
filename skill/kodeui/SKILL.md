---
name: kodeui
description: Install KodeUI (kodeui.com) design components into a React or Next.js app. 12 motion components with a dark "forest at night" look - Bloom Wall (glowing tiles that grow out of a button on hover), Ring Reveal, Glass Reveal (UI turns to frosted glass), Glow Card (spinning glowing border), Aurora Input (prompt box with a moving border light), Theme Switch (moon turns into a sun), Launch Chip (animated "new feature" pill), Rolling Text, Blur-in Text, Voice Input (mic with a voice-reactive glow), Voice Note and useLiveTranscript. Use this skill whenever the user mentions KodeUI or kodeui.com, or asks for a glowing or animated input / prompt box / chat composer, a card with a glowing or rotating gradient border, a dark mode toggle or theme switch, a voice or mic input that glows while you speak, an announcement or "what's new" pill, a blur-in hero headline, a frosted glass hover effect, an animated hover background, or wants their app to look like a premium AI product - even if they never say "KodeUI".
---

# KodeUI

KodeUI is a free kit of 12 React design components. They are not an npm package: the source is
copied into the user's project (like shadcn/ui), so they own it and can change it. Every
component is one self-contained folder with its own CSS, works in React 18 and 19, is safe for
server rendering, follows `prefers-reduced-motion`, and needs no CSS framework.

The motion in these components is tuned to the millisecond (durations, easings, staggers, the
canvas maths). That tuning is the product, so copy the folders as they are and configure them
through props and CSS variables. Rewriting their internals almost always makes them feel worse.

## The components

| Folder | Component | Use it for | Reference |
|---|---|---|---|
| `bloom-wall` | `BloomWall` | A hover effect behind a hero: glowing nature tiles grow out of a button, breathe, fold back | `references/bloom-wall.md` |
| `ring-reveal` | `RingReveal` | A dark backdrop that opens out of an element on hover (the wall without tiles) | `references/ring-reveal.md` |
| `glass-reveal` | `GlassReveal`, `Glass` | Buttons, pills and panels turn to frosted glass in 4 staggered steps | `references/glass-reveal.md` |
| `glow-card` | `GlowCard` | A card (upgrade, promo, pricing, feature) with a slow spinning four-colour border glow | `references/glow-card.md` |
| `aurora-input` | `AuroraInput` | A chat / prompt / search box whose border light moves every 3 s | `references/aurora-input.md` |
| `theme-switch` | `ThemeSwitch` | A light / dark mode switch to click or drag; the page's colours can follow the knob | `references/theme-switch.md` |
| `launch-chip` | `LaunchChip` | A "new feature" pill with a splash intro and a label that rolls to a second line | `references/launch-chip.md` |
| `rolling-text` | `RollingText` | Text that rolls up to the next line and back, width following | `references/rolling-text.md` |
| `blur-in-text` | `BlurInText` | A headline whose words arrive one by one out of a blur | `references/blur-in-text.md` |
| `voice-input` | `VoiceInput` | The Aurora Input with a mic: glow while recording, sweep while finishing, then a voice note | `references/voice-input.md` |
| `voice-note` | `VoiceNote` | A playable voice note pill (play, bars, length, Save, remove) | `references/voice-note.md` |
| `use-live-transcript` | `useLiveTranscript` | A hook: speech to text while the user talks | `references/use-live-transcript.md` |

`voice-input` needs `aurora-input`, `voice-note` and `use-live-transcript`, plus the npm package
`voice-glow`. Every other folder stands alone. Ready-made combinations (an AI hero, a chat
composer, a sidebar promo) are in `references/recipes.md`.

## How to add components

1. **Look at the project first.** Read `package.json` and the folder layout: the framework
   (Next.js app or pages router, Vite, Remix / React Router, Astro, CRA), TypeScript or not, where
   components live, the package manager (lockfile), and where the component will be used. KodeUI
   needs React 18 or newer.

2. **Pick the components.** Map the request to the table. When the user describes an effect
   rather than a name ("a glowing chat box", "a pill that says what's new"), pick the closest
   component and say which one you chose. If nothing fits, say so instead of stretching one.

3. **Copy them with the script**, run from the project folder:

   ```bash
   node <this skill's folder>/scripts/add.mjs <names...>
   ```

   Names can be folders (`glow-card`), exports (`GlowCard`) or plain words (`card`, `voice`);
   `node add.mjs list` prints them all. The script copies each folder and the folders it needs into
   `src/components/kodeui/` (or `components/kodeui/` when there is no `src`; change it with
   `--dir`), never overwrites an existing file unless you pass `--force`, adds `'use client'` to
   the files that use hooks when the project is Next.js, and prints the npm packages to install,
   the import lines and any framework notes. `--tokens` also copies the colour tokens file,
   `--dry-run` shows what would happen. It also prints the exact import lines, through the
   project's `paths` alias when `tsconfig.json` / `jsconfig.json` has one. Use the script rather
   than copying by hand: it gets the dependency folders and the Next.js marks right every time.

4. **Install what it printed** (for voice: `voice-glow`) with the project's own package manager.

5. **Wire the component in.** Read the component's reference file before writing the code: it
   has the props, a working example and the traps (for example, Bloom Wall needs a positioned
   parent and a ref to its trigger). Match the project's conventions: its import alias (`@/`),
   file naming, how it writes components. For framework specifics (Next.js server components,
   pages-router CSS, JavaScript-only projects, Remix, Astro, Tailwind) read
   `references/frameworks.md`.

6. **Make it theirs.** Change words, sizes and colours through props and CSS variables, not by
   editing the motion. Colour props exist on the card, the input, the theme switch, the voice glow and the wall;
   the `--ku-*` variables tune the rest. `references/theming.md` shows both, including how to
   match the user's brand colours.

7. **Check it works.** Run the project's typecheck and build (or at least the typecheck), and fix
   anything you introduced. If you can open the page, look at the effect; otherwise tell the user
   exactly where to look and what to hover or click.

8. **Tell the user what changed:** the folders added, the packages installed, the file where you
   used each component, how to trigger the effect, and the one or two props they are most likely
   to want to change.

## Things that matter

- **Client components.** Every component with motion or state runs in the browser. In Next.js the
  script marks those files with `'use client'`; a server component can still render them.
- **Positioned parents.** Bloom Wall and Ring Reveal draw a canvas that fills their nearest
  positioned parent (`position: relative`), behind the content. Put them first inside that parent
  and lift the content above with `position: relative; z-index: 1`.
- **Microphone and privacy.** Voice recording needs https or localhost and a click to start. The
  live transcript uses the browser's speech service, which sends the audio away (Chrome to Google,
  Edge to Microsoft); `transcribe={false}` keeps everything on the device. Mention this when you
  add voice.
- **The host's CSS can reach inside.** A host rule made of a class plus an element, like
  `.sidebar a` or `nav button`, outranks the components' one-class rules and restyles their inner
  link or button (padding, radius, colour). When a component sits inside such a container, scope
  the host rule (`.sidebar > a`, or `.sidebar a:not([class*="ku-"])`) and check the result.
- **No extra styling system.** Components ship plain CSS with `ku-` class names, so they sit
  next to Tailwind, CSS modules or styled-components without clashes. Don't convert them to
  Tailwind.
- **Dark surfaces.** The look is designed for dark backgrounds (`--ku-panel #0e1712`). On a light
  page, put the component on a dark section or card, or tell the user it was made for dark UI.
  Theme Switch is the exception: it has a night look and a day look, and is made for both.
