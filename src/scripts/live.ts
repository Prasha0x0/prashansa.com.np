// One polite live region for the copy button, the scene picker and the theme controls.
let timer = 0;

export function announce(message: string): void {
  const el = document.getElementById('live');
  if (!el) return;
  // Clear first, so the same message is read again.
  el.textContent = '';
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    el.textContent = message;
  }, 50);
}
