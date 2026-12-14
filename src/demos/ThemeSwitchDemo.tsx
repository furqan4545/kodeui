/*
 * Theme Switch demo: the stage is the page. It is a forest at night, and it turns to day with the knob.
 *
 * Params:
 *   ?theme=light   start by day
 *   ?size=<px>     the switch's height (default 168, or 120 on a phone)
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ThemeSwitch, type Theme } from '../components/kodeui/theme-switch';
import { Annotation } from '../showcase/Annotation';
import { useDemoParams, useSpeed } from '../showcase/speed';

const CSS = `
.ku-demo-ts {
  --day: calc(var(--ku-daylight, 0) * 100%);
  position: absolute; inset: 0; display: grid; place-items: center; overflow: hidden;
  background: color-mix(in srgb, #dfe2dd var(--day), var(--ku-panel, #0e1712));
}
.ku-demo-ts .sc-annot { position: absolute; top: calc(100% + 92px); left: 50%; width: max-content; max-width: none; color: color-mix(in srgb, #3f4d45 var(--day), var(--ku-text-2)); }
.ku-demo-ts .sc-annot-word.is-accent { color: color-mix(in srgb, #1c6b40 var(--day), var(--ku-fern)); }
.ku-demo-ts .sc-annot-svg { color: color-mix(in srgb, #5d6b62 var(--day), rgba(162, 182, 170, .78)); }
.ku-demo-ts-place { position: relative; }
@media (max-width: 760px) {
  /* on a phone the stage starts half way down the screen: keep the switch and its note in sight */
  .ku-demo-ts { align-items: start; padding-top: 88px; }
  .ku-demo-ts .sc-annot { left: auto; right: 0; }
}
`;

export default function ThemeSwitchDemo() {
  const params = useDemoParams();
  const start: Theme = params.get('theme') === 'light' ? 'light' : 'dark';
  const speed = useSpeed();
  const page = useRef<HTMLDivElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<Theme>(start);
  const [found, setFound] = useState(false);
  useEffect(() => setTheme(start), [start]);

  // a phone's stage is narrower than the full-size switch and its glow
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const el = page.current;
    if (!el) return;
    const measure = () => setNarrow(el.clientWidth < 480);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const size = Number(params.get('size')) || (narrow ? 120 : 168);

  return (
    <div className="ku-demo-ts" ref={page}>
      <style>{CSS}</style>
      <div className="ku-demo-ts-place" ref={place}>
        <ThemeSwitch
          theme={theme}
          onThemeChange={(t) => { setTheme(t); setFound(true); }}
          follow={page}
          size={size}
          timeScale={speed}
        />
        <Annotation root={page} target={place} text="Click it, or drag the knob" accent="drag the knob"
          from="top" fromAt={0.5} to={{ x: 0.3, y: 1 }} gap={18} bend={26} delay={0.5} done={found} />
      </div>
    </div>
  );
}

export const usage = `
import { useState } from 'react';
import { ThemeSwitch, type Theme } from './components/kodeui/theme-switch';

export function HeaderThemeSwitch() {
  const [theme, setTheme] = useState<Theme>('dark');
  return <ThemeSwitch theme={theme} onThemeChange={setTheme} follow="page" size={36} />;
}

/* In your CSS file. --ku-daylight goes from 0 (night) to 1 (day) with the knob.

   :root { --ku-daylight: 0; }   <- how the page starts: 0 for dark, 1 for light
   body {
     background: color-mix(in srgb, #f4f5f2 calc(var(--ku-daylight) * 100%), #0e1712);
     color: color-mix(in srgb, #1b2620 calc(var(--ku-daylight) * 100%), #e8f1eb);
   }
*/

// options: follow={ref} for one section, moonlight="#8093fb", sunlight="#ffb13d", disabled
`;

export const files: string[] = [
  'src/components/kodeui/theme-switch/ThemeSwitch.tsx',
  'src/components/kodeui/theme-switch/engine.ts',
  'src/components/kodeui/theme-switch/pixels.ts',
  'src/components/kodeui/theme-switch/theme-switch.css',
  'src/components/kodeui/theme-switch/index.ts',
];
