// Loads three.js and the active motif after the page is idle, if the device should run it.
// Without it, the poster (the background of the scene layer) stays.
import { DEFAULT_SCENE } from '../scene/registry';
import { MOTIFS } from '../scene/loaders';
import type { SceneHandle } from '../scene/types';

type NavigatorExtras = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

function shouldRun(): boolean {
  const nav = navigator as NavigatorExtras;
  if (document.documentElement.hasAttribute('data-still')) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return false;
  return true;
}

function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    const idle = () => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(() => resolve(), { timeout: 2000 });
      } else {
        setTimeout(resolve, 2000);
      }
    };
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle, { once: true });
  });
}

/** Resolves on the first scroll, pointer move, tap or key press. */
function firstInteraction(): Promise<void> {
  return new Promise((resolve) => {
    const events = ['scroll', 'pointermove', 'pointerdown', 'keydown'] as const;
    const done = () => {
      for (const e of events) window.removeEventListener(e, done);
      resolve();
    };
    for (const e of events) window.addEventListener(e, done, { passive: true });
  });
}

const START_DELAY_MS = 3000;

export function initSceneLoader(): void {
  const host = document.getElementById('scene');
  if (!host) return;

  // Start after load and idle, then on the first interaction or after 3 s, whichever is first.
  // The poster covers the wait.
  const interacted = firstInteraction();
  const ready = whenIdle().then(() =>
    Promise.race([interacted, new Promise<void>((resolve) => setTimeout(resolve, START_DELAY_MS))]),
  );

  let handle: SceneHandle | null = null;
  let removeActors: (() => void) | undefined;
  let token = 0;
  let deferred = true;

  const load = async (id: keyof typeof MOTIFS) => {
    const mine = ++token;
    removeActors?.();
    removeActors = undefined;
    handle?.dispose();
    handle = null;
    deferred = document.hidden || host.hasAttribute('data-covered');
    if (!shouldRun() || deferred) return;
    // The articulated figures use only compositor transforms and can run
    // independently of WebGL. Load the selected pose after the initial paint.
    import('../scene/actors').then(({ mountActors }) => {
      if (mine === token) removeActors = mountActors(host, id);
    }).catch((error) => {
      if (import.meta.env.DEV) console.warn('Keeping painted figures', error);
    });
    const entry = MOTIFS[id];
    const canvas = document.createElement('canvas');
    canvas.dataset.motif = id;
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: !!entry.antialias,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
      // No scene on software rendering: it costs a lot of CPU and battery.
      // ?gl=software allows it, for testing and screenshots in headless browsers.
      failIfMajorPerformanceCaveat: new URLSearchParams(location.search).get('gl') !== 'software',
    });
    if (!gl) return; // No WebGL2 or no GPU: keep the poster.
    const [core, mod] = await Promise.all([import('../scene/core'), entry.load()]);
    if (mine !== token) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return;
    }
    const next = await core.startScene({ host, canvas, gl, motif: mod.createMotif() });
    if (mine !== token) {
      next.dispose();
      return;
    }
    handle = next;
  };

  const refresh = () => {
    const scene = document.documentElement.dataset.scene;
    const id = scene && Object.hasOwn(MOTIFS, scene) ? scene as keyof typeof MOTIFS : DEFAULT_SCENE;
    load(id).catch((err) => {
      if (import.meta.env.DEV) console.warn('Keeping the static landscape', err);
    });
  };
  // Avoid starting a renderer for a deep link into the CV or a hidden tab.
  let prepared = false;
  const resume = () => {
    if (prepared && deferred && !handle && !document.hidden && !host.hasAttribute('data-covered')) refresh();
  };
  ready.then(() => {
    prepared = true;
    resume();
  });
  document.addEventListener('visibilitychange', resume);
  new MutationObserver(resume).observe(host, { attributes: true, attributeFilter: ['data-covered'] });
  window.addEventListener('scene:change', refresh);
  window.addEventListener('scene:motion', refresh);
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', refresh);
}
