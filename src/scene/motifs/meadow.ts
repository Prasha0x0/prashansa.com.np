// An instanced foreground on a transparent strip. The painting stays in CSS,
// including on devices where the renderer never starts.
import {
  BufferAttribute, Camera, DoubleSide, GLSL3, InstancedBufferAttribute,
  InstancedBufferGeometry, Mesh, RawShaderMaterial, Scene,
} from 'three';
import { mulberry32 } from '../color';
import { applyPalette, type Uniforms } from '../fullscreen';
import fireflyFrag from '../shaders/firefly.frag.glsl?raw';
import flowerFrag from '../shaders/flower.frag.glsl?raw';
import grassFrag from '../shaders/grass.frag.glsl?raw';
import grassVert from '../shaders/grass.vert.glsl?raw';
import spriteVert from '../shaders/sprite.vert.glsl?raw';
import type { Motif } from '../types';

const palettes = {
  light: {
    grassBase: [0.12, 0.28, 0.15], grassTip: [0.69, 0.78, 0.29], grassAlt: [1, 0.84, 0.42],
    flowerA: [1, 0.98, 0.87], flowerB: [0.64, 0.73, 1], flowerC: [1, 0.78, 0.19],
    flowerCore: [0.94, 0.59, 0.09], night: [0],
  },
  dark: {
    grassBase: [0.015, 0.085, 0.1], grassTip: [0.12, 0.29, 0.29], grassAlt: [0.44, 0.54, 0.63],
    flowerA: [0.55, 0.66, 0.77], flowerB: [0.24, 0.37, 0.64], flowerC: [0.63, 0.57, 0.31],
    flowerCore: [0.58, 0.43, 0.19], night: [1],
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

// Positions are fractions of the strip. Depth influences size, shade and sway.
// Keeping bases and tips in the same buffer lets blossoms follow the exact stem.
export function createMotif(): Motif {
  const scene = new Scene();
  const camera = new Camera();
  const uniforms: Uniforms = {
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uPush: { value: [0, 0, 0] },
  };
  for (const key in palettes.light) uniforms[`u${key[0]!.toUpperCase()}${key.slice(1)}`] = { value: null };

  const add = (geometry: InstancedBufferGeometry, vertexShader: string, fragmentShader: string, blossom = false) => {
    const material = new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader, fragmentShader, uniforms,
      defines: blossom ? { BLOSSOM: 1 } : {},
      depthTest: false, depthWrite: false, transparent: true, side: DoubleSide,
    });
    material.forceSinglePass = true;
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = scene.children.length;
    scene.add(mesh);
    return mesh;
  };
  const grass = add(bladeGeometry(), grassVert, grassFrag);
  const flowers = add(quadGeometry(), grassVert, flowerFrag, true);
  const motes = add(quadGeometry(), spriteVert, fireflyFrag);
  let seed = 0;
  let narrow: boolean | undefined;
  const stripHeight = 0.26; // Matches the meadow canvas height in layout.css.

  const populate = (small: boolean) => {
    const random = mulberry32(seed);
    const count = small ? 420 : 1300;
    const blooms = small ? 15 : 44;
    const roots = new Float32Array(count * 4);
    const traits = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const side = random() < 0.5 ? -1 : 1;
      const bank = random() ** 0.6;
      const x = 0.44 + side * (0.11 + (side < 0 ? 0.35 : 0.47) * bank);
      const depth = random();
      // Leave the sheep, dog and path clear of foreground stems.
      const grazing = x > 0.76 && x < 0.9;
      const y = -0.08 + (grazing ? 0.14 : 0.26) * bank * depth;
      const height = (0.08 + 0.47 * random() ** 2) * (0.28 + 0.72 * bank) * (small ? 0.67 : 1) * (grazing ? 0.68 : 1);
      const width = (0.003 + 0.01 * random()) * (1 - depth * 0.45);
      roots.set([x, y, height, width], i * 4);
      const leaf = i >= blooms;
      traits.set([random() - 0.28, random(), random() * 6.28, leaf ? -1 : random()], i * 4);
    }
    for (const { geometry } of [grass, flowers]) {
      geometry.setAttribute('aRoot', new InstancedBufferAttribute(roots, 4));
      geometry.setAttribute('aTraits', new InstancedBufferAttribute(traits, 4));
      geometry.instanceCount = geometry === grass.geometry ? count : blooms;
    }
    const particles = new Float32Array((small ? 14 : 36) * 4);
    for (let i = 0; i < particles.length; i++) particles[i] = random();
    motes.geometry.setAttribute('aParticle', new InstancedBufferAttribute(particles, 4));
    motes.geometry.instanceCount = particles.length / 4;
  };

  return {
    id: 'meadow', palettes, renderScale: 1, maxDpr: 1.25, lowScale: 0.75,
    create(ctx) {
      seed = ctx.seed;
      return { scene, camera };
    },
    setTheme(palette) { applyPalette(uniforms, palette); },
    update(t, _dt, input) {
      const small = input.aspect <= 1;
      if (narrow !== small) {
        // Release the old instance buffers and reset Three's cached draw limits on rotation.
        if (narrow !== undefined) {
          for (const mesh of [grass, flowers, motes]) mesh.geometry.dispose();
        }
        narrow = small;
        populate(small);
      }
      uniforms.uTime!.value = t;
      uniforms.uAspect!.value = input.aspect / stripHeight;
      const push = uniforms.uPush!.value as number[];
      const tap = input.taps.at(-1);
      if (tap && t - tap.t < 1.5 && tap.y < stripHeight) {
        push[0] = tap.x;
        push[1] = tap.y / stripHeight;
        push[2] = Math.sin((t - tap.t) * 4) * Math.exp(-(t - tap.t) * 2.5);
      } else {
        push[0] = (1 + input.pointer.x) / 2;
        push[1] = (1 - input.pointer.y) / (2 * stripHeight);
        push[2] = 0.55;
      }
    },
    dispose() {
      for (const mesh of [grass, flowers, motes]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
