/*
 * A copyable command inside a Glow Card (showcase only).
 *
 * At rest it is a Glow Card: four lights slowly running round the border.
 * Click it and the command is copied while light fills the box from left to right,
 * a bright front runs ahead of it, the border lights flare and spin faster, and
 * "Copy" turns into "Copied". Everything settles back after about 1.4 s.
 */
import { useEffect, useRef, useState } from 'react';
import { GlowCard } from '../components/kodeui/glow-card';

const BURST_MS = 1400;

export function GlowCopy({ text, size = 'sm', prompt = false, className }: {
  text: string;
  size?: 'sm' | 'lg';
  /** show a "$" before the command */
  prompt?: boolean;
  className?: string;
}) {
  const [burst, setBurst] = useState(0);      // bumps on every copy, restarts the light
  const [flaring, setFlaring] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = () => {
    const done = () => {
      setBurst((n) => n + 1);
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
      {burst > 0 && (
        <span className="sc-gcopy-light" key={burst} aria-hidden="true">
          <span className="sc-gcopy-fill" />
          <span className="sc-gcopy-front" />
        </span>
      )}
      <code>{prompt && <i>$</i>}{text}</code>
      <span className={'sc-gcopy-label' + (flaring ? ' is-done' : '')} key={flaring ? 'done' : 'idle'}>
        {flaring ? (
          <>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.4 2.8 2.8 6.2-6.4" /></svg>
            Copied
          </>
        ) : 'Copy'}
      </span>
    </GlowCard>
  );
}
