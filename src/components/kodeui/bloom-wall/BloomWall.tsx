import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties, type RefObject } from 'react';
import { BloomEngine } from './engine';
import { NATURE_PALETTES, type Palette } from './palettes';
import './bloom-wall.css';

export type BloomOrigin = RefObject<HTMLElement | null> | (() => { x: number; y: number });

export interface BloomWallProps {
  /** true = grow out of the origin and breathe; false = fold back in */
  active: boolean;
  /** ref: the element's centre; function: a point in the wall's own px. Default: the wall's centre */
  origin?: BloomOrigin;
  /** the quick fold used after a click */
  fastFade?: boolean;
  /** 1 = real time, 0.25 = slow motion */
  timeScale?: number;
  palettes?: readonly Palette[];
  className?: string;
  style?: CSSProperties;
  /** called when a fold has finished and the canvas is clear */
  onIdle?: () => void;
}

export interface BloomWallHandle {
  readonly engine: BloomEngine | null;
}

/** Where the ring starts, in the canvas's own CSS px. */
export function resolveOrigin(origin: BloomOrigin | undefined, canvas: HTMLCanvasElement): { x: number; y: number } {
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

/**
 * A wall of glowing nature tiles that grows out of a point when `active` turns on,
 * breathes while it stays on, and folds back in when it turns off.
 * Put it inside a positioned element, under your content.
 */
export const BloomWall = forwardRef<BloomWallHandle, BloomWallProps>(function BloomWall(
  { active, origin, fastFade = false, timeScale = 1, palettes = NATURE_PALETTES, className, style, onIdle },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<BloomEngine | null>(null);
  const originRef = useRef(origin);
  originRef.current = origin;
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;
  const firstPalettes = useRef(palettes);

  useImperativeHandle(ref, () => ({ get engine() { return engineRef.current; } }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new BloomEngine(canvas, {
      origin: () => resolveOrigin(originRef.current, canvas),
      palettes: firstPalettes.current,
      onIdle: () => onIdleRef.current?.(),
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      if (engineRef.current === engine) engineRef.current = null;
    };
  }, []);

  // order matters: speed and fold style are set before the state changes
  useEffect(() => { engineRef.current?.setPalettes(palettes); }, [palettes]);
  useEffect(() => { if (engineRef.current) engineRef.current.timeScale = timeScale > 0 ? timeScale : 1; }, [timeScale]);
  useEffect(() => { engineRef.current?.setFastFade(fastFade); }, [fastFade]);
  useEffect(() => { engineRef.current?.setActive(active); }, [active]);

  return (
    <canvas
      ref={canvasRef}
      className={'ku-bloom-wall' + (className ? ' ' + className : '')}
      style={style ? { ...FILL, ...style } : FILL}
      aria-hidden="true"
    />
  );
});
