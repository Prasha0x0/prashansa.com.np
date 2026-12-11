import { announce } from './live';

export type Theme = 'light' | 'dark';

const root = document.documentElement;
const media = window.matchMedia('(prefers-color-scheme: dark)');

export function effectiveTheme(): Theme {
  const t = root.dataset.theme;
  if (t === 'light' || t === 'dark') return t;
  return media.matches ? 'dark' : 'light';
}

function store(value: Theme | null): void {
  try {
    if (value) localStorage.setItem('theme', value);
    else localStorage.removeItem('theme');
  } catch {
    // Storage can be blocked. The choice then lasts for this page only.
  }
}

export function initTheme(): void {
  const toggle = document.getElementById('theme-toggle');
  const useSystem = document.getElementById('use-system');

  const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];

  const sync = () => {
    const dark = effectiveTheme() === 'dark';
    const override = root.dataset.theme;
    toggle?.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    if (useSystem) useSystem.hidden = !override;
    // The browser UI colour follows the manual theme too.
    for (const m of metas) {
      const own = m.media.includes('dark') ? m.dataset.dark : m.dataset.light;
      const forced = override === 'dark' ? m.dataset.dark : override === 'light' ? m.dataset.light : own;
      if (forced) m.content = forced;
    }
  };

  toggle?.addEventListener('click', () => {
    const next: Theme = effectiveTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    store(next);
    sync();
    announce(next === 'dark' ? 'Dark theme on' : 'Light theme on');
  });

  useSystem?.addEventListener('click', () => {
    delete root.dataset.theme;
    store(null);
    sync();
    // The button hides itself, so keep focus nearby.
    document.getElementById('footer')?.focus();
    announce('Theme follows your system');
  });

  media.addEventListener('change', sync);
  sync();
}
