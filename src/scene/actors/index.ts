import { PORTRAIT_ART } from '../registry';
import posters from '../posters.json';
import { effectiveTheme } from '../../scripts/theme';
import { percent, type Box, type Joint } from './rig';

const poses = {
  meadow: () => import('./meadow'),
  dawn: () => import('./dawn'),
  clouds: () => import('./clouds'),
  water: () => import('./water'),
};

// Cut a rigid part from the already loaded painting once. The narrow, feathered
// allowance outside the silhouette covers the original edge through the turn.
function cut(image: HTMLImageElement, joint: Joint, parent: Box, animations: Animation[]): HTMLElement {
  const { outline, pivot, seconds, phase = 0, margin = 4 } = joint;
  const xs = outline.filter((_, i) => i % 2 === 0);
  const ys = outline.filter((_, i) => i % 2 === 1);
  const pad = margin * 2 + 1;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  const width = Math.max(...xs) + pad - x;
  const height = Math.max(...ys) + pad - y;
  const node = document.createElement('div');
  node.className = 'joint';
  node.dataset.joint = joint.name;
  Object.assign(node.style, {
    left: percent(x - parent.x, parent.width), top: percent(y - parent.y, parent.height),
    width: percent(width, parent.width), height: percent(height, parent.height),
    transformOrigin: percent(pivot[0] - x, width) + ' ' + percent(pivot[1] - y, height),
  });

  const tile = document.createElement('canvas');
  tile.width = width;
  tile.height = height;
  const ctx = tile.getContext('2d')!;
  ctx.beginPath();
  xs.forEach((px, i) => ctx.lineTo(px - x, ys[i]! - y));
  ctx.closePath();
  ctx.lineJoin = 'round';
  for (let i = 4; i >= 0; i--) {
    ctx.globalAlpha = 1 / (i + 1);
    ctx.lineWidth = margin * (2 + i * 0.5);
    ctx.stroke();
  }
  ctx.fill();
  ctx.globalCompositeOperation = 'source-in';
  ctx.drawImage(image, x, y, width, height, 0, 0, width, height);
  node.append(tile);
  for (const child of joint.children ?? []) {
    node.append(cut(image, child, { x, y, width, height }, animations));
  }

  // Only compositor transforms change after setup. No canvas redraws or extra frame loop.
  const frames = joint.poses.map(([offset, angle, dx = 0, dy = 0]) => ({
    offset,
    transform: `translate(${percent(dx, width)}, ${percent(dy, height)}) rotate(${angle}deg)`,
    easing: 'cubic-bezier(.42,0,.52,1)',
  }));
  animations.push(node.animate(frames, {
    duration: seconds * 1000, delay: -phase * seconds * 1000, iterations: Infinity,
  }));
  return node;
}

export function mountActors(host: HTMLElement, id: keyof typeof poses): () => void {
  const orientation = matchMedia(PORTRAIT_ART);
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  const layer = document.createElement('div');
  layer.className = 'actors';
  host.prepend(layer);
  let animations: Animation[] = [];
  let generation = 0;

  const clear = () => {
    generation++;
    for (const animation of animations) animation.cancel();
    animations = [];
    layer.replaceChildren();
  };

  const visibility = () => {
    const paused = document.hidden || host.hasAttribute('data-covered');
    for (const animation of animations) {
      if (animation.playState === 'finished') continue;
      if (paused) animation.pause();
      else if (animation.playState === 'paused') animation.play();
    }
  };

  const rebuild = async () => {
    clear();
    const ticket = generation;
    const portrait = orientation.matches;
    const night = effectiveTheme() === 'dark';
    const image = new Image();
    image.src = posters[id][night ? 'dark' : 'light'][portrait ? 'portrait' : 'landscape'];
    const [{ rig }] = await Promise.all([poses[id](), image.decode()]);
    if (ticket !== generation) return;
    const box = { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight };
    for (const joint of rig(portrait, night)) layer.append(cut(image, joint, box, animations));
    // Staggered poses may already be mid-gesture when a new painting loads.
    animations.push(layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 }));
    visibility();
  };
  const refresh = () => {
    rebuild().catch((error) => {
      // A browser without AVIF support retains its complete WebP painting.
      if (import.meta.env.DEV) console.warn('Keeping painted figures', error);
    });
  };

  const theme = new MutationObserver(refresh);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const cover = new MutationObserver(visibility);
  cover.observe(host, { attributes: true, attributeFilter: ['data-covered'] });
  orientation.addEventListener('change', refresh);
  scheme.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', visibility);
  refresh();
  return () => {
    clear();
    layer.remove();
    theme.disconnect();
    cover.disconnect();
    orientation.removeEventListener('change', refresh);
    scheme.removeEventListener('change', refresh);
    document.removeEventListener('visibilitychange', visibility);
  };
}
