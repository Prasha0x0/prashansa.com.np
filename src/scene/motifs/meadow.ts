// Motif 2: pastel meadow. Instanced grass blades that sway in a wind field under a wide sky,
// a few small flowers, and fireflies at night. The pointer bends nearby blades.
// Thin blades alias at a low render scale, so this motif renders at scale 1, device pixel
// ratio capped at 1, with MSAA (see loaders.ts).
import {
  AdditiveBlending,
  BufferAttribute,
  DoubleSide,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PerspectiveCamera,
  Plane,
  RawShaderMaterial,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { mulberry32, oklch } from '../color';
import { applyPalette, commonUniforms, fullscreenMesh, layoutOf, portTop, updateCommon, withCommon, type Uniforms } from '../fullscreen';
import fireflyFrag from '../shaders/firefly.frag.glsl?raw';
import flowerFrag from '../shaders/flower.frag.glsl?raw';
import grassFrag from '../shaders/grass.frag.glsl?raw';
import grassVert from '../shaders/grass.vert.glsl?raw';
import skyFrag from '../shaders/meadow-sky.frag.glsl?raw';
import spriteVert from '../shaders/sprite.vert.glsl?raw';
import type { Motif, MotifContext, MotifInput, Palette } from '../types';

const FOV = 38;
const EYE = 0.55;
const NEAR_Z = 1.6;
const FAR_Z = 30;
const BLADES_WIDE = 6000;
const BLADES_NARROW = 2000;
const FLOWERS = 70;
const FIREFLIES = 36;
const LANDSCAPE_HORIZON = 0.3;

// The sky over the text stays at 94% L or more (light) and 25% L or less (dark).
const palettes: { light: Palette; dark: Palette } = {
  light: {
    skyTop: oklch(0.965, 0.022, 230),
    skyLow: oklch(0.955, 0.025, 95),
    glow: oklch(0.955, 0.04, 70),
    sun: oklch(0.985, 0.03, 90),
    grassBase: oklch(0.66, 0.06, 155),
    grassTip: oklch(0.87, 0.07, 130),
    grassAlt: oklch(0.85, 0.06, 105),
    flowerA: oklch(0.88, 0.06, 45),
    flowerB: oklch(0.87, 0.06, 300),
    flowerC: oklch(0.95, 0.02, 90),
    flowerCore: oklch(0.88, 0.1, 90),
    firefly: oklch(0.9, 0.1, 110),
    night: [0],
  },
  dark: {
    skyTop: oklch(0.18, 0.035, 268),
    skyLow: oklch(0.24, 0.04, 285),
    glow: oklch(0.33, 0.045, 278),
    sun: oklch(0.93, 0.018, 250),
    grassBase: oklch(0.14, 0.03, 200),
    grassTip: oklch(0.3, 0.045, 170),
    grassAlt: oklch(0.3, 0.035, 230),
    flowerA: oklch(0.42, 0.05, 45),
    flowerB: oklch(0.42, 0.05, 300),
    flowerC: oklch(0.5, 0.02, 250),
    flowerCore: oklch(0.5, 0.06, 90),
    firefly: oklch(0.88, 0.13, 115),
    night: [1],
  },
};

/** A blade: two vertices per row from root to tip, then the tip. */
function bladeGeometry(): InstancedBufferGeometry {
  const rows = 4;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let r = 0; r < rows; r++) {
    const t = r / rows;
    pos.push(-1, t, 0, 1, t, 0);
  }
  pos.push(0, 1, 0);
  for (let r = 0; r < rows - 1; r++) {
    const a = r * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const last = (rows - 1) * 2;
  idx.push(last, last + 1, rows * 2);
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  return g;
}

function quadGeometry(): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

function material(vertexShader: string, fragmentShader: string, uniforms: Uniforms, extra: object = {}): RawShaderMaterial {
  return new RawShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader, uniforms, ...extra });
}

export function createMotif(): Motif {
  // One set of uniform objects, shared by all materials.
  const u: Uniforms = {
    ...commonUniforms(),
    uHorizon: { value: LANDSCAPE_HORIZON },
    uPush: { value: [0, 0, 0] },
    uRipple: { value: [0, 0, 0] },
    uDrift: { value: 0 },
    uNight: { value: 0 },
  };
  for (const key of Object.keys(palettes.light)) u[`u${key[0]!.toUpperCase()}${key.slice(1)}`] ??= { value: [0, 0, 0] };
  const fireflyU: Uniforms = { ...u, uDrift: { value: 1 } };

  let renderer: WebGLRenderer | null = null;
  let seed = 1;
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 60);
  const scene = new Scene();
  const disposables: { dispose(): void }[] = [];
  let blades: InstancedBufferGeometry | null = null;
  let flowers: InstancedBufferGeometry | null = null;
  let fireflies: InstancedBufferGeometry | null = null;
  let wide: boolean | null = null;
  const ray = new Raycaster();
  const ground = new Plane(new Vector3(0, 1, 0), 0);
  const hit = new Vector3();
  const ndc = new Vector2();
  let lastHorizon = -1;

  // Project onto the middle of the visible blades, not their roots.
  ground.constant = -0.2;
  const locate = (x: number, y: number) => {
    ray.setFromCamera(ndc.set(x, y), camera);
    return ray.ray.intersectPlane(ground, hit) && -hit.z < FAR_Z && -hit.z > 0;
  };

  /** Fills the instances for the field of view of a wide or a narrow screen. */
  const build = (isWide: boolean) => {
    if (!blades || !flowers || !fireflies) return;
    wide = isWide;
    const rng = mulberry32(seed);
    const aspect = isWide ? 2.2 : 0.8;
    const halfW = Math.tan(((FOV / 2) * Math.PI) / 180) * aspect * 1.15;
    const place = (bias: number, near = NEAR_Z, far = FAR_Z) => {
      const z = near + (far - near) * rng() ** bias;
      return { x: (rng() * 2 - 1) * z * halfW, z: -z };
    };

    const n = isWide ? BLADES_WIDE : BLADES_NARROW;
    const base = new Float32Array(n * 4);
    const params = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const p = place(2.2);
      base.set([p.x, p.z, 0.22 + rng() * 0.2, 0.03 + rng() * 0.02], i * 4);
      params.set([rng() * Math.PI, (rng() - 0.5) * 0.5, rng(), rng() * 6.28], i * 4);
    }
    blades.setAttribute('aBase', new InstancedBufferAttribute(base, 4));
    blades.setAttribute('aParams', new InstancedBufferAttribute(params, 4));
    blades.instanceCount = n;

    const fp = new Float32Array(FLOWERS * 4);
    const fq = new Float32Array(FLOWERS * 4);
    for (let i = 0; i < FLOWERS; i++) {
      const p = place(1.6, NEAR_Z + 0.4, 14);
      fp.set([p.x, 0.16 + rng() * 0.14, p.z, 0.05 + rng() * 0.03], i * 4);
      fq.set([Math.floor(rng() * 3), rng() * 6.28, 0, 0], i * 4);
    }
    flowers.setAttribute('aPos', new InstancedBufferAttribute(fp, 4));
    flowers.setAttribute('aParams', new InstancedBufferAttribute(fq, 4));
    flowers.instanceCount = FLOWERS;

    const gp = new Float32Array(FIREFLIES * 4);
    const gq = new Float32Array(FIREFLIES * 4);
    for (let i = 0; i < FIREFLIES; i++) {
      const p = place(1.4, NEAR_Z + 0.5, 10);
      // Below eye height, so they stay under the horizon and away from the text.
      gp.set([p.x, 0.2 + rng() * 0.18, p.z, 0.05 + rng() * 0.03], i * 4);
      gq.set([rng() * 2, rng() * 6.28, 0, 0], i * 4);
    }
    fireflies.setAttribute('aPos', new InstancedBufferAttribute(gp, 4));
    fireflies.setAttribute('aParams', new InstancedBufferAttribute(gq, 4));
    fireflies.instanceCount = FIREFLIES;
  };

  return {
    id: 'meadow',
    palettes,
    renderScale: 1,
    maxDpr: 1,
    lowScale: 0.75,

    create(ctx: MotifContext) {
      renderer = ctx.renderer;
      seed = Math.floor(ctx.rng() * 2 ** 31);
      u.uSeed!.value = ctx.rng() * 100;

      const sky = fullscreenMesh(withCommon(skyFrag), u);
      sky.renderOrder = -1;
      scene.add(sky);
      disposables.push(sky.geometry, sky.material);

      blades = bladeGeometry();
      const grassMat = material(grassVert, withCommon(grassFrag), u, { side: DoubleSide });
      const grass = new Mesh(blades, grassMat);
      grass.frustumCulled = false;
      scene.add(grass);

      flowers = quadGeometry();
      const flowerMat = material(spriteVert, withCommon(flowerFrag), u);
      const flowerMesh = new Mesh(flowers, flowerMat);
      flowerMesh.frustumCulled = false;
      flowerMesh.renderOrder = 1;
      scene.add(flowerMesh);

      fireflies = quadGeometry();
      const fireflyMat = material(spriteVert, fireflyFrag, fireflyU, {
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      });
      const fireflyMesh = new Mesh(fireflies, fireflyMat);
      fireflyMesh.frustumCulled = false;
      fireflyMesh.renderOrder = 2;
      scene.add(fireflyMesh);

      disposables.push(blades, grassMat, flowers, flowerMat, fireflies, fireflyMat);
      return { scene, camera };
    },

    setTheme(p: Palette) {
      applyPalette(u, p);
      fireflyU.uNight = u.uNight!;
    },

    update(t: number, _dt: number, input: MotifInput) {
      updateCommon(u, renderer, t, input);
      const layout = layoutOf(input.aspect);
      const isWide = layout < 0.5;
      if (isWide !== wide) build(isWide);

      // Pitch the camera up so the horizon sits where the text ends.
      const horizon = LANDSCAPE_HORIZON + (portTop(input.calm.y) - LANDSCAPE_HORIZON) * layout;
      u.uHorizon!.value = horizon;
      if (horizon !== lastHorizon) {
        renderer?.domElement.parentElement?.style.setProperty('--meadow-edge', `${horizon * 100}%`);
        lastHorizon = horizon;
      }
      const tanHalf = Math.tan(((FOV / 2) * Math.PI) / 180);
      camera.aspect = input.aspect || 1;
      camera.position.set(-input.pointer.x * 0.04, EYE, 0);
      camera.rotation.set(Math.atan((1 - 2 * horizon) * tanHalf), 0, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      // The pointer bends the blades it is over (mouse and pen only, so not on touch).
      const push = u.uPush!.value as number[];
      push[2] = 0;
      if (input.parallaxPx > 0 && locate(input.pointer.x, -input.pointer.y)) {
        push[0] = hit.x;
        push[1] = hit.z;
        push[2] = 1;
      }

      // Use only the most recent touch. A single passing wave costs no extra draw calls.
      const tap = input.taps.at(-1);
      const ripple = u.uRipple!.value as number[];
      ripple[2] = 0;
      if (tap && t - tap.t < 1.25 && locate(tap.x * 2 - 1, tap.y * 2 - 1)) {
        ripple[0] = hit.x;
        ripple[1] = hit.z;
        ripple[2] = t - tap.t;
      }
    },

    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
