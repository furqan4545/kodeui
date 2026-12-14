/**
 * The rolling schedule as Web Animations keyframes. No React, no DOM reads: give it the
 * measured width of each item and the cycle length, get back keyframes for the window
 * (its width follows the line on show) and for the track (moves up one line at a time).
 *
 * Two items is the reference cycle (8 s by default):
 *   longer second line:  hold 2 s, widen 0.5 s, roll up 1 s, hold 3 s, roll up 1 s, narrow 0.5 s
 *   shorter second line: hold 2 s, roll up 1 s, narrow 0.6 s, hold 2.4 s, widen 0.6 s, roll up 1 s, hold 0.4 s
 * The track holds the first line again at the end, so a loop starts again without a jump.
 * Three or more items repeat the same moves, one item every half cycle.
 */

/** The ease of every move. */
export const ROLL_EASE = 'cubic-bezier(.65,0,.35,1)';
/** Seconds for one full cycle with two items. */
export const ROLL_CYCLE = 8;

export interface RollPlan {
  /** Length of one iteration in ms. */
  duration: number;
  /** Keyframes for the window: padding-right grows it, a negative margin-right shrinks it. */
  window: Keyframe[];
  /** Keyframes for the track: translateY in whole lines. */
  track: Keyframe[];
}

type Stop = [offset: number, value: number];

const px = (n: number) => `${n}px`;
const lines = (n: number) => `translateY(${n === 0 ? 0 : n * 100}%)`;

function frames(stops: Stop[], toFrame: (v: number) => Keyframe): Keyframe[] {
  return stops.map(([offset, v]) => ({ offset, easing: ROLL_EASE, ...toFrame(v) }));
}

/**
 * @param widths  offsetWidth of each item, first item first (the window's natural width is widths[0])
 * @param cycle   seconds for one cycle of two items
 */
export function planRoll(widths: number[], cycle = ROLL_CYCLE): RollPlan {
  const n = widths.length;
  if (n < 2) {
    return { duration: Math.max(1, cycle * 1000), window: [{ paddingRight: '0px' }, { paddingRight: '0px' }], track: [{ transform: lines(0) }, { transform: lines(0) }] };
  }
  if (n === 2) return planPair(widths[1]! - widths[0]!, cycle);
  return planMany(widths, cycle);
}

/** The reference cycle: two lines, first / second / first again. */
function planPair(delta: number, cycle: number): RollPlan {
  const duration = cycle * 1000;
  if (delta >= 0) {
    return {
      duration,
      window: frames([[0, 0], [0.25, 0], [0.3125, delta], [0.9375, delta], [1, 0]], (v) => ({ paddingRight: px(v) })),
      track: frames([[0, 0], [0.3125, 0], [0.4375, -1], [0.8125, -1], [0.9375, -2], [1, -2]], (v) => ({ transform: lines(v) })),
    };
  }
  return {
    duration,
    window: frames([[0, 0], [0.375, 0], [0.45, delta], [0.75, delta], [0.825, 0], [1, 0]], (v) => ({ marginRight: px(v) })),
    track: frames([[0, 0], [0.25, 0], [0.375, -1], [0.825, -1], [0.95, -2], [1, -2]], (v) => ({ transform: lines(v) })),
  };
}

/** Three or more lines: each step gets half a cycle, with the same moves as the first step of a pair. */
function planMany(widths: number[], cycle: number): RollPlan {
  const n = widths.length;
  const unit = cycle / 8;            // 1 s at the default cycle
  const total = (cycle / 2) * n;     // seconds per iteration
  const off = (i: number) => (i % n === 0 ? 0 : widths[i]! - widths[0]!);
  const win: Array<[number, number]> = [[0, 0]];
  const trk: Array<[number, number]> = [[0, 0]];
  for (let k = 0; k < n; k++) {
    const start = k * (cycle / 2) + 2 * unit;
    const from = off(k);
    const to = off(k + 1);
    if (to >= from) {
      win.push([start, from], [start + 0.5 * unit, to]);
      trk.push([start + 0.5 * unit, -k], [start + 1.5 * unit, -(k + 1)]);
    } else {
      trk.push([start, -k], [start + unit, -(k + 1)]);
      win.push([start + unit, from], [start + 1.6 * unit, to]);
    }
  }
  win.push([total, 0]);
  trk.push([total, -n]);
  const toStops = (list: Array<[number, number]>): Stop[] => list.map(([t, v]) => [Math.min(1, Math.max(0, t / total)), v]);
  return {
    duration: total * 1000,
    window: frames(toStops(win), (v) => ({ paddingRight: px(Math.max(0, v)), marginRight: px(Math.min(0, v)) })),
    track: frames(toStops(trk), (v) => ({ transform: lines(v) })),
  };
}
