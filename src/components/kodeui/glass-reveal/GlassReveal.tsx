import {
  createElement,
  forwardRef,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ForwardRefExoticComponent,
  type ReactNode,
  type RefAttributes,
} from 'react';
import './glass-reveal.css';

export type GlassMode = 'active' | 'fading' | 'off';

/** Seconds the wrapper stays "fading" after `active` turns false (the slowest layer ends at 2.5 s). */
export const GLASS_FADE_SECONDS = 2.65;

export interface GlassRevealProps {
  /** true = every Glass inside turns to frosted glass; false = it settles back slowly. */
  active: boolean;
  /** 1 = real time. Scales the fading timer (CSS transitions are slowed by playbackRate). */
  timeScale?: number;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  /** Called after the wrapper switches between 'active', 'fading' and 'off'. */
  onModeChange?: (mode: GlassMode) => void;
}

/**
 * Wraps a piece of UI that should turn to glass while something glows behind it.
 * Sets data-glass="active" | "fading" | "off" and the stagger timings for the Glass
 * surfaces inside it. Put the moving background behind this wrapper.
 */
export const GlassReveal = forwardRef<HTMLElement, GlassRevealProps>(function GlassReveal(
  { active, timeScale = 1, as = 'div', className, style, children, onModeChange },
  ref,
) {
  // "fading" starts the moment active turns false, in the same render
  const [fading, setFading] = useState(false);
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    setFading(!active);
  }
  const mode: GlassMode = active ? 'active' : fading ? 'fading' : 'off';

  // the fade clock counts study seconds, so a speed change mid-fade keeps its place
  const fadeDone = useRef(0);
  useEffect(() => {
    if (mode !== 'fading') {
      fadeDone.current = 0;
      return;
    }
    const scale = timeScale > 0 ? timeScale : 1;
    const startedAt = performance.now();
    const left = Math.max(0, GLASS_FADE_SECONDS - fadeDone.current) * 1000 / scale;
    const timer = window.setTimeout(() => setFading(false), left);
    return () => {
      window.clearTimeout(timer);
      fadeDone.current += ((performance.now() - startedAt) / 1000) * scale;
    };
  }, [mode, timeScale]);

  const onMode = useRef(onModeChange);
  onMode.current = onModeChange;
  const firstMode = useRef(true);
  useEffect(() => {
    if (firstMode.current) { firstMode.current = false; return; }
    onMode.current?.(mode);
  }, [mode]);

  return createElement(
    as,
    { ref, className: className ? `ku-glass-reveal ${className}` : 'ku-glass-reveal', 'data-glass': mode, style },
    children,
  );
});

/**
 * The look a surface takes on as glass:
 * chip (blur 20), button (blur 18), pill (blur 16), panel (blur 22), link (blur 14) are frosted surfaces;
 * tile only tints; text and heading only change ink and gain a dark halo.
 */
export type GlassKind = 'chip' | 'button' | 'pill' | 'panel' | 'link' | 'tile' | 'text' | 'heading';

const DEFAULT_KIND: Record<1 | 2 | 3 | 4, GlassKind> = { 1: 'chip', 2: 'pill', 3: 'pill', 4: 'panel' };

export type GlassProps = {
  /** Which stagger slot: 1 turns first (0.40 s in, 1.1 s back) ... 4 last (0.56 s in, 2.5 s back). */
  step: 1 | 2 | 3 | 4;
  /** The glass recipe. Default by step: 1 chip, 2 pill, 3 pill, 4 panel. */
  kind?: GlassKind;
  as?: ElementType;
  className?: string;
  children?: ReactNode;
} & Record<string, unknown>;

/** A surface inside a GlassReveal. Every other prop goes on the element (or the component in `as`). */
export const Glass = forwardRef<HTMLElement, GlassProps>(function Glass(props, ref) {
  const { step, kind, as = 'div', className, children, ...rest } = props as GlassProps;
  const k = kind ?? DEFAULT_KIND[step] ?? 'pill';
  const cls = `ku-glass ku-glass--${k} ku-glass--t${step}` + (className ? ` ${className}` : '');
  return createElement(as, { ...rest, ref, className: cls }, children as ReactNode);
}) as ForwardRefExoticComponent<GlassProps & RefAttributes<HTMLElement>>;
