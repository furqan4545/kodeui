import type { Tint } from '../paint';

/**
 * One Bloom Wall icon. Draw around (0, 0) inside radius `r`.
 * `time` is seconds with the tile's own phase already added.
 * `k` is the shimmer, 0..1. `t` is the palette tinted by how awake the tile is.
 */
export type IconDraw = (ctx: CanvasRenderingContext2D, r: number, time: number, k: number, t: Tint) => void;
