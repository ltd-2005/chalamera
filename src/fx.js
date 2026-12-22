// Pointer-reactive effects shared across pages. Everything writes in one ticker pass.
import gsap from 'gsap';
import { stripes } from './pixel.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
export const fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
export const pointer = { x: -9999, y: -9999, at: 0 };
addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = performance.now(); }, { passive: true });

/* Heading characters that thicken (or thin) with mouse proximity. Widths are fixed in em so nothing reflows. */
export function kinetic(el, { from = 250, to = 800, radius = 280, lead = 0.14 } = {}) {
  const text = el.textContent.trim();
  el.textContent = '';
  const lm = document.createElement('span'); lm.className = 'lm';
  const li = document.createElement('span'); li.className = 'li';
  lm.append(li); el.append(lm);
  const chars = [...text].map((c) => {
    const s = document.createElement('span'); s.className = 'kch'; s.textContent = c === ' ' ? '\u00a0' : c; li.append(s); return s;
  });
  const fs = parseFloat(getComputedStyle(el).fontSize);
  const measure = () => {
    const f = parseFloat(getComputedStyle(el).fontSize);
    chars.forEach((s) => { s.style.width = ''; s.style.fontWeight = from; });
    const a = chars.map((s) => s.getBoundingClientRect().width);
    chars.forEach((s) => { s.style.fontWeight = to; });
    const b = chars.map((s) => s.getBoundingClientRect().width);
    chars.forEach((s, i) => { s.style.width = ((a[i] + (b[i] - a[i]) * 0.3) / f).toFixed(4) + "em"; s.style.fontWeight = from; });
  };
  document.fonts.ready.then(measure); measure();
  const state = chars.map(() => from);
  let live = false;
  const io = new IntersectionObserver(([e]) => { live = e.isIntersecting; }); io.observe(el);
  const tick = () => {
    if (!live) return;
    const hot = performance.now() - pointer.at < 1400;
    const rects = hot || state.some((w) => Math.abs(w - from) > 0.5) ? chars.map((c) => c.getBoundingClientRect()) : null;
    if (!rects) return;
    chars.forEach((c, i) => {
      const r = rects[i]; const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const d = hot ? Math.hypot(pointer.x - cx, (pointer.y - cy) * 0.6) : 9999;
      const p = Math.max(0, 1 - d / radius);
      const goal = from + (to - from) * (p * p * (3 - 2 * p));
      state[i] += (goal - state[i]) * lead;
      const v = Math.round(state[i] / 4) * 4;
      if (+c.style.fontWeight !== v) c.style.fontWeight = v;
    });
  };
  gsap.ticker.add(tick);
  return { chars, li, lm, measure };
}

/* Letter scramble that resolves back to the real word, widths held so the row never jumps. */
const GLYPHS = 'ABCDEGHILMNOPRSTUZ';
export function scramble(root) {
  const words = $$('.w', root); if (!words.length) return;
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

/* Cursor dot, "View" ring over photos, soft light that glides over photos, room preview. */
export function pointerFx() {
  const cur = $('.cursor'); const peek = $('.peek');
  if (!cur || !fine()) return;
  const peekImgs = peek ? $$('img', peek) : [];
  let sheen = null;
  window.addEventListener('pointermove', (e) => {
    cur.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    if (peek) peek.style.transform = `translate(${e.clientX - peek.offsetWidth / 2}px, ${e.clientY - peek.offsetHeight / 2}px)`;
    const ph = e.target.closest?.('.ph, .mos');
    if (ph) { const r = ph.getBoundingClientRect(); ph.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); ph.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); }
  }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest?.('[data-cursor],[data-view]');
    cur.classList.toggle('is-on', !!t && t.hasAttribute('data-cursor'));
    cur.classList.toggle('is-view', !!t && t.hasAttribute('data-view'));
    const row = e.target.closest?.('.row[data-cursor]');
    if (row && peek) {
      if (row !== sheen) { const im = peekImgs.find((x) => x.dataset.room === row.dataset.room); if (im) { peek.append(im); im.classList.add('is-on'); stripes(im, { from: sheen && sheen.compareDocumentPosition(row) & 2 ? -1 : 1 }); } }
      peek.classList.add('is-on');
    } else peek?.classList.remove('is-on');
    if (row && row !== sheen) { sheen = row; const n = $('.row__name', row); if (n) scramble(n); } else if (!row) sheen = null;
  });
  document.addEventListener('pointerleave', () => { cur.classList.remove('is-on', 'is-view'); peek?.classList.remove('is-on'); });
}

/* Layers drift against the pointer, each by its own depth. Reads once per frame, only while the pointer moves. */
export function depth(scope, sel = '[data-depth]', amount = 26) {
  if (!fine()) return;
  const items = $$(sel, scope); if (!items.length) return;
  let live = false; new IntersectionObserver(([e]) => { live = e.isIntersecting; }).observe(scope);
  const cur = items.map(() => ({ x: 0, y: 0 }));
  gsap.ticker.add(() => {
    if (!live || !pointer.at) return;
    const nx = pointer.x / innerWidth - 0.5, ny = pointer.y / innerHeight - 0.5;
    items.forEach((el, i) => {
      const d = +el.dataset.depth; const c = cur[i];
      const tx = -nx * amount * d, ty = -ny * amount * d;
      c.x += (tx - c.x) * 0.08; c.y += (ty - c.y) * 0.08;
      if (Math.abs(tx - c.x) + Math.abs(ty - c.y) > 0.05) el.style.translate = `${c.x.toFixed(2)}px ${c.y.toFixed(2)}px`;
    });
  });
}
