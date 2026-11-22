import {
  forwardRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
} from 'react';
import './aurora-input.css';

export interface AuroraInputProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  /** Enter submits, Shift+Enter is a new line. Without onSubmit, Enter is a plain new line. */
  onSubmit?: (value: string) => void;
  /** Buttons at the start of the action row. */
  leftActions?: ReactNode;
  /** Buttons at the end of the action row. */
  rightActions?: ReactNode;
  /** Above the textarea (a voice note goes here). */
  top?: ReactNode;
  /** Behind the text, over the box background (a voice glow goes here); clipped to the box. */
  overlay?: ReactNode;
  /** Seconds between light moves. Default 3: hold 2.2 s, move 0.8 s (the same split at any length). */
  stepEvery?: number;
  /** The border lights. Default sea glass, fern, aurora, bloom. Drawn at half strength like the default. */
  colors?: string[];
  textareaRef?: Ref<HTMLTextAreaElement>;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
  'aria-label'?: string;
  /** Text rows before the box scrolls. Default 2. */
  rows?: number;
  /** Anything else for the textarea (name, id, autoFocus, onFocus...). */
  textareaProps?: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'defaultValue' | 'onChange' | 'placeholder' | 'disabled' | 'rows'>;
}

const REST = 'var(--ku-ai-rest)';

/**
 * Conic stops for the aurora ring: the lights sit in two arcs, like the default
 * (the first half between 115 and 193 degrees, the rest between 291 and 322 degrees),
 * with the box colour everywhere else. The first light is drawn at 55 %, the others at 50 %.
 */
export function auroraStops(colors: readonly string[]): string {
  const parts = [`${REST} 0deg`, `${REST} 69deg`];
  const half = Math.ceil(colors.length / 2);
  const arcs: [readonly string[], number, number][] = [
    [colors.slice(0, half), 115, 193],
    [colors.slice(half), 291, 322],
  ];
  let n = 0;
  arcs.forEach(([list, from, to], arc) => {
    if (arc === 1) parts.push(`${REST} 270deg`);
    list.forEach((c, i) => {
      const deg = list.length === 1 ? (from + to) / 2 : from + ((to - from) * i) / (list.length - 1);
      parts.push(`color-mix(in srgb, ${c} ${n === 0 ? 55 : 50}%, transparent) ${+deg.toFixed(3)}deg`);
      n += 1;
    });
  });
  parts.push(`${REST} 1turn`);
  return parts.join(', ');
}

/**
 * A prompt box with an aurora light on its 1 px border and a soft glow of it behind.
 * Every few seconds the light glides a quarter turn to a new spot.
 * Inside a GlassReveal it turns to frosted glass and the aurora fades away.
 *
 * The ref points at the outer frame; use `textareaRef` for the textarea.
 */
export const AuroraInput = forwardRef<HTMLDivElement, AuroraInputProps>(function AuroraInput(props, ref) {
  const {
    value, defaultValue, onChange, placeholder, onSubmit, leftActions, rightActions, top, overlay,
    stepEvery, colors, textareaRef, className, style, disabled, rows = 2, textareaProps,
  } = props;
  const label = props['aria-label'];

  const [own, setOwn] = useState(defaultValue ?? '');
  const controlled = value !== undefined;
  const text = controlled ? value : own;

  const change = (e: ChangeEvent<HTMLTextAreaElement>) => {
    if (!controlled) setOwn(e.target.value);
    onChange?.(e.target.value);
  };
  const keyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    textareaProps?.onKeyDown?.(e);
    if (e.defaultPrevented || !onSubmit) return;
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      onSubmit(text);
    }
  };

  const vars: Record<string, string> = {};
  if (stepEvery != null && stepEvery > 0) vars['--ku-aurora-step'] = `${stepEvery}s`;
  if (colors && colors.length) vars['--ku-aurora-stops'] = auroraStops(colors);

  const hasActions = leftActions != null || rightActions != null;

  return (
    <div
      ref={ref}
      className={className ? `ku-aurora-input ${className}` : 'ku-aurora-input'}
      style={{ ...(vars as CSSProperties), ...style }}
    >
      <div className="ku-aurora-input__box">
        {overlay != null && <div className="ku-aurora-input__overlay" aria-hidden="true">{overlay}</div>}
        {top}
        <textarea
          {...textareaProps}
          ref={textareaRef}
          className="ku-aurora-input__field"
          rows={rows}
          value={text}
          onChange={change}
          onKeyDown={keyDown}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={label ?? textareaProps?.['aria-label'] ?? placeholder}
        />
        {hasActions && (
          <div className="ku-aurora-input__actions">
            {leftActions}
            <span className="ku-aurora-input__grow" />
            {rightActions}
          </div>
        )}
      </div>
    </div>
  );
});

export interface AuroraInputActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** A 36 px round icon button with no fill, instead of a pill. */
  round?: boolean;
}

/** A pill (or round icon) button styled for the action row. It turns to glass with the box. */
export const AuroraInputAction = forwardRef<HTMLButtonElement, AuroraInputActionProps>(function AuroraInputAction(
  { round, className, type = 'button', ...rest },
  ref,
) {
  const cls = ['ku-aurora-input__action', round && 'ku-aurora-input__action--round', className].filter(Boolean).join(' ');
  return <button ref={ref} type={type} className={cls} {...rest} />;
});
