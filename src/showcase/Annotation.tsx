/*
 * A showcase note with a hand-drawn arrow (not part of the kit).
 *
 * The note sits wherever the demo's CSS puts it. Its words arrive one by one out of a
 * blur (the Blur-in Text motion), then an arrow draws itself from the note to the
 * target and finishes with its head. Everything is CSS animation, so the showcase's
 * Replay and 0.25× buttons work on it too.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';

type Side = 'top' | 'bottom' | 'left' | 'right';

export interface AnnotationProps {
  /** the sentence; words in `accent` are lit in fern green */
  text: string;
  accent?: string;
  /** the positioned box the arrow is drawn in (the demo's root) */
  root: RefObject<HTMLElement | null>;
  /** what the arrow points at */
  target: RefObject<HTMLElement | null>;
  /** where on the note the arrow leaves, and how far along that side (0..1) */
  from?: Side;
  fromAt?: number;
  /** the point on the target, as fractions of its box */
  to?: { x: number; y: number };
  /** px kept clear between the arrow head and the target */
  gap?: number;
  /** how much the arrow curves, px (the sign picks the side) */
  bend?: number;
  /** s before the first word */
  delay?: number;
  /** fade the note down once the visitor has found the thing */
  done?: boolean;
  className?: string;
}

interface Geo { w: number; h: number; line: string; head: string }

const WORD = 0.08;      // s between words (Blur-in Text)
const WORD_DUR = 0.5;   // s per word
const DRAW = 0.9;       // s to draw the arrow

export function Annotation({
  text, accent, root, target, from = 'top', fromAt, to = { x: 0.5, y: 1 }, gap = 12, bend = 40,
  delay = 0.6, done = false, className,
}: AnnotationProps) {
  const note = useRef<HTMLParagraphElement>(null);
  const [rootEl, setRootEl] = useState<HTMLElement | null>(null);
  const [geo, setGeo] = useState<Geo | null>(null);

  // passive effects run after every ref in the tree is attached (a parent's ref is still
  // empty during a child's layout effect), so measure from here
  useEffect(() => { setRootEl(root.current); }, [root]);

  useEffect(() => {
    const r = rootEl, n = note.current, t = target.current;
    if (!r || !n || !t) return;
    const measure = () => {
      const rb = r.getBoundingClientRect(), nb = n.getBoundingClientRect(), tb = t.getBoundingClientRect();
      if (!nb.width || !tb.width) { setGeo(null); return; }
      const ox = rb.left + r.clientLeft - r.scrollLeft, oy = rb.top + r.clientTop - r.scrollTop;
      const along = fromAt ?? (from === 'top' || from === 'bottom' ? 0.18 : 0.5);
      const pad = 8;
      let sx: number, sy: number;
      if (from === 'top') { sx = nb.left + nb.width * along; sy = nb.top - pad; }
      else if (from === 'bottom') { sx = nb.left + nb.width * along; sy = nb.bottom + pad; }
      else if (from === 'left') { sx = nb.left - pad; sy = nb.top + nb.height * along; }
      else { sx = nb.right + pad; sy = nb.top + nb.height * along; }
      sx -= ox; sy -= oy;
      let ex = tb.left + tb.width * to.x - ox, ey = tb.top + tb.height * to.y - oy;
      // stop short of the target
      let dx = ex - sx, dy = ey - sy;
      const len = Math.hypot(dx, dy) || 1;
      ex -= (dx / len) * gap; ey -= (dy / len) * gap;
      dx = ex - sx; dy = ey - sy;
      const nx = -dy / len, ny = dx / len;
      const c1x = sx + dx * 0.2 + nx * bend, c1y = sy + dy * 0.2 + ny * bend;
      const c2x = sx + dx * 0.72 + nx * bend * 1.1, c2y = sy + dy * 0.72 + ny * bend * 1.1;
      // arrow head along the last stretch of the curve
      const tx = ex - c2x, ty = ey - c2y, tl = Math.hypot(tx, ty) || 1;
      const ux = tx / tl, uy = ty / tl, size = 9, spread = 0.5;
      const cos = Math.cos(spread), sin = Math.sin(spread);
      const lx = ex - size * (ux * cos - uy * sin), ly = ey - size * (uy * cos + ux * sin);
      const rx = ex - size * (ux * cos + uy * sin), ry = ey - size * (uy * cos - ux * sin);
      const f = (v: number) => v.toFixed(1);
      setGeo({
        w: r.scrollWidth, h: r.scrollHeight,
        line: `M${f(sx)} ${f(sy)} C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(ex)} ${f(ey)}`,
        head: `M${f(lx)} ${f(ly)} L${f(ex)} ${f(ey)} L${f(rx)} ${f(ry)}`,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    [r, n, t].forEach((el) => ro.observe(el));
    window.addEventListener('resize', measure);
    let live = true;
    document.fonts?.ready.then(() => { if (live) measure(); });
    return () => { live = false; ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [rootEl, target, from, fromAt, to.x, to.y, gap, bend]);

  // "\n" in the text starts a new line; the accent phrase is matched once, as a run of words
  const lines = text.split('\n').map((l) => l.split(/\s+/).filter(Boolean));
  const words = lines.flat();
  const bare = (w: string) => w.toLowerCase().replace(/[.,!?;:]+$/, '');
  const phrase = (accent ?? '').split(/\s+/).filter(Boolean).map(bare);
  let accentAt = -1;
  if (phrase.length) {
    for (let i = 0; i + phrase.length <= words.length && accentAt < 0; i++) {
      if (phrase.every((p, j) => bare(words[i + j]) === p)) accentAt = i;
    }
  }
  const drawAt = delay + (words.length - 1) * WORD + WORD_DUR * 0.6;

  let index = 0;
  return (
    <>
      <p ref={note} className={'sc-annot' + (done ? ' is-done' : '') + (className ? ' ' + className : '')}>
        {lines.map((line, li) => (
          <span key={li} className="sc-annot-line-text">
            {line.map((w, wi) => {
              const i = index++;
              const lit = accentAt >= 0 && i >= accentAt && i < accentAt + phrase.length;
              return (
                <span key={wi} className={'sc-annot-word' + (lit ? ' is-accent' : '')} style={{ animationDelay: `${delay + i * WORD}s` }}>
                  {w}{wi < line.length - 1 ? ' ' : ''}
                </span>
              );
            })}
          </span>
        ))}
      </p>
      {rootEl && geo && createPortal(
        <svg className={'sc-annot-svg' + (done ? ' is-done' : '')} width={geo.w} height={geo.h} aria-hidden="true">
          <path className="sc-annot-line" d={geo.line} pathLength={1} style={{ animationDelay: `${drawAt}s`, animationDuration: `${DRAW}s` }} />
          <path className="sc-annot-head" d={geo.head} pathLength={1} style={{ animationDelay: `${drawAt + DRAW * 0.92}s` }} />
        </svg>,
        rootEl,
      )}
    </>
  );
}
