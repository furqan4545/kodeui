import { useId } from 'react';

/**
 * The KodeUI mark: a shiny orb of light. Fern green lit from the top left, sea glass
 * toward the edge, an aurora-violet sheen low on the right, a lagoon-blue one low on
 * the left, a darker rim for depth and a soft highlight.
 *
 * `glow` adds a slow breathing light around it (for the site's sidebar).
 */
export function Logo({ size = 28, title = 'KodeUI', glow = false }: { size?: number; title?: string; glow?: boolean }) {
  const id = useId().replace(/:/g, '');
  const u = (name: string) => `url(#${id}${name})`;
  return (
    <svg
      className={glow ? 'ku-logo ku-logo--glow' : 'ku-logo'}
      width={size} height={size} viewBox="0 0 32 32"
      role={title ? 'img' : undefined} aria-label={title || undefined} aria-hidden={title ? undefined : true}
    >
      <defs>
        <radialGradient id={`${id}b`} cx=".36" cy=".3" r=".78">
          <stop offset="0" stopColor="#F2FFF7" />
          <stop offset=".16" stopColor="#B6F7CF" />
          <stop offset=".42" stopColor="#5EE08A" />
          <stop offset=".72" stopColor="#25B9A6" />
          <stop offset="1" stopColor="#0B4A44" />
        </radialGradient>
        <radialGradient id={`${id}v`} cx=".78" cy=".8" r=".62">
          <stop offset="0" stopColor="#9D8BF7" stopOpacity=".9" />
          <stop offset="1" stopColor="#9D8BF7" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}l`} cx=".16" cy=".86" r=".5">
          <stop offset="0" stopColor="#4DA8FF" stopOpacity=".7" />
          <stop offset="1" stopColor="#4DA8FF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}r`} cx=".5" cy=".5" r=".5">
          <stop offset=".78" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#021410" stopOpacity=".45" />
        </radialGradient>
        <radialGradient id={`${id}s`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="15" fill={u('b')} />
      <circle cx="16" cy="16" r="15" fill={u('v')} />
      <circle cx="16" cy="16" r="15" fill={u('l')} />
      <circle cx="16" cy="16" r="15" fill={u('r')} />
      <ellipse cx="11.4" cy="9.2" rx="5.6" ry="3.4" transform="rotate(-32 11.4 9.2)" fill={u('s')} />
    </svg>
  );
}

/** The mark with the wordmark next to it. */
export function Wordmark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={'ku-wordmark' + (className ? ' ' + className : '')}>
      <Logo size={size} title="" />
      <span>kodeui</span>
    </span>
  );
}
