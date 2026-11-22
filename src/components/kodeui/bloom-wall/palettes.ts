/*
 * The six Bloom Wall palettes: lights you find in nature at night.
 * Each tile gets one, never the same as its neighbour.
 */
export type RGB = [number, number, number];

export interface Palette {
  id: string;
  name: string;
  /** main line / fill colour */
  primary: string;
  /** the colour the ramp runs to */
  secondary: string;
  /** small details */
  accent: string;
  /** the halo and outline glow */
  glow: string;
}

export const NATURE_PALETTES: readonly Palette[] = [
  { id: 'firefly', name: 'Firefly', primary: '#e4f56a', secondary: '#7df09a', accent: '#ffb547', glow: '#dcf266' },
  { id: 'plankton', name: 'Plankton', primary: '#4df0e0', secondary: '#3a8dff', accent: '#7a86ff', glow: '#48e6e0' },
  { id: 'aurora', name: 'Aurora', primary: '#6bffb0', secondary: '#9b87f5', accent: '#4dd8ff', glow: '#66f7ae' },
  { id: 'coral-reef', name: 'Coral reef', primary: '#ff6b6b', secondary: '#ffb48a', accent: '#ff5fa2', glow: '#ff7a72' },
  { id: 'foxfire', name: 'Foxfire', primary: '#a6ff5c', secondary: '#33ddbf', accent: '#e8ff7a', glow: '#9ef95a' },
  { id: 'dusk-bloom', name: 'Dusk bloom', primary: '#ff8fc8', secondary: '#ffd27a', accent: '#8f7bff', glow: '#ff96c6' },
];

/** What a sleeping tile fades to: a moss grey. */
export const SLEEP_GREY: Palette = {
  id: 'moss-grey', name: 'Moss grey', primary: '#d2d6d3', secondary: '#9aa09c', accent: '#5c625e', glow: '#bac0bc',
};
