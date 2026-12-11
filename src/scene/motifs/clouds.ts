// Motif 3: soft clouds. One full-screen pass: cloud banks in four depth layers, drifting slowly.
import { Camera, Scene, type WebGLRenderer } from 'three';
import { oklch } from '../color';
import { applyPalette, commonUniforms, fullscreenMesh, updateCommon, withCommon } from '../fullscreen';
import body from '../shaders/clouds.frag.glsl?raw';
import type { Motif, MotifContext, MotifInput, Palette } from '../types';

// The sky over the text stays at 94% L or more (light) and 25% L or less (dark).
const palettes: { light: Palette; dark: Palette } = {
  light: {
    skyTop: oklch(0.965, 0.022, 230),
    skyLow: oklch(0.955, 0.025, 45),
    glow: oklch(0.955, 0.04, 60),
    sun: oklch(0.985, 0.03, 85),
    lit: oklch(0.985, 0.012, 80),
    shade: oklch(0.8, 0.04, 285),
    night: [0],
  },
  dark: {
    skyTop: oklch(0.18, 0.035, 268),
    skyLow: oklch(0.235, 0.04, 285),
    glow: oklch(0.33, 0.045, 275),
    sun: oklch(0.93, 0.018, 250),
    lit: oklch(0.42, 0.035, 255),
    shade: oklch(0.21, 0.035, 272),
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
    uLit: { value: [0, 0, 0] },
    uShade: { value: [0, 0, 0] },
    uNight: { value: 0 },
  };
  let renderer: WebGLRenderer | null = null;
  let mesh: ReturnType<typeof fullscreenMesh> | null = null;

  return {
    id: 'clouds',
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
    },

    dispose() {
      mesh?.geometry.dispose();
      mesh?.material.dispose();
    },
  };
}
