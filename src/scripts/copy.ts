import { announce } from './live';

export function initCopy(): void {
  const button = document.getElementById('copy-email');
  const label = button?.querySelector('span');
  const email = button?.dataset.email;
  if (!button || !label || !email) return;
  if (!navigator.clipboard) {
    button.hidden = true;
    return;
  }

  let timer = 0;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email);
      label.textContent = 'Copied';
      announce('Email address copied');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        label.textContent = 'Copy';
      }, 2000);
    } catch {
      announce('Copy failed. Select the address and copy it by hand.');
    }
  });
}

export function initPrint(): void {
  document.getElementById('print-cv')?.addEventListener('click', () => window.print());
}
