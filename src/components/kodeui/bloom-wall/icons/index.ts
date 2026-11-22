/*
 * The 16 Bloom Wall icons, in the order the wall picks them.
 * Family: 0 = line art, 1 = pattern, 2 = solid (the wall uses it to pick which tiles linger).
 */
import { iconsA } from './icons-a';
import { iconsB } from './icons-b';
import type { IconDraw } from './types';

export type { IconDraw } from './types';

export const ICON_KINDS = [
  'daisy', 'tree_rings', 'fireflies', 'nautilus',
  'dandelion', 'wave', 'honeycomb', 'clover',
  'sun', 'rain', 'crystal', 'moon',
  'pinecone', 'ripples', 'mushroom', 'leaf',
] as const;
export type IconKind = (typeof ICON_KINDS)[number];

export const ICON_FAMILY: Record<IconKind, 0 | 1 | 2> = {
  daisy: 0, fireflies: 0, dandelion: 0, clover: 0, sun: 0, crystal: 0,
  tree_rings: 1, nautilus: 1, wave: 1, honeycomb: 1, rain: 1, pinecone: 1, ripples: 1, leaf: 1,
  moon: 2, mushroom: 2,
};

export const ICONS: Record<IconKind, IconDraw> = { ...iconsA, ...iconsB };
