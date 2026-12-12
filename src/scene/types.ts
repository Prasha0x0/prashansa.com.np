import type { Camera, Scene, WebGLRenderer } from 'three';

/** sRGB colours (0 to 1) and scalars, keyed by uniform name. The core eases between two palettes. */
export type Palette = Record<string, number[]>;

export interface MotifInput {
  /** Damped pointer position, -1 to 1 on each axis. 0 on touch screens. */
  pointer: { x: number; y: number };
  /** Max parallax in CSS pixels. */
  parallaxPx: number;
  /** CSS size of the scene layer. */
  width: number;
  height: number;
  aspect: number;
  /**
   * The calm area for text, in uv (0 to 1, origin bottom left).
   * x: right edge of the text column (landscape). y: bottom edge of the hero text (portrait).
   */
  calm: { x: number; y: number };
  /**
   * Recent taps and clicks (mouse, pen and touch), newest last, at most MAX_TAPS.
   * x and y in uv (origin bottom left), t in scene seconds. For ripples and similar effects.
   */
  taps: readonly Tap[];
}

export interface Tap {
  x: number;
  y: number;
  t: number;
}

export const MAX_TAPS = 8;

export interface MotifContext {
  renderer: WebGLRenderer;
  /** Seeded random generator, 0 to 1. Same seed, same first frame (posters depend on it). */
  rng: () => number;
  seed: number;
  /** True for a poster render: one still frame, no loop. */
  poster: boolean;
}

export interface Motif {
  id: string;
  palettes: { light: Palette; dark: Palette };
  /** Fraction of the CSS size to render at (default 0.66). */
  renderScale?: number;
  /** Cap for the device pixel ratio (default 1.5). */
  maxDpr?: number;
  /** Render scale after the adaptive tier drops it on slow devices (default 0.5). */
  lowScale?: number;
  create(ctx: MotifContext): { scene: Scene; camera: Camera };
  setTheme(palette: Palette): void;
  update(t: number, dt: number, input: MotifInput): void;
  dispose(): void;
}

export interface SceneHandle {
  setPaused(value: boolean): void;
  dispose(): void;
}

export interface PosterOptions {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  motif: Motif;
  theme: 'light' | 'dark';
  width: number;
  height: number;
  calm: { x: number; y: number };
  seed?: number;
  startTime?: number;
}

export interface StartOptions {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  motif: Motif;
  seed?: number;
  /** Fixed start time in seconds. The poster script renders at this time. */
  startTime?: number;
}
