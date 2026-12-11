import { announce } from './live';

export function initPicker(): void {
  const root = document.documentElement;
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-scene-choice]')];
  if (!buttons.length) return;

  const sync = () => {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.sceneChoice === root.dataset.scene));
  };

  for (const b of buttons) {
    b.addEventListener('click', () => {
      const id = b.dataset.sceneChoice!;
      if (id === root.dataset.scene) return;
      root.dataset.scene = id;
      try {
        localStorage.setItem('scene', id);
      } catch {
        // Storage can be blocked. The choice then lasts for this page only.
      }
      sync();
      announce(`Scene set to ${b.textContent?.trim()}`);
      window.dispatchEvent(new CustomEvent('scene:change', { detail: id }));
    });
  }
  sync();
}
