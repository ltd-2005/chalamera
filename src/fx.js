// Pointer-reactive effects shared across pages. Everything writes in one ticker pass.
import gsap from 'gsap';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
export const fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
export const pointer = { x: -9999, y: -9999, at: 0 };
addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = performance.now(); }, { passive: true });

/* Letter scramble that resolves back to the real word, widths held so the row never jumps. */
const GLYPHS = 'ABCDEGHILMNOPRSTUZ';
export function scramble(root) {
  const words = $$('.w', root); if (!words.length || document.documentElement.classList.contains('reduced')) return;
  words.forEach((w) => { if (!w.dataset.o) w.dataset.o = w.textContent; w.style.minWidth = w.offsetWidth + 'px'; });
  const t0 = performance.now(); const dur = 520;
  cancelAnimationFrame(root._sc);
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    words.forEach((w) => {
      const o = w.dataset.o;
      w.textContent = [...o].map((c, i) => (i / o.length < k * 1.15 ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
    });
    if (k < 1) root._sc = requestAnimationFrame(step);
    else words.forEach((w) => { w.textContent = w.dataset.o; w.style.minWidth = ''; });
  };
  root._sc = requestAnimationFrame(step);
}

/* "View" ring over photos and a soft light that glides over them. */
export function pointerFx(lenis) {
  const cur = $('.cursor'); if (!cur || !fine()) return;
  const over = (t) => cur.classList.toggle('is-view', !!t?.closest?.('[data-view]:not(:disabled)'));
  window.addEventListener('pointermove', (e) => {
    cur.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    const ph = e.target.closest?.('.ph');
    if (ph) { const r = ph.getBoundingClientRect(); ph.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); ph.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); }
  }, { passive: true });
  document.addEventListener('pointerover', (e) => over(e.target));
  // the page can scroll away under a still pointer, so the ring checks what is really below it
  let t = 0; lenis?.on('scroll', () => { const now = performance.now(); if (now - t < 80 || !cur.classList.contains('is-view')) return; t = now; over(document.elementFromPoint(pointer.x, pointer.y)); });
  document.addEventListener('pointerleave', () => cur.classList.remove('is-view'));
}

/* Photos drift inside their frames against the pointer, each by its own depth. Frames and captions stay put. */
export function depth(scope, sel = '[data-depth]', amount = 26) {
  if (!fine() || document.documentElement.classList.contains('reduced')) return;
  const items = $$(sel, scope); if (!items.length) return;
  let live = false; new IntersectionObserver(([e]) => { live = e.isIntersecting; }).observe(scope);
  const cur = items.map(() => ({ x: 0, y: 0 }));
  gsap.ticker.add(() => {
    if (!live || !pointer.at) return;
    const nx = pointer.x / innerWidth - 0.5, ny = pointer.y / innerHeight - 0.5;
    items.forEach((el, i) => {
      const im = el.querySelector('img'); if (!im) return; const d = +el.dataset.depth, c = cur[i]; const tx = -nx * amount * d, ty = -ny * amount * d;
      c.x += (tx - c.x) * 0.08; c.y += (ty - c.y) * 0.08;
      if (Math.abs(tx - c.x) + Math.abs(ty - c.y) > 0.05) { im.style.left = `calc(-4% + ${c.x.toFixed(1)}px)`; im.style.top = `calc(-4% + ${c.y.toFixed(1)}px)`; }
    });
  });
}
