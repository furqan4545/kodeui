import { createElement, forwardRef, type CSSProperties, type ForwardRefExoticComponent, type ReactNode, type RefAttributes } from 'react';
import './glow-card.css';

export type GlowCardColors = [string, string, string, string];

export interface GlowCardProps {
  /** The clickable element inside the glowing frame. Default 'button'. */
  as?: 'button' | 'a' | 'div';
  /** The four lights, in the order they run round the border. Default lagoon, fern, amber, coral. */
  colors?: GlowCardColors;
  /** Seconds per turn at rest. Default 40. */
  spin?: number;
  /** Seconds per turn while hovered. Default 8. */
  hoverSpin?: number;
  /** Outer corner radius in px. Default 16 (the body gets radius - 1). */
  radius?: number;
  /** Show the hover look without a pointer (screenshots, a selected card). */
  hovered?: boolean;
  /** Goes on the outer frame. */
  className?: string;
  /** Goes on the outer frame. */
  style?: CSSProperties;
  children?: ReactNode;
  /** Every other attribute (onClick, href, aria-*, type...) goes on the inner element. */
  [attr: string]: unknown;
}

/**
 * A card with a slow light running round its 1 px border and a soft glow of the same
 * light behind it. On hover the lights go from half to full strength (0.6 s), the glow
 * grows, and the light spins five times faster.
 *
 * The ref points at the inner element (the button, link or div).
 */
export const GlowCard = forwardRef<HTMLElement, GlowCardProps>(function GlowCard(props, ref) {
  // (forwardRef's prop type drops named props when there is an index signature, so read them as declared)
  const { as = 'button', colors, spin, hoverSpin, radius, hovered, className, style, children, ...rest } = props as GlowCardProps;

  const vars: Record<string, string> = {};
  if (colors) colors.forEach((c, i) => { vars[`--ku-glow-card-${i + 1}`] = c; });
  if (spin != null && spin > 0) vars['--ku-glow-card-spin'] = `${spin}s`;
  if (hoverSpin != null && hoverSpin > 0) vars['--ku-glow-card-hover-spin'] = `${hoverSpin}s`;
  if (radius != null) vars['--ku-glow-card-radius'] = `${radius}px`;

  const inner: Record<string, unknown> = { ...rest, ref, className: 'ku-glow-card__body' };
  if (as === 'button' && inner.type == null) inner.type = 'button';

  return (
    <div
      className={className ? `ku-glow-card ${className}` : 'ku-glow-card'}
      data-hover={hovered ? '' : undefined}
      style={{ ...(vars as CSSProperties), ...style }}
    >
      {createElement(as, inner, children)}
    </div>
  );
}) as ForwardRefExoticComponent<GlowCardProps & RefAttributes<HTMLElement>>;

/** The card's first line: 12 px, medium. */
export function GlowCardTitle({ children, className }: { children?: ReactNode; className?: string }) {
  return <span className={className ? `ku-glow-card__title ${className}` : 'ku-glow-card__title'}>{children}</span>;
}

/** The card's quieter line under the title. */
export function GlowCardText({ children, className }: { children?: ReactNode; className?: string }) {
  return <span className={className ? `ku-glow-card__text ${className}` : 'ku-glow-card__text'}>{children}</span>;
}
