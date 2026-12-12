// Shared transparent effects over a painted landscape.
import {
  BufferAttribute,
  BufferGeometry,
  GLSL3,
  Mesh,
  RawShaderMaterial,
  Camera,
  Scene,
  Vector4,
  type IUniform,
} from 'three';
import common from './shaders/common.glsl?raw';
import vertexShader from './shaders/fullscreen.vert.glsl?raw';
import { MAX_TAPS, type Motif, type Palette } from './types';

export type Uniforms = Record<string, IUniform>;

/** Sets uniform uFooBar from palette key fooBar. One-element entries become scalars. */
export function applyPalette(u: Uniforms, p: Palette): void {
  for (const [key, v] of Object.entries(p)) {
    const uniform = u[`u${key[0]!.toUpperCase()}${key.slice(1)}`];
    if (uniform) uniform.value = v.length === 1 ? v[0] : v;
  }
}

/** One triangle that covers the screen, with a raw GLSL 3 shader. */
function fullscreenMesh(fragmentShader: string, uniforms: Uniforms): Mesh<BufferGeometry, RawShaderMaterial> {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const material = new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

// One triangle over the lower portion of the painting. The static art needs
// neither a WebGL texture upload nor a second network request.
export function overlay(id: 'dawn' | 'clouds' | 'water', fragment: string): Motif {
  const camera = new Camera();
  const scene = new Scene();
  const uniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uAspect: { value: 1 },
    uPortrait: { value: false },
    uSeed: { value: 12.4 },
    uWind: { value: 0 },
    uTaps: { value: Array.from({ length: MAX_TAPS }, () => new Vector4()) },
    uCount: { value: 0 },
  };
  const mesh = fullscreenMesh(`precision highp float;\n${common}\n${fragment}`, uniforms);
  scene.add(mesh);

  return {
    id,
    palettes: { light: { night: [0] }, dark: { night: [1] } },
    renderScale: id === 'water' ? 0.88 : 0.64,
    maxDpr: 1.35,
    create() { return { scene, camera }; },
    setTheme(palette) { applyPalette(uniforms, palette); },
    update(t, _dt, input) {
      const portrait = input.aspect <= 1;
      uniforms.uTime.value = t;
      uniforms.uWind.value = input.pointer.x * 0.09;
      uniforms.uPortrait.value = portrait;
      uniforms.uAspect.value = input.aspect;
      if (id !== 'water') return;

      // Project taps into the lake strip, dropping expired rings from the shader loop.
      const lake = portrait ? 0.16 : 0.29;
      let count = 0;
      for (const tap of input.taps) {
        const age = t - tap.t;
        if (age >= 3 || tap.y > lake) continue;
        uniforms.uTaps.value[count++]!.set(tap.x, tap.y / lake, age, 1 - age / 3);
      }
      uniforms.uCount.value = count;
    },
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
