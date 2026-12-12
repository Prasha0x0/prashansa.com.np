// Shared scene core: renderer, resize, render scale, 30 fps cap, adaptive tier, visibility pause,
// window pointer and taps, theme palette easing, context loss and the seeded random generator.
// Motifs plug in through the Motif interface (types.ts).
import { WebGLRenderer } from 'three';
import { mulberry32 } from './color';
import { MAX_TAPS, type MotifInput, type Palette, type PosterOptions, type SceneHandle, type StartOptions, type Tap } from './types';

const FRAME_MS = 1000 / 30;
const THEME_MS = 800;
const SLOW_WORK_MS = 12;
const SLOW_FOR_MS = 2000;
const LOW_SCALE = 0.5;
const PARALLAX_PX = 8;
const DEFAULT_SEED = 20261210;

const clone = (p: Palette): Palette => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, [...v]]));

function mix(a: Palette, b: Palette, t: number): Palette {
  const out: Palette = {};
  for (const k of Object.keys(b)) {
    const av = a[k] ?? b[k]!;
    out[k] = b[k]!.map((v, i) => av[i]! + (v - av[i]!) * t);
  }
  return out;
}

// Close to the site curve cubic-bezier(0.22, 1, 0.36, 1).
const easeOut = (t: number) => 1 - (1 - t) ** 4;

// Give the main thread back between the expensive start-up steps, so no step is a long task.
const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function makeRenderer(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext): WebGLRenderer {
  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: false, powerPreference: 'low-power' });
  // Shader error checks read the compile status at once, which blocks until the driver is done.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  return renderer;
}

/** One still frame for the poster script (dev only). Same seed and start time as the live scene. */
export async function renderPoster(o: PosterOptions): Promise<void> {
  const renderer = makeRenderer(o.canvas, o.gl);
  const seed = o.seed ?? DEFAULT_SEED;
  const { scene, camera } = o.motif.create({ renderer, rng: mulberry32(seed), seed, poster: true });
  renderer.setPixelRatio(1);
  renderer.setSize(o.width, o.height, false);
  o.motif.setTheme(o.motif.palettes[o.theme]);
  await renderer.compileAsync(scene, camera);
  o.motif.update(o.startTime ?? 0, 0, {
    pointer: { x: 0, y: 0 },
    parallaxPx: 0,
    width: o.width,
    height: o.height,
    aspect: o.width / o.height,
    calm: o.calm,
    taps: [],
  });
  renderer.render(scene, camera);
}

export async function startScene({
  host,
  canvas,
  gl,
  motif,
  seed = DEFAULT_SEED,
  startTime = 0,
}: StartOptions): Promise<SceneHandle> {
  const root = document.documentElement;
  const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  // The three.js chunk was just parsed. Yield before the renderer and the shaders.
  await nextTask();
  const renderer = makeRenderer(canvas, gl);
  await nextTask();
  const { scene, camera } = motif.create({ renderer, rng: mulberry32(seed), seed, poster: false });
  // Compile in the background (KHR_parallel_shader_compile where the browser has it).
  await renderer.compileAsync(scene, camera);
  await nextTask();
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  // Size and render scale.
  let scale = motif.renderScale ?? 0.66;
  const lowScale = Math.min(scale, motif.lowScale ?? LOW_SCALE);
  const maxDpr = motif.maxDpr ?? 1.5;
  let cssW = 0;
  let cssH = 0;
  const calm = { x: 0.6, y: 0.3 };

  const measureCalm = () => {
    const els = [...document.querySelectorAll<HTMLElement>('[data-calm]')];
    if (!els.length || !cssW || !cssH) return;
    let right = 0;
    for (const el of els) right = Math.max(right, el.getBoundingClientRect().right);
    const first = els[0]!.getBoundingClientRect();
    calm.x = Math.min(1, right / cssW);
    calm.y = Math.max(0, 1 - (first.bottom + window.scrollY) / cssH);
  };

  const resize = (force = false) => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    // On touch screens the toolbar changes the height only. Ignore that.
    if (!force && coarse && w === cssW && h !== cssH) return;
    cssW = w;
    cssH = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr) * scale);
    renderer.setSize(w, h, false);
    measureCalm();
  };
  resize(true);
  const ro = new ResizeObserver(() => {
    resize();
    if (paused) draw();
  });
  ro.observe(host);
  document.fonts?.ready.then(measureCalm);

  let t = startTime;

  // Pointer: listen on window, because the content covers the canvas.
  // Parallax follows mouse and pen only. Taps include touch.
  const target = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0 };
  const taps: Tap[] = [];
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    target.x = (e.clientX / cssW) * 2 - 1;
    target.y = (e.clientY / cssH) * 2 - 1;
  };
  const onPointerOut = (e: PointerEvent) => {
    if (!e.relatedTarget) target.x = target.y = 0;
  };
  const onPointerDown = (e: PointerEvent) => {
    if (!cssW || !cssH || (e.target instanceof Element && e.target.closest('button, a, .paper, .footer'))) return;
    taps.push({ x: e.clientX / cssW, y: 1 - e.clientY / cssH, t });
    if (taps.length > MAX_TAPS) taps.shift();
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerout', onPointerOut, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });

  const input = (): MotifInput => ({
    pointer,
    parallaxPx: coarse ? 0 : PARALLAX_PX,
    width: cssW,
    height: cssH,
    aspect: cssW / cssH,
    calm,
    taps,
  });

  // Theme: ease the palette uniforms to the new colours.
  const themeName = (): 'light' | 'dark' => {
    const theme = root.dataset.theme;
    if (theme === 'light' || theme === 'dark') return theme;
    return darkMedia.matches ? 'dark' : 'light';
  };
  let to = motif.palettes[themeName()];
  let from = clone(to);
  let current = clone(to);
  let themeStart = -1;
  motif.setTheme(current);

  let last = 0;
  let raf = 0;
  let running = false;
  let paused = false;
  let shown = false;
  let slowFor = 0;
  let disposed = false;

  const draw = () => {
    motif.update(t, 0, input());
    renderer.render(scene, camera);
  };

  const onTheme = () => {
    const next = motif.palettes[themeName()];
    if (next === to) return;
    from = clone(current);
    to = next;
    themeStart = performance.now();
    if (!running) {
      // Covered by the paper: switch at once.
      themeStart = -1;
      current = clone(to);
      motif.setTheme(current);
      draw();
    }
  };
  const mo = new MutationObserver(onTheme);
  mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  darkMedia.addEventListener('change', onTheme);

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (last && now - last < FRAME_MS - 2) return; // 30 fps cap
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    t += dt;

    const workStart = performance.now();
    if (themeStart >= 0) {
      const p = Math.min(1, (now - themeStart) / THEME_MS);
      current = mix(from, to, easeOut(p));
      motif.setTheme(current);
      if (p >= 1) themeStart = -1;
    }
    const k = 1 - Math.exp(-dt * 2.5);
    pointer.x += (target.x - pointer.x) * k;
    pointer.y += (target.y - pointer.y) * k;
    motif.update(t, dt, input());
    renderer.render(scene, camera);
    const work = performance.now() - workStart;

    // Adaptive tier: measured work time, not the rAF interval (iOS Low Power Mode runs rAF at 30 fps).
    if (scale > lowScale) {
      slowFor = work > SLOW_WORK_MS ? slowFor + dt * 1000 : 0;
      if (slowFor >= SLOW_FOR_MS) {
        scale = lowScale;
        resize(true);
      }
    }

    if (!shown) {
      shown = true;
      // Fade in over the poster on the next frame, after the first frame is on the canvas.
      requestAnimationFrame(() => canvas.classList.add('is-on'));
    }
  };

  // Visibility: stop the loop when the tab is hidden or the paper covers the scene.
  const windows = [...document.querySelectorAll<HTMLElement>('[data-scene-window]')];
  const inView = new Set<Element>();
  const update = () => {
    const should = !paused && !disposed && document.visibilityState === 'visible' && (windows.length === 0 || inView.size > 0);
    if (should && !running) {
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) inView.add(e.target);
      else inView.delete(e.target);
    }
    update();
  });
  windows.forEach((w) => io.observe(w));
  document.addEventListener('visibilitychange', update);

  const dispose = (contextLost = false) => {
    if (disposed) return;
    disposed = true;
    running = false;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    mo.disconnect();
    darkMedia.removeEventListener('change', onTheme);
    document.removeEventListener('visibilitychange', update);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerout', onPointerOut);
    window.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    motif.dispose();
    renderer.dispose();
    if (!contextLost) renderer.forceContextLoss();
    // The poster is the background of the scene layer, so it shows again.
    canvas.remove();
  };

  // A lost context (driver reset, GPU memory pressure): drop the canvas and keep the poster.
  const onContextLost = () => dispose(true);
  canvas.addEventListener('webglcontextlost', onContextLost);

  draw();
  update();

  return {
    setPaused(value) {
      paused = value;
      if (paused) {
        canvas.classList.add('is-on');
        if (themeStart >= 0) {
          themeStart = -1;
          current = clone(to);
          motif.setTheme(current);
          draw();
        }
      }
      update();
    },
    dispose: () => dispose(),
  };
}
