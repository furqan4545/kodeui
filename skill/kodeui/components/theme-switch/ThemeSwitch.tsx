import {
  forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties, type MouseEvent, type PointerEvent, type RefObject,
} from 'react';
import { SwitchEngine, type Theme } from './engine';
import './theme-switch.css';

export interface ThemeSwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'role' | 'aria-checked'> {
  /** The theme on show, when your app keeps it. Leave it out and the switch keeps its own. */
  theme?: Theme;
  /** The first theme when the switch keeps its own. Default 'dark'. */
  defaultTheme?: Theme;
  /** Called when someone picks a theme, by click, key or drag. */
  onThemeChange?: (theme: Theme) => void;
  /**
   * What changes colour with the knob: 'page' for the whole page (the <html> element), or a ref to one
   * part of it. It gets a CSS variable, `--ku-daylight`, that runs from 0 (night) to 1 (day) as the
   * knob moves, for you to mix your colours with.
   */
  follow?: 'page' | RefObject<HTMLElement | null>;
  /** Height in px. The width follows: 1.925 times the height. Default 72. */
  size?: number;
  /** The light at night. Default a moonlight blue. */
  moonlight?: string;
  /** The light by day. Default a sunrise amber. */
  sunlight?: string;
  /** 1 = real time, 0.25 = slow motion. */
  timeScale?: number;
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * A light / dark switch. A pixel moon breaks into a cloud and lands as a sun while the knob
 * slides over, and a light runs round the knob. Click it, press Space or Enter, or drag the knob:
 * the colours follow it all the way, and you can let go or turn back at any point.
 */
export const ThemeSwitch = forwardRef<HTMLButtonElement, ThemeSwitchProps>(function ThemeSwitch(
  {
    theme, defaultTheme = 'dark', onThemeChange, follow, size, moonlight, sunlight, timeScale = 1, disabled,
    className, style, onClick, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture, ...rest
  },
  ref,
) {
  const rootRef = useRef<HTMLButtonElement>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const shapeRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SwitchEngine | null>(null);
  /** letting go of a drag, or outside the button, also fires a click: ignore clicks until then */
  const quietUntil = useRef(0);

  const [own, setOwn] = useState<Theme>(defaultTheme);
  const current = theme ?? own;
  const currentRef = useRef(current);
  currentRef.current = current;
  // what a new engine needs: React can throw the first one away and make another (Suspense, StrictMode)
  const latest = useRef({ follow, timeScale });
  latest.current = { follow, timeScale };
  // the look of the very first render; after that the engine writes these styles itself
  const [first] = useState(current);
  // counts every choice, so a controlled switch whose parent says no goes back to where it was
  const [choices, setChoices] = useState(0);

  useImperativeHandle(ref, () => rootRef.current!, []);

  useIsoLayoutEffect(() => {
    const root = rootRef.current, knob = knobRef.current, shape = shapeRef.current, canvas = canvasRef.current;
    if (!root || !knob || !shape || !canvas) return;
    const engine = new SwitchEngine({ root, knob, shape, canvas }, currentRef.current, () => {
      const target = latest.current.follow;
      return target === 'page' ? document.documentElement : target?.current ?? null;
    });
    engine.timeScale = latest.current.timeScale > 0 ? latest.current.timeScale : 1;
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // paint once after every render, because the followed element can be a new one
  useIsoLayoutEffect(() => { engineRef.current?.start(); });
  useEffect(() => { if (engineRef.current) engineRef.current.timeScale = timeScale > 0 ? timeScale : 1; }, [timeScale]);
  useEffect(() => { engineRef.current?.go(current); }, [current, choices]);

  const choose = useCallback((next: Theme) => {
    setOwn(next);
    setChoices((n) => n + 1);
    engineRef.current?.go(next);
    onThemeChange?.(next);
  }, [onThemeChange]);

  /** Drop the knob without choosing: it goes back to the theme on show. */
  const drop = useCallback(() => { if (engineRef.current?.drop()) engineRef.current.go(currentRef.current); }, []);
  useEffect(() => { if (disabled) drop(); }, [disabled, drop]);

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    // a disabled button (or one in a disabled fieldset) gets no clicks, but it does get these.
    // Ctrl + press opens the menu on a Mac, and the release may never arrive.
    if (e.defaultPrevented || e.button !== 0 || !e.isPrimary || e.ctrlKey || e.currentTarget.matches(':disabled')) return;
    quietUntil.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
    engineRef.current?.grab(e.pointerId, e.clientX);
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    // the button came up somewhere we couldn't see it
    if (e.pointerType === 'mouse' && e.buttons === 0) { drop(); return; }
    // a finger wobbles more than a mouse
    engineRef.current?.move(e.pointerId, e.clientX, e.pointerType === 'mouse' ? 3 : 8);
  };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerUp?.(e);
    if (e.currentTarget.matches(':disabled')) { drop(); return; }
    const thrown = engineRef.current?.release(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    const away = e.clientX < box.left - 10 || e.clientX > box.right + 10 || e.clientY < box.top - 10 || e.clientY > box.bottom + 10;
    if (thrown || away) quietUntil.current = performance.now() + 350;
    if (thrown && thrown !== current) choose(thrown);
  };
  // the browser took the finger over (a scroll), or the button went away under it: back to where it was
  const cancel = (e: PointerEvent<HTMLButtonElement>) => {
    if (engineRef.current?.release(e.pointerId, true)) engineRef.current.go(currentRef.current);
  };
  const click = (e: MouseEvent<HTMLButtonElement>) => {
    // detail is 0 for Space, Enter and assistive technology, which never follow a drag
    if (e.detail !== 0 && performance.now() < quietUntil.current) return;
    onClick?.(e);
    if (!e.defaultPrevented) choose(current === 'dark' ? 'light' : 'dark');
  };

  const vars: Record<string, string | number> = {
    '--ku-ts-day': first === 'light' ? 1 : 0,
    '--ku-ts-angle': first === 'light' ? '80deg' : '203deg',
  };
  if (size != null && size > 0) vars['--ku-theme-switch-size'] = `${size}px`;
  if (moonlight) vars['--ku-theme-switch-moonlight'] = moonlight;
  if (sunlight) vars['--ku-theme-switch-sunlight'] = sunlight;

  return (
    <button
      type="button"
      aria-label="Dark mode"
      {...rest}
      ref={rootRef}
      disabled={disabled}
      role="switch"
      aria-checked={current === 'dark'}
      className={className ? `ku-theme-switch ${className}` : 'ku-theme-switch'}
      style={{ ...(vars as CSSProperties), ...style }}
      onClick={click}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={(e) => { onPointerCancel?.(e); cancel(e); }}
      onLostPointerCapture={(e) => { onLostPointerCapture?.(e); cancel(e); }}
    >
      <span className="ku-theme-switch__track" />
      <span ref={knobRef} className={first === 'light' ? 'ku-theme-switch__knob is-day' : 'ku-theme-switch__knob'}>
        <span ref={shapeRef} className="ku-theme-switch__shape">
          <span className="ku-theme-switch__halo" />
          <span className="ku-theme-switch__line" />
          <span className="ku-theme-switch__body"><span className="ku-theme-switch__inner" /></span>
        </span>
        <canvas ref={canvasRef} className="ku-theme-switch__icon" aria-hidden="true" />
      </span>
    </button>
  );
});
