// The site's own scrollbar. The browser's is hidden, so its width never comes and goes, and this one stays on top of
// every layer: loader, menu, viewer, growing rooms and page changes.
export function scrollbar(lenis) {
  const bar = document.querySelector('.sbar'), thumb = bar.firstElementChild; const root = document.documentElement; let H = 0, h = 0, max = 1, asked = 0;
  const place = (l) => { const y = l?.animatedScroll ?? scrollY; thumb.style.transform = `translateY(${(Math.min(1, Math.max(0, y / max)) * (H - h)).toFixed(1)}px)`; };
  // native scroll: the bar moves a little later in the same frame, so the effects that read the scroll position next find a clean page
  const later = () => { asked ||= requestAnimationFrame(() => { asked = 0; place(); }); };
  const measure = () => { H = bar.clientHeight; const full = document.body.scrollHeight; max = Math.max(1, full - innerHeight); h = Math.max(48, H * Math.min(1, innerHeight / full)); thumb.style.height = h + 'px'; place(); };
  new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure); addEventListener('scroll', later, { passive: true, capture: true }); lenis?.on('scroll', (l) => { if (l.isScrolling === 'smooth') place(l); }); measure();
  const to = (y, now) => { if (lenis) { if (!lenis.isStopped) lenis.scrollTo(y, now ? { immediate: true } : { duration: 0.9 }); } else if (!root.matches('.is-welcome, .is-gate, .is-menu, .is-viewing')) scrollTo(0, y); };
  let grab = null;
  bar.addEventListener('pointerdown', (e) => {
    if (e.button) return; e.preventDefault(); e.stopPropagation();
    if (e.target !== thumb) { to(((e.clientY - h / 2) / (H - h)) * max); return; }
    grab = { y: e.clientY, s: scrollY }; bar.setPointerCapture(e.pointerId); bar.classList.add('is-grab');
  });
  bar.addEventListener('pointermove', (e) => { if (grab) to(grab.s + ((e.clientY - grab.y) / (H - h)) * max, true); });
  const drop = () => { grab = null; bar.classList.remove('is-grab'); }; bar.addEventListener('pointerup', drop); bar.addEventListener('pointercancel', drop);
}
