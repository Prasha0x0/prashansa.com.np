// Loads three.js and the active motif after the page is idle, if the device should run it.
// Without it, the poster (the background of the scene layer) stays.
import { DEFAULT_SCENE } from '../scene/registry';
import { MOTIFS } from '../scene/loaders';
import type { SceneHandle } from '../scene/types';

type NavigatorExtras = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

function shouldRun(): boolean {
  const nav = navigator as NavigatorExtras;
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
  if (!host || !shouldRun()) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.getElementById('scene-motion');
  let paused = false;

  // Start after load and idle, then on the first interaction or after 3 s, whichever is first.
  // The poster covers the wait.
  const interacted = firstInteraction();
  const ready = whenIdle().then(() =>
    Promise.race([interacted, new Promise<void>((resolve) => setTimeout(resolve, START_DELAY_MS))]),
  );

  let handle: SceneHandle | null = null;
  let token = 0;

  const stop = () => {
    ++token;
    handle?.dispose();
    handle = null;
    if (toggle) toggle.hidden = true;
  };

  const load = async (mine: number) => {
    await ready;
    if (mine !== token || motion.matches) return;

    const id = document.documentElement.dataset.scene ?? DEFAULT_SCENE;
    const entry = MOTIFS[id] ?? MOTIFS[DEFAULT_SCENE]!;
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: !!entry.antialias,
      depth: !!entry.antialias,
      stencil: false,
      powerPreference: 'low-power',
      // No scene on software rendering: it costs a lot of CPU and battery.
      // ?gl=software allows it, for the poster script and screenshots in headless browsers.
      failIfMajorPerformanceCaveat: new URLSearchParams(location.search).get('gl') !== 'software',
    });
    if (!gl) return stop();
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
    handle?.dispose();
    handle = next;
    next.setPaused(paused);
    if (toggle) toggle.hidden = false;
    canvas.addEventListener('webglcontextlost', () => {
      if (handle === next) stop();
    }, { once: true });
  };

  toggle?.addEventListener('click', () => {
    paused = !paused;
    handle?.setPaused(paused);
    const label = paused ? 'Resume animation' : 'Pause animation';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.classList.toggle('is-paused', paused);
  });

  const sync = () => {
    if (motion.matches) return stop();
    const mine = ++token;
    load(mine).catch(() => {
      // A blocked chunk or failed renderer should leave the selected poster in place.
      if (mine === token) stop();
    });
  };
  window.addEventListener('scene:change', sync);
  motion.addEventListener('change', sync);
  sync();
}
