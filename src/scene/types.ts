import type { Camera, Scene } from 'three';

/** sRGB colours (0 to 1) and scalars, keyed by uniform name. The core eases between two palettes. */
export type Palette = Record<string, number[]>;

export interface MotifInput {
  /** Damped pointer position, -1 to 1 on each axis. 0 on touch screens. */
  pointer: { x: number; y: number };
  aspect: number;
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

export interface Motif {
  id: string;
  palettes: { light: Palette; dark: Palette };
  /** Fraction of the CSS size to render at (default 0.66). */
  renderScale?: number;
  /** Cap for the device pixel ratio (default 1.5). */
  maxDpr?: number;
  /** Render scale after the adaptive tier drops it on slow devices (default 0.5). */
  lowScale?: number;
  create(ctx: { seed: number }): { scene: Scene; camera: Camera };
  setTheme(palette: Palette): void;
  update(t: number, dt: number, input: MotifInput): void;
  dispose(): void;
}

export interface SceneHandle {
  dispose(): void;
}

export interface StartOptions {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  motif: Motif;
  seed?: number;
  startTime?: number;
}
