// Tagline reveal: words move from muted to full colour, one at a time, as they cross a line
// at 70% of the viewport height. One scroll listener, throttled with requestAnimationFrame,
// and only while the band is near the viewport.
export function initTagline(): void {
  const words = [...document.querySelectorAll<HTMLElement>('.tagline__word')];
  const band = document.querySelector<HTMLElement>('.tagline');
  if (!words.length || !band) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let queued = false;
  let listening = false;

  const update = () => {
    queued = false;
    const line = window.innerHeight * 0.7;
    for (const w of words) {
      const r = w.getBoundingClientRect();
      w.classList.toggle('is-on', r.top + r.height / 2 < line);
    }
  };
  const onScroll = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  };

  new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting && !listening) {
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        listening = true;
        onScroll();
      } else if (!entry?.isIntersecting && listening) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        listening = false;
        update();
      }
    },
    { rootMargin: '25% 0px' },
  ).observe(band);
  // No layout read here: the observer calls back when the band is near, without a forced reflow.
}
