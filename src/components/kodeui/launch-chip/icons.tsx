import type { ReactNode } from 'react';

/*
 * The eight tiny night-garden icons that drift across the chip during its splash.
 * Drawn on a 24 x 24 grid with thin glowing lines, in the KodeUI nature lights.
 * Order matters: each one sits in a slot with its own motion (see SLOTS in LaunchChip.tsx).
 */

const ring = (count: number, r1: number, r2: number) => {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    const c = Math.cos(a), s = Math.sin(a);
    d += `M${(12 + c * r1).toFixed(2)} ${(12 + s * r1).toFixed(2)}L${(12 + c * r2).toFixed(2)} ${(12 + s * r2).toFixed(2)}`;
  }
  return d;
};
const dots = (count: number, r: number) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    return [Number((12 + Math.cos(a) * r).toFixed(2)), Number((12 + Math.sin(a) * r).toFixed(2))] as const;
  });

const DANDELION_STALKS = ring(12, 3.3, 8.1);
const DANDELION_SEEDS = dots(12, 9.1);

/** 1. A firefly on a dotted loop (orbits). */
const Firefly = (
  <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="12" cy="12.4" rx="9.6" ry="4.4" transform="rotate(-22 12 12.4)" stroke="#3cd6c4" strokeWidth="1" strokeOpacity=".72" strokeDasharray="1.4 2.2" />
    <path d="M14.5 10.6c-1-2.3-.4-4.3 1.2-4.7 1.3.9 1.1 3-1.2 4.7Z" stroke="#f4ffd6" strokeWidth=".9" strokeOpacity=".85" />
    <path d="M15.3 11.3c1.9-1.5 3.9-1.4 4.6 0-.8 1.3-2.7 1.4-4.6 0Z" stroke="#f4ffd6" strokeWidth=".9" strokeOpacity=".78" />
    <circle cx="14.3" cy="12.7" r="2.1" fill="#e6f36a" />
    <circle cx="6.2" cy="15.7" r="1.1" fill="#e6f36a" fillOpacity=".82" />
    <circle cx="20" cy="7.6" r=".75" fill="#e6f36a" fillOpacity=".7" />
  </svg>
);

/** 2. A five-petal night flower (spins). */
const Flower = (
  <svg viewBox="0 0 24 24" fill="#ff8fc8" fillOpacity=".16" stroke="#ff8fc8" strokeWidth="1.05">
    {[0, 72, 144, 216, 288].map((a) => (
      <ellipse key={a} cx="12" cy="7.1" rx="2.7" ry="4.2" transform={`rotate(${a} 12 12)`} strokeOpacity=".92" />
    ))}
    <circle cx="12" cy="12" r="1.9" fill="#ffe58a" fillOpacity=".95" stroke="none" />
  </svg>
);

/** 3. A falling leaf with its veins (floats). */
const LEAF = 'M4.8 19.2C4.6 10.6 10.2 4.8 19.4 4.6c.2 9.2-5.6 14.8-14.6 14.6Z';
const Leaf = (
  <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={LEAF} fill="#ffc14d" fillOpacity=".3" />
    <path d={LEAF} stroke="#ffc14d" strokeWidth="1.3" strokeOpacity=".96" />
    <path d="M3.4 20.6 16.2 7.8M8.6 15.4V12M8.6 15.4H12M11.8 12.2V9.4M11.8 12.2h2.9" stroke="#ffe2a3" strokeWidth=".9" strokeOpacity=".8" />
  </svg>
);

/** 4. A raindrop with a glint (pulses). */
const Raindrop = (
  <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3.4c2.9 3.7 5.4 7 5.4 10.1a5.4 5.4 0 0 1-10.8 0c0-3.1 2.5-6.4 5.4-10.1Z" fill="#4da8ff" fillOpacity=".28" stroke="#8fcbff" strokeWidth="1.7" strokeOpacity=".94" />
    <path d="M9.4 14a2.7 2.7 0 0 0 2 2.5" stroke="#eaf6ff" strokeWidth="1.15" strokeOpacity=".92" />
  </svg>
);

/** 5. A fern frond still curled up (spins). */
const FernCurl = (
  <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 12a1.4 1.4 0 0 1 2.8 0 2.6 2.6 0 0 1-5.2 0 4 4 0 0 1 8 0 5.3 5.3 0 0 1-5.3 5.3c-1.7 0-3.4 1.4-4.4 3.6" stroke="#0f7d45" strokeWidth="1.45" strokeOpacity=".96" />
    <path d="M18.6 9.2l1.6-1M16 6.9l.7-1.8M12.4 6.4l-.3-1.9M8.9 8.3 7.5 7M7.2 11.9l-1.9-.2" stroke="#1c9e56" strokeWidth="1.15" strokeOpacity=".95" />
  </svg>
);

/** 6. A dandelion clock, seeds ready to go (spins). */
const Dandelion = (
  <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round">
    <path d={DANDELION_STALKS} stroke="#ffe58a" strokeWidth=".85" strokeOpacity=".86" />
    {DANDELION_SEEDS.map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={i % 2 ? 0.75 : 0.95} fill="#fff3b8" fillOpacity=".92" />
    ))}
    <circle cx="12" cy="12" r="2.1" fill="#ffc14d" fillOpacity=".32" stroke="#ffc14d" strokeWidth="1.2" strokeOpacity=".96" />
  </svg>
);

/** 7. A glowing mushroom (pulses). */
const Mushroom = (
  <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.4 13.4C3.4 7.9 7.2 4.2 12 4.2s8.6 3.7 8.6 9.2Z" fill="#9d8bf7" fillOpacity=".42" stroke="#7d68ee" strokeWidth="1.3" strokeOpacity=".96" />
    <path d="M9.7 13.4c-.1 2.6-.5 4.9-1.1 6.6h6.8c-.6-1.7-1-4-1.1-6.6" stroke="#8f7cf2" strokeWidth="1.1" strokeOpacity=".9" />
    <circle cx="8.4" cy="9.6" r="1.15" fill="#ff8fc8" />
    <circle cx="12.6" cy="7.2" r="1" fill="#ff8fc8" fillOpacity=".9" />
    <circle cx="16" cy="10.4" r="1.25" fill="#ff8fc8" fillOpacity=".95" />
  </svg>
);

/** 8. A crescent moon with a star (floats). */
const Moon = (
  <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.68 4.11A8 8 0 1 0 19.68 14.24 6.8 6.8 0 0 1 10.68 4.11Z" fill="#4da8ff" fillOpacity=".3" stroke="#2f86e0" strokeWidth="1.35" strokeOpacity=".95" />
    <path d="M18.4 2.6l.55 1.55 1.55.55-1.55.55-.55 1.55-.55-1.55-1.55-.55 1.55-.55Z" fill="#ffc14d" />
    <circle cx="21" cy="9.6" r=".7" fill="#ffc14d" fillOpacity=".8" />
  </svg>
);

/** The default set, in slot order. */
export const NATURE_ICONS: readonly ReactNode[] = [Firefly, Flower, Leaf, Raindrop, FernCurl, Dandelion, Mushroom, Moon];

/** Glow colour behind each default icon, in slot order. */
export const NATURE_GLOWS: readonly string[] = [
  'rgba(230, 243, 106, .55)', // firefly
  'rgba(255, 143, 200, .52)', // bloom
  'rgba(255, 107, 107, .5)',  // coral
  'rgba(77, 168, 255, .5)',   // lagoon
  'rgba(94, 224, 138, .5)',   // fern
  'rgba(255, 193, 77, .5)',   // amber
  'rgba(157, 139, 247, .52)', // aurora
  'rgba(60, 214, 196, .55)',  // sea glass
];
