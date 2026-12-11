// Motif 4: calm water. One full-screen pass: a low-angle lake with small waves and the sky
// reflected in it. A tap or click on the water starts a ripple (ring buffer of up to 8).
import { Camera, Scene, Vector4, type WebGLRenderer } from 'three';
import { oklch } from '../color';
import { applyPalette, commonUniforms, fullscreenMesh, layoutOf, portTop, updateCommon, withCommon } from '../fullscreen';
import body from '../shaders/water.frag.glsl?raw';
import { MAX_TAPS, type Motif, type MotifContext, type MotifInput, type Palette } from '../types';

const CAM_H = 0.06; // same as in water.frag.glsl
const RIPPLE_S = 6;
const LANDSCAPE_HORIZON = 0.3;

// The sky over the text stays at 94% L or more (light) and 25% L or less (dark).
const palettes: { light: Palette; dark: Palette } = {
  light: {
    skyTop: oklch(0.965, 0.022, 225),
    skyLow: oklch(0.955, 0.03, 60),
    glow: oklch(0.95, 0.045, 60),
    sun: oklch(0.985, 0.03, 85),
    hill: oklch(0.85, 0.03, 245),
    water: oklch(0.72, 0.06, 230),
    night: [0],
  },
  dark: {
    skyTop: oklch(0.18, 0.035, 268),
    skyLow: oklch(0.24, 0.045, 292),
    glow: oklch(0.33, 0.045, 278),
    sun: oklch(0.93, 0.018, 250),
    hill: oklch(0.27, 0.035, 270),
    water: oklch(0.14, 0.03, 262),
    night: [1],
  },
};

export function createMotif(): Motif {
  const uniforms = {
    ...commonUniforms(),
    uSkyTop: { value: [0, 0, 0] },
    uSkyLow: { value: [0, 0, 0] },
    uGlow: { value: [0, 0, 0] },
    uSun: { value: [0, 0, 0] },
    uHill: { value: [0, 0, 0] },
    uWater: { value: [0, 0, 0] },
    uNight: { value: 0 },
    uHorizon: { value: LANDSCAPE_HORIZON },
    uTaps: { value: Array.from({ length: MAX_TAPS }, () => new Vector4()) },
  };
  let renderer: WebGLRenderer | null = null;
  let mesh: ReturnType<typeof fullscreenMesh> | null = null;

  return {
    id: 'water',
    palettes,
    renderScale: 0.66,
    maxDpr: 1.5,

    create(ctx: MotifContext) {
      renderer = ctx.renderer;
      uniforms.uSeed.value = ctx.rng() * 100;
      mesh = fullscreenMesh(withCommon(body), uniforms);
      const scene = new Scene();
      scene.add(mesh);
      return { scene, camera: new Camera() };
    },

    setTheme(p: Palette) {
      applyPalette(uniforms, p);
    },

    update(t: number, _dt: number, input: MotifInput) {
      updateCommon(uniforms, renderer, t, input);
      const layout = layoutOf(input.aspect);
      const horizon = LANDSCAPE_HORIZON + (portTop(input.calm.y) - LANDSCAPE_HORIZON) * layout;
      uniforms.uHorizon.value = horizon;

      // Taps on the water become ripples on the water plane.
      const slots = uniforms.uTaps.value;
      for (const s of slots) s.set(0, 0, 0, 0);
      let n = 0;
      for (const tap of input.taps) {
        const age = t - tap.t;
        const dy = horizon - tap.y;
        if (age < 0 || age > RIPPLE_S || dy < 0.01 || n >= slots.length) continue;
        const z = CAM_H / dy;
        slots[n++]!.set((tap.x - 0.5) * input.aspect * z, z, age, 1 - age / RIPPLE_S);
      }
    },

    dispose() {
      mesh?.geometry.dispose();
      mesh?.material.dispose();
    },
  };
}
