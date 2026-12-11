// Marks the nav item of the section that crosses a line near the top of the viewport.
export function initNav(): void {
  const links = new Map<string, HTMLElement>();
  document.querySelectorAll<HTMLElement>('[data-nav]').forEach((a) => links.set(a.dataset.nav!, a));
  const sections = [...links.keys()]
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => !!el);
  if (!sections.length || !('IntersectionObserver' in window)) return;

  const active = new Set<string>();
  const update = () => {
    // The last section in document order that crosses the line wins.
    const current = sections.filter((s) => active.has(s.id)).pop()?.id;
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
    { rootMargin: '-30% 0px -65% 0px' },
  );
  sections.forEach((s) => io.observe(s));
}
