import { forwardRef, type CSSProperties, type ElementType, type HTMLAttributes } from 'react';
import './blur-in-text.css';

export interface BlurInTextProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The words to show. Split on whitespace; each word fades in on its own. */
  text: string;
  /** Element to render, e.g. 'h1' or 'h2'. Default 'span'. */
  as?: ElementType;
  /** Seconds between one word and the next. Default 0.08. */
  stagger?: number;
  /** Seconds each word takes to arrive. Default 0.5. */
  duration?: number;
  /** Starting blur in px. Default 10. */
  blur?: number;
  /** Seconds before the first word starts. Default 0. */
  delay?: number;
  className?: string;
  style?: CSSProperties;
}

type Vars = CSSProperties & Record<`--${string}`, string>;

/**
 * A line of text whose words arrive one after another, each fading up out of a blur.
 * Pure CSS: the animation runs once on mount, so remount it (change its `key`) to play it again.
 * With "reduce motion" on, the text is simply there.
 */
export const BlurInText = forwardRef<HTMLElement, BlurInTextProps>(function BlurInText(
  { text, as, stagger = 0.08, duration = 0.5, blur = 10, delay = 0, className, style, ...rest },
  ref,
) {
  const Tag: ElementType = as ?? 'span';
  const words = text.trim().split(/\s+/).filter(Boolean);
  const vars: Vars = {
    ...style,
    '--ku-blur-in-blur': `${blur}px`,
    '--ku-blur-in-duration': `${duration}s`,
  };
  return (
    <Tag ref={ref} className={className ? `ku-blur-in ${className}` : 'ku-blur-in'} style={vars} {...rest}>
      {words.map((word, i) => (
        <span key={i} className="ku-blur-in__word" style={{ animationDelay: `${round(delay + i * stagger)}s` }}>
          {i < words.length - 1 ? `${word} ` : word}
        </span>
      ))}
    </Tag>
  );
});

/** Keep delays tidy (0.24 instead of 0.24000000000000002). */
function round(n: number) {
  return Math.round(n * 10000) / 10000;
}
