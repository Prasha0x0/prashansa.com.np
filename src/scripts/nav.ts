// Dock the navigation on scroll and mark the current section.
export function initNav(): void {
  const bar = document.querySelector('.topbar');
  const marker = document.getElementById('header-marker');
  if (marker && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      bar?.classList.toggle('is-scrolled', !entry?.isIntersecting);
    }).observe(marker);
  }

  const links = new Map<string, HTMLElement>();
  document.querySelectorAll<HTMLElement>('[data-nav]').forEach((a) => links.set(a.dataset.nav!, a));
  const sections = [...links.keys()]
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => !!el);
  if (!sections.length || !('IntersectionObserver' in window)) return;

  const sky = document.getElementById('scene');
  const visible = new Set<Element>();
  const watchSky = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    sky?.toggleAttribute('data-covered', !visible.size);
  });
  document.querySelectorAll('[data-scene-window]').forEach((el) => watchSky.observe(el));

  const active = new Set<string>();
  const update = () => {
    // Keep the first section below the header active.
    const current = sections.find((s) => active.has(s.id))?.id;
    links.forEach((a, id) => {
      if (id === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) active.add(e.target.id);
        else active.delete(e.target.id);
      }
      update();
    },
    { rootMargin: '-90px 0px 0px 0px' },
  );
  sections.forEach((s) => io.observe(s));
}
