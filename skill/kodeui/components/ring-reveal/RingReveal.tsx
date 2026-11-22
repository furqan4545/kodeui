import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties, type RefObject } from 'react';
import { RingEngine } from './ring';
import './ring-reveal.css';

export type RingOrigin = RefObject<HTMLElement | null> | (() => { x: number; y: number });

export interface RingRevealProps {
  /** true = the ring opens from the origin; false = it folds back in */
  active: boolean;
  /** ref: the element's centre; function: a point in the canvas's own px. Default: the centre */
  origin?: RingOrigin;
  /** the colour behind the ring, default the KodeUI night #060c09 */
  color?: string;
  /** 1 = real time, 0.25 = slow motion */
  timeScale?: number;
  /** the quick fold used after a click */
  fastFade?: boolean;
  /** called when a fold has finished and the canvas is clear */
  onIdle?: () => void;
  className?: string;
  style?: CSSProperties;
}

export interface RingRevealHandle {
  readonly engine: RingEngine | null;
}

function originPoint(origin: RingOrigin | undefined, canvas: HTMLCanvasElement): { x: number; y: number } {
  if (typeof origin === 'function') return origin();
  const box = canvas.getBoundingClientRect();
  const el = origin ? origin.current : null;
  if (el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
  }
  return { x: box.width / 2, y: box.height / 2 };
}

const FILL: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' };

/** A soft ring that grows out of an element and darkens everything behind it. */
export const RingReveal = forwardRef<RingRevealHandle, RingRevealProps>(function RingReveal(
  { active, origin, color, timeScale = 1, fastFade = false, onIdle, className, style },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<RingEngine | null>(null);
  const originRef = useRef(origin);
  originRef.current = origin;
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;
  const firstColor = useRef(color);

  useImperativeHandle(ref, () => ({ get engine() { return engineRef.current; } }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new RingEngine(canvas, {
      origin: () => originPoint(originRef.current, canvas),
      color: firstColor.current,
      onIdle: () => onIdleRef.current?.(),
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      if (engineRef.current === engine) engineRef.current = null;
    };
  }, []);

  useEffect(() => { engineRef.current?.setColor(color); }, [color]);
  useEffect(() => { if (engineRef.current) engineRef.current.timeScale = timeScale > 0 ? timeScale : 1; }, [timeScale]);
  useEffect(() => { engineRef.current?.setFastFade(fastFade); }, [fastFade]);
  useEffect(() => { engineRef.current?.setActive(active); }, [active]);

  return (
    <canvas
      ref={canvasRef}
      className={'ku-ring-reveal' + (className ? ' ' + className : '')}
      style={style ? { ...FILL, ...style } : FILL}
      aria-hidden="true"
    />
  );
});
