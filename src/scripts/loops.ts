// Project loops: a short, silent video plays over the picture while it is on screen.
// The video element is made only when the picture comes near, so nothing loads before that.
// With reduced motion or data saver the loop waits for the button.

interface Connection {
  saveData?: boolean;
}

function setUp(root: HTMLElement, quiet: boolean): void {
  const src = root.dataset.loop;
  const button = root.querySelector<HTMLButtonElement>('[data-loop-toggle]');
  if (!src || !button) return;

  const name = button.dataset.name ?? '';
  let video: HTMLVideoElement | null = null;
  let wanted = !quiet;
  let visible = false;

  const label = () => {
    button.textContent = wanted ? 'Pause' : 'Play';
    button.setAttribute('aria-label', `${wanted ? 'Pause' : 'Play'} the preview of ${name}`);
  };

  const make = (): HTMLVideoElement => {
    const v = document.createElement('video');
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.tabIndex = -1;
    v.setAttribute('aria-hidden', 'true');
    v.addEventListener('playing', () => v.classList.add('is-playing'));
    // The picture stays when the file cannot play.
    v.addEventListener('error', () => {
      v.remove();
      button.hidden = true;
    });
    v.src = src;
    root.insertBefore(v, button);
    return v;
  };

  const update = () => {
    if (wanted && visible) {
      video ??= make();
      // Autoplay can be refused, for example in a low power mode. Then the button starts it.
      video.play().catch((error: DOMException) => {
        if (error.name !== 'NotAllowedError') return;
        wanted = false;
        label();
      });
    } else {
      video?.pause();
    }
  };

  button.addEventListener('click', () => {
    wanted = !wanted;
    label();
    update();
  });
  label();
  button.hidden = false;

  new IntersectionObserver(
    ([entry]) => {
      visible = entry?.isIntersecting ?? false;
      update();
    },
    { threshold: 0.35 },
  ).observe(root);
}

export function initLoops(): void {
  if (!('IntersectionObserver' in window)) return;
  const saveData = (navigator as Navigator & { connection?: Connection }).connection?.saveData ?? false;
  const quiet = saveData || matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const root of document.querySelectorAll<HTMLElement>('[data-loop]')) setUp(root, quiet);
}
