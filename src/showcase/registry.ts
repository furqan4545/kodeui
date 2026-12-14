import type { ComponentType } from 'react';

/** What every file in src/demos must export. */
export interface DemoModule {
  default: ComponentType;
  /** A short, copyable example of using the component in an app. */
  usage: string;
  /** Source files a user copies into their project (paths from the repo root). */
  files: string[];
}

export interface Entry {
  id: string;
  name: string;
  group: string;
  blurb: string;
  /** 'study' = motion rebuilt from the study page, 'kit' = new for KodeUI */
  kind: 'study' | 'kit' | 'doc';
  load: () => Promise<DemoModule>;
}

export const GROUPS = ['Start', 'Backgrounds', 'Cards and inputs', 'Text', 'Voice'] as const;

export const ENTRIES: Entry[] = [
  { id: 'install', name: 'Install', group: 'Start', kind: 'doc',
    blurb: 'Set it up in Claude Code, in the Claude app, or copy components by hand.',
    load: () => import('../demos/InstallDemo') },
  { id: 'showcase', name: 'Showcase', group: 'Start', kind: 'kit',
    blurb: 'An example app built from the kit. Hover the chip above the title.',
    load: () => import('../demos/ShowcaseDemo') },

  { id: 'bloom-wall', name: 'Bloom Wall', group: 'Backgrounds', kind: 'study',
    blurb: 'A wall of glowing nature tiles grows out of a button on hover, breathes while you stay, and folds back when you leave.',
    load: () => import('../demos/BloomWallDemo') },
  { id: 'ring-reveal', name: 'Ring Reveal', group: 'Backgrounds', kind: 'study',
    blurb: 'A soft ring grows out of any element and darkens the page behind it. Leave, and it falls back in.',
    load: () => import('../demos/RingRevealDemo') },
  { id: 'glass-reveal', name: 'Glass Reveal', group: 'Backgrounds', kind: 'study',
    blurb: 'Panels turn to frosted glass one after another while something glows behind them.',
    load: () => import('../demos/GlassRevealDemo') },

  { id: 'glow-card', name: 'Glow Card', group: 'Cards and inputs', kind: 'study',
    blurb: 'A card with a slow spinning light around its border and a soft glow behind it. It spins faster on hover.',
    load: () => import('../demos/GlowCardDemo') },
  { id: 'aurora-input', name: 'Aurora Input', group: 'Cards and inputs', kind: 'study',
    blurb: 'A prompt box with an aurora light on its border that moves to a new spot every 3 seconds.',
    load: () => import('../demos/AuroraInputDemo') },
  { id: 'theme-switch', name: 'Theme Switch', group: 'Cards and inputs', kind: 'kit',
    blurb: 'A light and dark switch. The pixel moon breaks apart and lands as a sun, and the page follows the knob as you drag it.',
    load: () => import('../demos/ThemeSwitchDemo') },

  { id: 'launch-chip', name: 'Launch Chip', group: 'Text', kind: 'study',
    blurb: 'An announcement pill: a light wipes across it, tiny icons drift and fade, then it settles into a badge.',
    load: () => import('../demos/LaunchChipDemo') },
  { id: 'rolling-text', name: 'Rolling Text', group: 'Text', kind: 'study',
    blurb: 'Text rolls up to a second line and back, and its pill grows to fit.',
    load: () => import('../demos/RollingTextDemo') },
  { id: 'blur-in-text', name: 'Blur-in Text', group: 'Text', kind: 'study',
    blurb: 'Headline words arrive one by one out of a blur.',
    load: () => import('../demos/BlurInTextDemo') },

  { id: 'voice-input', name: 'Voice Input', group: 'Voice', kind: 'study',
    blurb: 'Click the mic: a glow rises with your voice, sweeps while it finishes, then leaves a voice note.',
    load: () => import('../demos/VoiceInputDemo') },
  { id: 'voice-note', name: 'Voice Note', group: 'Voice', kind: 'study',
    blurb: 'A playable voice note pill with moving bars, its length, Save and remove.',
    load: () => import('../demos/VoiceNoteDemo') },
  { id: 'live-transcript', name: 'useLiveTranscript', group: 'Voice', kind: 'study',
    blurb: 'A hook that turns speech into text while you talk.',
    load: () => import('../demos/LiveTranscriptDemo') },
];

/** Hidden pages for building and checking (not in the sidebar). */
export const DEV_ENTRIES: Entry[] = [
  { id: 'dev-icons', name: 'Icon sheet', group: 'Dev', kind: 'kit',
    blurb: 'The 16 Bloom Wall icons, asleep and awake, at three sizes.',
    load: () => import('../demos/IconSheetDemo') },
];
