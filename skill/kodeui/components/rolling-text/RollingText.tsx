import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties, type ForwardedRef } from 'react';
import { planRoll, ROLL_CYCLE } from './roll';
import './rolling-text.css';

export interface RollingTextProps {
  /** The lines to roll through. The first one shows at rest; the track ends on it again. */
  items: string[];
  /** Seconds before the first roll cycle starts. Default 0. */
  delay?: number;
  /** Seconds for one cycle of two items. Default 8. */
  duration?: number;
  /** Repeat the cycle for ever. Default false (it plays once, like the reference). */
  loop?: boolean;
  className?: string;
  style?: CSSProperties;
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Text that rolls up to the next line and back inside a soft-edged window. The window's
 * width follows the line on show, so a pill around it grows and shrinks to fit.
 * Driven by the Web Animations API; nothing moves when "reduce motion" is on.
 */
export const RollingText = forwardRef<HTMLSpanElement, RollingTextProps>(function RollingText(
  { items, delay = 0, duration = ROLL_CYCLE, loop = false, className, style },
  ref,
) {
  const windowRef = useRef<HTMLSpanElement | null>(null);
  const trackRef = useRef<HTMLSpanElement | null>(null);
  const signature = items.join('␟');
  const count = items.length;

  useIsoLayoutEffect(() => {
    const win = windowRef.current;
    const track = trackRef.current;
    if (!win || !track || count < 2 || typeof win.animate !== 'function') return;

    const reduce = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const itemEls = () => Array.from(track.children).slice(0, count) as HTMLElement[];
    const measure = () => itemEls().map((el) => el.offsetWidth);

    let anims: Animation[] = [];
    let measured = '';

    const stop = () => {
      anims.forEach((a) => a.cancel());
      anims = [];
    };
    const start = () => {
      stop();
      if (reduce?.matches) return;
      const widths = measure();
      measured = widths.join(',');
      const plan = planRoll(widths, duration);
      const timing: KeyframeAnimationOptions = {
        duration: plan.duration,
        delay: delay * 1000,
        iterations: loop ? Infinity : 1,
        fill: 'both',
        easing: 'linear',
      };
      anims = [win.animate(plan.window, timing), track.animate(plan.track, timing)];
    };
    // fonts arriving late change the widths: swap the keyframes in place, the clock keeps running
    const refit = () => {
      if (!anims.length) return;
      const widths = measure();
      const next = widths.join(',');
      if (next === measured) return;
      measured = next;
      const plan = planRoll(widths, duration);
      (anims[0]!.effect as KeyframeEffect | null)?.setKeyframes(plan.window);
      (anims[1]!.effect as KeyframeEffect | null)?.setKeyframes(plan.track);
    };

    start();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(refit);
      itemEls().forEach((el) => ro!.observe(el));
    }
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    let live = true;
    fonts?.ready.then(() => { if (live) refit(); }, () => {});
    const onMotionPref = () => start();
    reduce?.addEventListener?.('change', onMotionPref);

    return () => {
      live = false;
      ro?.disconnect();
      reduce?.removeEventListener?.('change', onMotionPref);
      stop();
    };
  }, [signature, count, delay, duration, loop]);

  const setRoot = useCallback((el: HTMLSpanElement | null) => {
    windowRef.current = el;
    assignRef(ref, el);
  }, [ref]);

  if (count === 0) return null;
  const rolls = count > 1;
  return (
    <span ref={setRoot} className={className ? `ku-rolling-text ${className}` : 'ku-rolling-text'} style={style}>
      {rolls && <span className="ku-rolling-text__sr">{items.join('. ')}</span>}
      <span ref={trackRef} className="ku-rolling-text__track" aria-hidden={rolls || undefined}>
        {items.map((item, i) => (
          <span key={i} className="ku-rolling-text__item" style={i > 0 ? { top: `${i * 100}%` } : undefined}>{item}</span>
        ))}
        {rolls && <span className="ku-rolling-text__item" style={{ top: `${count * 100}%` }}>{items[0]}</span>}
      </span>
    </span>
  );
});

function assignRef<T>(ref: ForwardedRef<T>, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}
