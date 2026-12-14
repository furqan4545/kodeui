# Theme Switch

A switch between dark and light mode. A pixel moon breaks into a cloud and lands as a sun while the
knob slides over, and a light runs round the knob: moonlight blue at night, amber by day. Click it,
press Space or Enter, or drag the knob. While it is dragged the colours follow it all the way, and it
can be let go, thrown or turned back at any point. It has its own night look and day look, so it
suits light pages as well as dark ones.

**Folder:** `theme-switch` · **Needs:** nothing · **Exports:** `ThemeSwitch`, type `Theme` (`'dark' | 'light'`)

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `theme` | `'dark' \| 'light'` | | The theme on show, when the app keeps it |
| `defaultTheme` | `'dark' \| 'light'` | `'dark'` | The first theme, when the switch keeps its own |
| `onThemeChange` | `(theme) => void` | | Someone picked a theme, by click, key or drag |
| `follow` | `'page'` or a ref | | What gets `--ku-daylight` while the knob moves: `<html>`, or one element |
| `size` | px | 72 | Height. The width is 1.925 times that. 28 to 40 suits a header |
| `moonlight` | colour | `#8093fb` | The light at night |
| `sunlight` | colour | `#ffb13d` | The light by day |
| `timeScale` | number | 1 | 0.25 = slow motion |
| `className`, `style`, `disabled`, `ref`, `aria-*`… | | | On the `<button>` |

## Example

The smallest version, for a page that starts light. It keeps its own theme and tells the app:

```tsx
import { ThemeSwitch } from '@/components/kodeui/theme-switch';

<ThemeSwitch
  size={32}
  defaultTheme="light"
  onThemeChange={(theme) => document.documentElement.classList.toggle('dark', theme === 'dark')}
/>
```

- `defaultTheme` must match the page. If `<html>` already has the `dark` class when the page loads, use
  `defaultTheme="dark"`. When they don't match, the first click changes the switch but not the page.
- In Next.js, put this in a file that starts with `'use client'`, because it passes a function.

## Let the page follow the knob

This is the part people remember, so add it when the page's colours are easy to reach. `follow="page"`
sets `--ku-daylight` on `<html>`: 0 at night, 1 by day, and every step in between while the knob moves.

```css
/* in the app's global CSS */
:root { --ku-daylight: 1; }
:root.dark, :root[data-theme='dark'] { --ku-daylight: 0; }

body {
  background: color-mix(in srgb, #f4f5f2 calc(var(--ku-daylight) * 100%), #0e1712);
  color: color-mix(in srgb, #1b2620 calc(var(--ku-daylight) * 100%), #e8f1eb);
}
```

- **Don't leave out the first two lines.** They give the colour before the switch has loaded, and on pages
  without a switch. Without them, people on the light theme see a dark page for a moment on every load.
  Match the second line to how the app marks dark mode. The switch's own value wins once it is there.
- In `color-mix`, put the app's own light colour first and its dark colour second.
- Two or three big surfaces are enough. The rest can change with the theme class when `onThemeChange` fires.
- With a ref (`follow={ref}`), put it on an element that stays on the page. One that is replaced while the
  switch isn't rendering gets its colour back at the next change.

## Connect the theme the app already has

- **A `dark` class or a `data-theme` attribute:** keep the theme in state, pass it as `theme`, and
  change the class in `onThemeChange`.
- **next-themes:** the theme is only known in the browser, so render the switch after mounting.

  ```tsx
  'use client';
  import { useSyncExternalStore } from 'react';
  import { useTheme } from 'next-themes';
  import { ThemeSwitch } from '@/components/kodeui/theme-switch';

  const never = () => () => {};

  export function HeaderThemeSwitch() {
    const { resolvedTheme, setTheme } = useTheme();
    // false on the server and for the first render, then true
    const ready = useSyncExternalStore(never, () => true, () => false);
    if (!ready) return <span style={{ display: 'inline-block', width: 62, height: 32, verticalAlign: 'middle' }} />;
    return <ThemeSwitch size={32} theme={resolvedTheme === 'light' ? 'light' : 'dark'} onThemeChange={setTheme} follow="page" />;
  }
  ```

- **Remembering the choice** (localStorage, a cookie) and starting from the system setting are the
  app's job: the switch only shows a theme and reports a new one.

## Traps

- **The glow spreads outside the button,** about half its height. Leave some room and don't put it
  straight inside a parent with `overflow: hidden`.
- **The label.** Screen readers hear "Dark mode, on / off". For another language pass your own
  `aria-label`, and keep it about dark mode: "on" means dark.
- **A host rule that transitions everything** (`* { transition: background-color .3s }`) makes the
  page drag behind the knob. Leave it out for the colours mixed with `--ku-daylight`.
- With "reduce motion" on, the knob jumps and the colours fade in 0.22 s. Dragging still works.
