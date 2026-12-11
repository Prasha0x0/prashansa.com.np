// Helpers shared by the motifs: a full-screen triangle, palette uniforms and the common
// per-frame uniforms (size, time, layout, calm area, parallax).
import {
  BufferAttribute,
  BufferGeometry,
  GLSL3,
  Mesh,
  RawShaderMaterial,
  Vector2,
  type IUniform,
  type WebGLRenderer,
} from 'three';
import common from './shaders/common.glsl?raw';
import vertexShader from './shaders/fullscreen.vert.glsl?raw';
import type { MotifInput, Palette } from './types';

export type Uniforms = Record<string, IUniform>;

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 0 on landscape screens, 1 on portrait screens, smooth in between. Same as in the shaders. */
export const layoutOf = (aspect: number) => 1 - smooth(0.85, 1.15, aspect);

/** Top of the land on portrait screens, in uv. Same as horizonY() in common.glsl. */
export const portTop = (calmY: number) => Math.min(0.32, Math.max(0.18, calmY - 0.03));

/** Fragment shader source with the shared helpers in front. */
export const withCommon = (body: string) => `precision highp float;\n${common}\n${body}`;

/** The common uniforms every full-screen motif shader declares. */
export function commonUniforms() {
  return {
    uRes: { value: [1, 1] },
    uTime: { value: 0 },
    uSeed: { value: 0 },
    uParallax: { value: [0, 0] },
    uLayout: { value: 0 },
    uCalm: { value: [0.6, 0.3] },
  };
}

const size = new Vector2();

export function updateCommon(u: Uniforms, renderer: WebGLRenderer | null, t: number, input: MotifInput): void {
  if (renderer) {
    renderer.getDrawingBufferSize(size);
    u.uRes!.value = [size.x, size.y];
  }
  u.uTime!.value = t;
  u.uLayout!.value = layoutOf(input.aspect);
  u.uCalm!.value = [input.calm.x, input.calm.y];
  u.uParallax!.value = [
    (-input.pointer.x * input.parallaxPx) / Math.max(1, input.width),
    (input.pointer.y * input.parallaxPx * 0.5) / Math.max(1, input.height),
  ];
}

/** Sets uniform uFooBar from palette key fooBar. One-element entries become scalars. */
export function applyPalette(u: Uniforms, p: Palette): void {
  for (const [key, v] of Object.entries(p)) {
    const uniform = u[`u${key[0]!.toUpperCase()}${key.slice(1)}`];
    if (uniform) uniform.value = v.length === 1 ? v[0] : v;
  }
}

/** One triangle that covers the screen, with a raw GLSL 3 shader. */
export function fullscreenMesh(fragmentShader: string, uniforms: Uniforms): Mesh<BufferGeometry, RawShaderMaterial> {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const material = new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
