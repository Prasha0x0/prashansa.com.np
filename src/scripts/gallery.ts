// Featured project galleries: the thumbnail and tab links become buttons that swap the main
// image (screenshots) or the visible figure (slides), and the caption.
// Arrow keys, Home and End move along the strip. No autoplay.
function initOne(root: HTMLElement): void {
  for (const template of root.querySelectorAll('template')) {
    template.replaceWith(template.content);
  }
  const main = root.querySelector('[data-main]');
  const img = main?.querySelector('img');
  const [avif, webp] = main ? [...main.querySelectorAll('source')] : [];
  const slides = [...root.querySelectorAll<HTMLElement>('[data-slide-panel]')];
  const caption = root.querySelector('figcaption');
  const links = [...root.querySelectorAll<HTMLAnchorElement>('[data-shot]')];
  if (!caption || !links.length) return;

  const buttons = links.map((a) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = a.className;
    Object.assign(b.dataset, a.dataset);
    b.setAttribute('aria-label', a.dataset.label ?? '');
    b.append(...a.childNodes);
    a.replaceWith(b);
    return b;
  });
  let current = 0;

  const mark = (i: number) =>
    buttons.forEach((b, j) => {
      b.setAttribute('aria-pressed', String(j === i));
      b.tabIndex = j === i ? 0 : -1;
    });

  const show = (i: number, focus = false) => {
    const d = buttons[i]!.dataset;
    if (d.slide !== undefined) {
      slides.forEach((s, j) => (s.hidden = j !== Number(d.slide)));
    } else if (img && avif && webp) {
      avif.srcset = d.avif!;
      webp.srcset = d.webp!;
      img.src = d.src!;
      img.alt = d.alt!;
    }
    caption.textContent = d.caption!;
    mark(i);
    current = i;
    if (focus) {
      buttons[i]!.focus();
      buttons[i]!.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  buttons.forEach((b, i) => b.addEventListener('click', () => show(i)));
  buttons[0]!.parentElement?.parentElement?.addEventListener('keydown', (e) => {
    const key = (e as KeyboardEvent).key;
    const last = buttons.length - 1;
    const next =
      key === 'ArrowRight' ? current + 1 : key === 'ArrowLeft' ? current - 1 : key === 'Home' ? 0 : key === 'End' ? last : null;
    if (next === null) return;
    e.preventDefault();
    show((next + buttons.length) % buttons.length, true);
  });

  // Start on the first item without moving the page.
  slides.forEach((s, j) => (s.hidden = j !== 0));
  mark(0);
  root.classList.add('is-ready');
}

export function initGallery(): void {
  const galleries = document.querySelectorAll<HTMLElement>('[data-gallery]');
  if (!('IntersectionObserver' in window)) return galleries.forEach(initOne);

  // Leave ordinary links usable until the gallery approaches the viewport.
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      initOne(entry.target as HTMLElement);
    }
  }, { rootMargin: '480px 0px' });
  galleries.forEach((gallery) => observer.observe(gallery));
}
