// Motif 1: Himalayan dawn (default). One full-screen triangle with a fragment shader.
import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  GLSL3,
  Mesh,
  RawShaderMaterial,
  Scene,
  Vector2,
  Vector4,
  type WebGLRenderer,
} from 'three';
import { oklch } from '../color';
import fragmentShader from '../shaders/dawn.frag.glsl?raw';
import vertexShader from '../shaders/fullscreen.vert.glsl?raw';
import type { Motif, MotifContext, MotifInput, Palette } from '../types';

const BIRDS = 5;
const FLIGHT_S = 26;

// Palettes in OKLCH. Light: a pale dawn. Dark: dusk indigo with a moon.
// The sky over the text stays at 94% L or more (light) and 25% L or less (dark).
const palettes: { light: Palette; dark: Palette } = {
  light: {
    skyTop: oklch(0.965, 0.02, 235),
    skyLow: oklch(0.955, 0.028, 65),
    glow: oklch(0.95, 0.045, 60),
    sun: oklch(0.985, 0.03, 85),
    far: oklch(0.88, 0.028, 265),
    near: oklch(0.72, 0.04, 255),
    mist: oklch(0.95, 0.012, 240),
    bird: oklch(0.45, 0.03, 262),
    night: [0],
  },
  dark: {
    skyTop: oklch(0.185, 0.035, 275),
    skyLow: oklch(0.245, 0.045, 300),
    glow: oklch(0.34, 0.045, 280),
    sun: oklch(0.93, 0.018, 250),
    far: oklch(0.3, 0.035, 272),
    near: oklch(0.165, 0.03, 268),
    mist: oklch(0.25, 0.03, 280),
    bird: oklch(0.13, 0.025, 270),
    night: [1],
  },
};

interface Flock {
  start: number;
  birds: { dx: number; dy: number; size: number; speed: number; phase: number }[];
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createMotif(): Motif {
  let material: RawShaderMaterial | null = null;
  let geometry: BufferGeometry | null = null;
  let rng: () => number = Math.random;
  let renderer: WebGLRenderer | null = null;
  const size = new Vector2();
  const flocks: Flock[] = [];

  const uniforms = {
    uRes: { value: [1, 1] },
    uTime: { value: 0 },
    uSeed: { value: 0 },
    uParallax: { value: [0, 0] },
    uLayout: { value: 0 },
    uCalm: { value: [0.6, 0.3] },
    uSkyTop: { value: [0, 0, 0] },
    uSkyLow: { value: [0, 0, 0] },
    uGlow: { value: [0, 0, 0] },
    uSun: { value: [0, 0, 0] },
    uFar: { value: [0, 0, 0] },
    uNear: { value: [0, 0, 0] },
    uMist: { value: [0, 0, 0] },
    uBird: { value: [0, 0, 0] },
    uNight: { value: 0 },
    uBirds: { value: Array.from({ length: BIRDS }, () => new Vector4()) },
    uBirdAlpha: { value: new Array<number>(BIRDS).fill(0) },
  };

  // Seeded flock schedule. The first flock is already in flight at t = 0.
  const flockAt = (t: number): Flock | undefined => {
    while (!flocks.length || flocks[flocks.length - 1]!.start < t) {
      const prev = flocks[flocks.length - 1];
      const start = prev ? prev.start + FLIGHT_S + 12 + rng() * 22 : -9;
      const n = 3 + Math.floor(rng() * 3);
      flocks.push({
        start,
        // A loose V: each bird trails the leader, alternating sides.
        birds: Array.from({ length: n }, (_, i) => ({
          dx: -Math.ceil(i / 2) * (0.03 + rng() * 0.01),
          dy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (0.012 + rng() * 0.008),
          size: 0.011 + rng() * 0.004,
          speed: 7 + rng() * 2.5,
          phase: rng() * 6.28,
        })),
      });
    }
    return flocks.find((f) => t >= f.start && t < f.start + FLIGHT_S);
  };

  return {
    id: 'dawn',
    palettes,
    renderScale: 0.66,
    maxDpr: 1.5,

    create(ctx: MotifContext) {
      rng = ctx.rng;
      renderer = ctx.renderer;
      uniforms.uSeed.value = rng() * 100;
      geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      material = new RawShaderMaterial({
        glslVersion: GLSL3,
        vertexShader,
        fragmentShader,
        uniforms,
        depthTest: false,
        depthWrite: false,
      });
      const mesh = new Mesh(geometry, material);
      mesh.frustumCulled = false;
      const scene = new Scene();
      scene.add(mesh);
      return { scene, camera: new Camera() };
    },

    setTheme(p: Palette) {
      const u = uniforms as unknown as Record<string, { value: unknown }>;
      for (const [key, v] of Object.entries(p)) {
        const name = `u${key[0]!.toUpperCase()}${key.slice(1)}`;
        const uniform = u[name];
        if (!uniform) continue;
        uniform.value = v.length === 1 ? v[0] : v;
      }
    },

    update(t: number, _dt: number, input: MotifInput) {
      if (renderer) {
        renderer.getDrawingBufferSize(size);
        uniforms.uRes.value = [size.x, size.y];
      }
      uniforms.uTime.value = t;
      uniforms.uLayout.value = 1 - smooth(0.85, 1.15, input.aspect);
      uniforms.uCalm.value = [input.calm.x, input.calm.y];
      uniforms.uParallax.value = [
        (-input.pointer.x * input.parallaxPx) / Math.max(1, input.width),
        (input.pointer.y * input.parallaxPx * 0.5) / Math.max(1, input.height),
      ];

      // Birds.
      const portrait = uniforms.uLayout.value > 0.5;
      const flock = flockAt(t);
      const alpha = uniforms.uBirdAlpha.value;
      alpha.fill(0);
      if (flock) {
        const p = (t - flock.start) / FLIGHT_S;
        const fade = smooth(0, 0.12, p) * (1 - smooth(0.88, 1, p));
        // Same as portTop in the shader.
        const portTop = Math.min(0.32, Math.max(0.18, input.calm.y - 0.03));
        const x0 = portrait ? 1.1 : input.calm.x + 0.08;
        const x1 = portrait ? -0.1 : 1.1;
        const y0 = portrait ? portTop - 0.04 : 0.62;
        const y1 = portrait ? portTop - 0.015 : 0.72;
        const x = x0 + (x1 - x0) * p;
        const y = y0 + (y1 - y0) * p + Math.sin(p * 6) * 0.008;
        flock.birds.forEach((b, i) => {
          const glide = Math.sin(t * 0.7 + b.phase) > 0.55;
          uniforms.uBirds.value[i]!.set(
            // Spacing in screen units: wider in uv on narrow screens.
            x + (b.dx * (portrait ? -1 : 1)) / Math.min(1, input.aspect),
            y + b.dy,
            b.size,
            glide ? 0.9 : t * b.speed + b.phase,
          );
          alpha[i] = fade;
        });
      }
    },

    dispose() {
      geometry?.dispose();
      material?.dispose();
    },
  };
}
