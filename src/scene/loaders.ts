// Motif modules, each its own chunk, loaded only when chosen.
// Loaded only when animation is enabled.
import type { Motif } from './types';

export interface MotifEntry {
  load: () => Promise<{ createMotif: () => Motif }>;
  /** Thin geometry (the meadow) needs MSAA. Full-screen shaders do not. */
  antialias?: boolean;
}

export const MOTIFS: Record<string, MotifEntry> = {
  dawn: { load: () => import('./motifs/dawn') },
  meadow: { load: () => import('./motifs/meadow'), antialias: true },
  clouds: { load: () => import('./motifs/clouds') },
  water: { load: () => import('./motifs/water') },
};
