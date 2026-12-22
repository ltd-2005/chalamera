// Small canvas and clip helpers taken from the references: pixel blocks that sharpen, and a striped wipe.
import { firstScreen } from './photo.js';
import gsap from 'gsap';

const cache = new Map();
const load = (src) => { if (!cache.has(src)) { const im = new Image(); im.src = src; cache.set(src, im.decode().then(() => im)); } return cache.get(src); };
export const preload = (src) => { load(src).catch(() => {}); };

/* Draws src into the canvas as big blocks that get smaller until the photo is sharp. */
export async function sharpen(canvas, src, { duration = 0.75, steps = [5, 9, 16, 30, 60] } = {}) {
  const run = (canvas._run = (canvas._run || 0) + 1);
  const im = await load(src).catch(() => null); if (!im || run !== canvas._run) return;
  const box = canvas.getBoundingClientRect(); const dpr = Math.min(devicePixelRatio, 2);
  const w = canvas.width = Math.max(2, Math.round((canvas.offsetWidth || box.width) * dpr)); const h = canvas.height = Math.max(2, Math.round((canvas.offsetHeight || box.height) * dpr));
  const ctx = canvas.getContext('2d'); const s = Math.max(w / im.naturalWidth, h / im.naturalHeight); const sw = w / s, sh = h / s; const sx = (im.naturalWidth - sw) / 2, sy = (im.naturalHeight - sh) / 2;
  const small = document.createElement('canvas'); const sc = small.getContext('2d');
  const paint = (cols) => {
    if (!cols) { ctx.imageSmoothingEnabled = true; ctx.drawImage(im, sx, sy, sw, sh, 0, 0, w, h); return; }
    small.width = cols; small.height = Math.max(1, Math.round(cols * h / w)); sc.drawImage(im, sx, sy, sw, sh, 0, 0, small.width, small.height);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(small, 0, 0, w, h);
  };
  if (document.documentElement.classList.contains('reduced')) { paint(0); return; }
  let at = -1; const o = { v: 0 };
  return gsap.to(o, { v: steps.length, duration, ease: 'none', onUpdate: () => { if (run !== canvas._run) return; const i = Math.floor(o.v); if (i !== at) { at = i; paint(steps[i] || 0); } } });
}

/* The next picture swipes in from the side and pushes the one before it out. Both move together, so the frame is never empty. */
export function swipe(frame, next, { duration = 0.9, from = 1 } = {}) {
  const old = [...frame.children].filter((x) => x !== next); gsap.killTweensOf([...old, next]); frame.append(next);
  if (document.documentElement.classList.contains('reduced')) { old.forEach((x) => x.remove()); gsap.set(next, { xPercent: 0 }); return; }
  old.slice(0, -1).forEach((x) => x.remove()); const last = old.at(-1); const o = { duration, ease: 'power3.inOut' };
  gsap.fromTo(next, { xPercent: 100 * from }, { xPercent: 0, ...o }); if (last) gsap.fromTo(last, { xPercent: 0 }, { xPercent: -100 * from, ...o, onComplete: () => last.remove() });
}

/* One clip-path polygon made of bars that all widen together, a little apart. */
export function stripes(el, { n = 7, duration = 0.8, from = 1, onComplete } = {}) {
  gsap.killTweensOf(el._st || (el._st = { v: 0 }));
  if (document.documentElement.classList.contains('reduced')) { el.style.clipPath = 'none'; onComplete?.(); return; }
  const st = el._st; st.v = 0;
  const draw = () => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const k = from > 0 ? i : n - 1 - i; const local = Math.min(1, Math.max(0, st.v * 1.6 - (k / n) * 0.6)); const a = (i / n) * 100, b = a + (local * 100.4) / n;
      pts.push(`${a}% 0%`, `${b}% 0%`, `${b}% 100%`, `${a}% 100%`, `${a}% 0%`);
    }
    el.style.clipPath = `polygon(${pts.join(',')})`;
  };
  draw();
  gsap.to(st, { v: 1, duration, ease: 'power3.inOut', onUpdate: draw, onComplete: () => { el.style.clipPath = 'none'; onComplete?.(); } });
}

/* Title rows read as normal text. While a row is pointed at (or reached by keyboard) its words part and the photo pops in between,
   clearing quickly from pixel blocks. Touch screens have no hover, so there the row nearest the middle shows its photo. */
export function hoverRows(rows) {
  const on = (r) => { if (r.classList.contains('is-on')) return; r.classList.add('is-on'); const c = r.querySelector('canvas'); sharpen(c, c.dataset.src, { duration: 0.42, steps: [6, 11, 20, 38, 70] }); };
  const off = (r) => r.classList.remove('is-on');
  const touch = matchMedia('(hover: none)').matches; const io = touch && new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? on : off)(e.target)), { rootMargin: '-50% 0px -50% 0px' });
  rows.forEach((r) => {
    firstScreen.then(() => preload(r.querySelector('canvas').dataset.src));
    if (touch) { io.observe(r); return; }
    r.addEventListener('pointerenter', () => on(r)); r.addEventListener('pointerleave', () => { if (!r.matches(':focus-visible')) off(r); });
    r.addEventListener('focus', () => { if (r.matches(':focus-visible')) on(r); }); r.addEventListener('blur', () => { if (!r.matches(':hover')) off(r); });
  });
}
