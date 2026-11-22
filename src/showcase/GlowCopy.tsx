/*
 * A copyable command inside a Glow Card (showcase only).
 *
 * At rest it is a Glow Card: four lights slowly running round the border.
 * Click it and the command is copied like a drop falling into water: a droplet
 * drops in where you clicked, splashes, and rings of light ripple out across the
 * box while the border flares and "Copy" turns into "Copied". It settles in ~1.4 s.
 * Both labels share one grid cell, so the box never changes size.
 */
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { GlowCard } from '../components/kodeui/glow-card';

const BURST_MS = 1400;

interface Drop { id: number; x: number; y: number; r: number }

export function GlowCopy({ text, size = 'sm', prompt = false, className }: {
  text: string;
  size?: 'sm' | 'lg';
  /** show a "$" before the command */
  prompt?: boolean;
  className?: string;
}) {
  const [drop, setDrop] = useState<Drop | null>(null);
  const [flaring, setFlaring] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = (e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    let x = e.clientX - box.left, y = e.clientY - box.top;
    if (e.detail === 0 || x < 0 || y < 0 || x > box.width || y > box.height) {
      // keyboard: drop it on the label
      const l = label.current?.getBoundingClientRect();
      x = l ? l.left + l.width / 2 - box.left : box.width / 2;
      y = l ? l.top + l.height / 2 - box.top : box.height / 2;
    }
    // the rings reach the farthest corner
    const r = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) + 8;
    const done = () => {
      setDrop({ id: performance.now(), x, y, r });
      setFlaring(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setFlaring(false), BURST_MS);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done);
    else done();
  };

  return (
    <GlowCard
      as="button"
      radius={size === 'lg' ? 18 : 10}
      hovered={flaring}
      hoverSpin={size === 'lg' ? 6 : 4}
      className={`sc-gcopy sc-gcopy--${size}${flaring ? ' is-burst' : ''}${className ? ' ' + className : ''}`}
      onClick={copy}
      aria-label={flaring ? `Copied: ${text}` : `Copy ${text}`}
    >
      {drop && (
        <span
          className="sc-drop"
          key={drop.id}
          aria-hidden="true"
          style={{ '--x': `${drop.x}px`, '--y': `${drop.y}px`, '--r': `${drop.r}px` } as CSSProperties}
        >
          <span className="sc-drop-wash" />
          <span className="sc-drop-ring" />
          <span className="sc-drop-ring" />
          <span className="sc-drop-ring" />
          <span className="sc-drop-splash" />
          <span className="sc-drop-fall" />
        </span>
      )}
      <code>{prompt && <i>$</i>}{text}</code>
      <span className={'sc-gcopy-label' + (flaring ? ' is-done' : '')} ref={label} aria-hidden="true">
        <span className="sc-gcopy-idle">Copy</span>
        <span className="sc-gcopy-done">
          <svg viewBox="0 0 16 16"><path d="m3.5 8.4 2.8 2.8 6.2-6.4" /></svg>
          Copied
        </span>
      </span>
    </GlowCard>
  );
}
