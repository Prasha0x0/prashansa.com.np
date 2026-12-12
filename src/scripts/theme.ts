import { announce } from './live';

export type Theme = 'light' | 'dark';

const root = document.documentElement;
const media = window.matchMedia('(prefers-color-scheme: dark)');

export function effectiveTheme(): Theme {
  const t = root.dataset.theme;
  if (t === 'light' || t === 'dark') return t;
  return media.matches ? 'dark' : 'light';
}

function store(value: Theme | 'system'): void {
  try {
    localStorage.setItem('theme', value);
  } catch {
    // Storage can be blocked. The choice then lasts for this page only.
  }
}

export function initTheme(): void {
  const toggle = document.getElementById('theme-toggle');
  const useSystem = document.getElementById('use-system');

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

  const sync = () => {
    const dark = effectiveTheme() === 'dark';
    const override = root.dataset.theme;
    toggle?.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    if (useSystem) useSystem.hidden = !override;
    if (meta) meta.content = dark ? meta.dataset.dark! : meta.dataset.light!;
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
    store('system');
    sync();
    // The button hides itself, so keep focus nearby.
    document.getElementById('footer')?.focus();
    announce('Theme follows your system');
  });

  media.addEventListener('change', sync);
  sync();
}
