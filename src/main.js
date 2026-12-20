import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { img, MARQUEE_A, MARQUEE_B } from './data.js';

gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduced) root.classList.add('reduced');
const page = document.body.dataset.page || 'home';

/* ---------- nav state ---------- */
$$('.nav a').forEach((a) => { if (a.dataset.nav === page || (page === 'room' && a.dataset.nav === 'rooms')) a.setAttribute('aria-current', 'page'); });

/* ---------- smooth scroll: one clock for Lenis, ScrollTrigger and pointer effects ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // while Lenis glides, ScrollTrigger runs once per frame from lenis, not from native scroll too
  window.addEventListener('scroll', (e) => { if (lenis.isScrolling) e.stopImmediatePropagation(); }, true);
}
lenis?.stop();
history.scrollRestoration = 'manual'; scrollTo(0, 0);

/* ---------- image helpers: photos fade in only after decode ---------- */
function photo(id, alt = '') {
  const im = new Image();
  im.alt = alt; im.decoding = 'async'; im.src = img(id);
  im.decode().then(() => im.classList.add('is-in')).catch(() => im.classList.add('is-in'));
  return im;
}
const attachPhotos = () => $$('[data-photo]:not([data-done])').forEach((el) => { el.dataset.done = '1'; el.append(photo(+el.dataset.photo, el.dataset.alt || '')); });
attachPhotos();
// sections built after the first paint announce themselves
document.addEventListener('ch:content', () => { attachPhotos(); revealAll(); });

/* ---------- split text into masked lines (room above and below the glyphs) ---------- */
const originals = new Map();
function splitLines(el) {
  if (!originals.has(el)) originals.set(el, el.innerHTML);
  el.innerHTML = originals.get(el);
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts = []; while (walker.nextNode()) texts.push(walker.currentNode);
  texts.forEach((t) => {
    const frag = document.createDocumentFragment();
    let prev = null;
    t.textContent.split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) { if (prev) prev.dataset.sp = '1'; frag.append(' '); return; }
      const s = document.createElement('span'); s.className = 'w'; s.style.display = 'inline-block'; s.textContent = w; frag.append(s); prev = s;
    });
    t.replaceWith(frag);
  });
  const words = $$('.w', el); const lines = []; let top = null;
  words.forEach((w) => { const y = Math.round(w.offsetTop); if (top === null || Math.abs(y - top) > 4) { lines.push([]); top = y; } lines.at(-1).push(w); });
  const nodes = [];
  lines.forEach((ws) => {
    const m = document.createElement('span'); m.className = 'lm'; const i = document.createElement('span'); i.className = 'li';
    ws[0].before(m); m.append(i);
    ws.forEach((w, k) => { i.append(w); if (w.dataset.sp && k < ws.length - 1) i.append(' '); });
    nodes.push(i);
  });
  $$('.w', el).forEach((w) => { w.style.display = 'inline'; });
  el.classList.add('is-split');
  return nodes;
}

/* ---------- reveals: lines, characters, scrubbed words, fades and photos in six different shapes ---------- */
const CLIP = {
  up: ['inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 0%)'],
  left: ['inset(0% 100% 0% 0%)', 'inset(0% 0% 0% 0%)'],
  right: ['inset(0% 0% 0% 100%)', 'inset(0% 0% 0% 0%)'],
  slit: ['inset(0% 50% 0% 50%)', 'inset(0% 0% 0% 0%)'],
  iris: ['circle(0% at 50% 50%)', 'circle(75% at 50% 50%)'],
  diamond: ['polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)', 'polygon(50% -50%, 150% 50%, 50% 150%, -50% 50%)'],
};
const VARIANTS = Object.keys(CLIP);
function splitWords(el, cls) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const texts = []; while (walker.nextNode()) texts.push(walker.currentNode);
  const out = [];
  texts.forEach((t) => {
    const frag = document.createDocumentFragment();
    t.textContent.split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) { frag.append(' '); return; }
      const s = document.createElement('span'); s.className = cls; s.textContent = w; frag.append(s); out.push(s);
    });
    t.replaceWith(frag);
  });
  return out;
}
function splitChars(el) {
  const words = el.textContent.trim().split(/\s+/); el.textContent = ''; const chars = [];
  words.forEach((w, i) => {
    const cw = document.createElement('span'); cw.className = 'cw';
    [...w].forEach((c) => { const ci = document.createElement('span'); ci.className = 'ci'; ci.textContent = c; cw.append(ci); chars.push(ci); });
    el.append(cw); if (i < words.length - 1) el.append(' ');
  });
  el.classList.add('is-split');
  return chars;
}
function revealAll(scope = document) {
  const all = (s) => $$(s, scope).filter((e) => !e.dataset.rv);
  all('[data-lines]').forEach((el) => {
    el.dataset.rv = '1';
    const nodes = splitLines(el);
    if (reduced) { nodes.forEach((n) => n.parentElement.classList.add('is-open')); return; }
    gsap.set(nodes, { yPercent: 112 });
    const play = () => gsap.to(nodes, { yPercent: 0, duration: 1.05, ease: 'expo.out', stagger: 0.07, onComplete: () => nodes.forEach((n) => n.parentElement.classList.add('is-open')) });
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: play });
  });
  all('[data-chars]').forEach((el) => {
    el.dataset.rv = '1';
    const chars = splitChars(el); if (reduced) return;
    gsap.set(chars, { yPercent: 118, rotate: 5 });
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(chars, { yPercent: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: 0.022, onComplete: () => el.classList.add('is-open') }) });
  });
  all('[data-scrub]').forEach((el) => {
    el.dataset.rv = '1';
    const words = splitWords(el, 'sw'); if (reduced) return;
    gsap.set(words, { opacity: 0.14 });
    gsap.to(words, { opacity: 1, ease: 'none', stagger: 0.12, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 52%', scrub: 0.4 } });
  });
  all('[data-fade]').forEach((el) => {
    el.dataset.rv = '1'; if (reduced) return;
    gsap.set(el, { opacity: 0, y: 24 });
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', delay: +el.dataset.fade || 0 }) });
  });
  all('[data-img]').forEach((el, k) => {
    el.dataset.rv = '1'; if (reduced) { el.style.clipPath = 'none'; return; }
    const v = CLIP[el.dataset.v] ? el.dataset.v : VARIANTS[k % VARIANTS.length]; const [from, to] = CLIP[v];
    gsap.set(el, { clipPath: from });
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => {
      const inner = $('img', el);
      gsap.to(el, { clipPath: to, duration: 1.5, ease: 'expo.inOut', onComplete: () => { el.style.clipPath = 'none'; } });
      if (inner) gsap.fromTo(inner, { scale: 1.28 }, { scale: 1, duration: 2, ease: 'expo.out' });
    } });
  });
}

/* ---------- one smooth light to dark shift ---------- */
function themeShift() {
  const dark = $('[data-theme-start]') || $('.site-footer'); if (!dark) return;
  const set = (st) => root.classList.toggle('is-dark', st.scroll() >= st.start - 1);
  ScrollTrigger.create({ trigger: dark, start: 'top 55%', end: 'max', onUpdate: set, onRefresh: set });
}

/* ---------- marquees: fixed weight, scroll speed pushes them ---------- */
function marquees() {
  const els = $$('[data-marquee]'); if (!els.length) return;
  const items = els.map((el, idx) => {
    const words = (idx % 2 ? MARQUEE_B : MARQUEE_A);
    const pills = [2, 3, 22, 24, 21, 25];
    const unit = words.map((w, i) => `<span class="mq__i">${w}<span class="mq__pill"><img alt="" src="${img(pills[(i + idx * 2) % pills.length])}" loading="lazy" decoding="async"></span></span>`).join('');
    el.innerHTML = unit + unit + unit + unit;
    return { el, x: 0, dir: idx % 2 ? 1 : -1, w: 0 };
  });
  const measure = () => items.forEach((it) => { it.w = it.el.scrollWidth / 4; });
  measure(); addEventListener('resize', measure); document.fonts?.ready.then(measure);
  let push = 0; let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(els[0].parentElement);
  lenis?.on('scroll', ({ velocity }) => { push = Math.max(-40, Math.min(40, velocity)); });
  gsap.ticker.add(() => {
    if (!visible) return;
    push *= 0.92;
    items.forEach((it) => {
      it.x += it.dir * (0.9 + Math.abs(push) * 0.35);
      if (it.x <= -it.w) it.x += it.w; if (it.x > 0) it.x -= it.w;
      it.el.style.transform = `translate3d(${it.x}px,0,0)`;
    });
  });
}

/* ---------- end of page: everything slides off, only the wordmark stays ---------- */
function endExit() {
  const footer = $('.site-footer'); if (!footer || reduced) return;
  const parts = $$('[data-exit]', footer);
  const hdr = [[$('.logo'), -1, 0], [$('.nav'), 0, -1], [$('.site-header .btn'), 1, 0]].filter((p) => p[0]);
  const tl = gsap.timeline({ scrollTrigger: { trigger: footer, start: 'top 22%', end: 'top -8%', scrub: 0.5 } });
  parts.forEach((p, i) => tl.to(p, { yPercent: i ? 160 : -160, xPercent: i ? 0 : -30, ease: 'none', duration: 1 }, i * 0.08));
  hdr.forEach(([el, dx, dy], i) => tl.to(el, { x: dx * 140 + 'vw', y: dy * 200, xPercent: dx * 40, ease: 'none', duration: 1 }, 0.1 + i * 0.04));
}

/* ---------- loading cover: three seconds on every load, reloads included ---------- */
const pad3 = (n) => String(n).padStart(3, '0');
function welcome(heroReady, enter) {
  const cover = $('.cover'); const mark = $('.cover__mark');
  const t0 = performance.now();
  mark.innerHTML = [...mark.textContent].map((c) => `<span class="cm"><span>${c}</span></span>`).join('');
  const chars = $$('.cm > span', mark); const line = $('.cover__line'); const num = $('.cover__num'); const alt = $('.cover__alt'); const bar = $('.cover__bar i');
  const len = line.getTotalLength(); line.style.strokeDasharray = len; line.style.strokeDashoffset = reduced ? 0 : len;
  gsap.set(chars, { yPercent: reduced ? 0 : 118 });
  return new Promise((resolve) => {
    const open = () => {
      const tl = gsap.timeline({ onComplete: () => { root.classList.remove('is-welcome'); lenis?.start(); ScrollTrigger.refresh(); resolve(); } });
      tl.to(mark, { yPercent: -50, opacity: 0, duration: 0.6, ease: 'expo.in' }, 0)
        .to([num, alt, $('.cover__ridge'), $('.cover__bar')], { opacity: 0, duration: 0.4 }, 0)
        .to(cover, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, 0.1)
        .add(() => { enter?.(); revealAll(); }, 0.35);
    };
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]).then(() => {
      const start = performance.now(); const o = { v: 0 };
      if (reduced) { gsap.set(bar, { scaleX: 1 }); num.textContent = '100'; alt.textContent = '1,780 m'; } else {
        gsap.timeline()
          .to(chars, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.07 }, 0.1)
          .to(line, { strokeDashoffset: 0, duration: 2.8, ease: 'power2.inOut' }, 0.1)
          .to(bar, { scaleX: 1, duration: 3, ease: 'power2.inOut' }, 0)
          .to(o, { v: 1, duration: 3, ease: 'power2.inOut', onUpdate: () => { num.textContent = pad3(Math.round(o.v * 100)); alt.textContent = Math.round(o.v * 1780).toLocaleString('en-US') + ' m'; } }, 0);
      }
      // three seconds of animation, then the cover lifts once the hero is ready (cap 1.5 s extra)
      setTimeout(() => Promise.race([heroReady, new Promise((r) => setTimeout(r, 1500))]).then(open), 3000 - (performance.now() - start) + 40);
    });
  });
}

/* ---------- page curtain: a quick dark wipe, then the next page plays its own loader ---------- */
function curtain() {
  const c = $('.curtain'); if (!c) return;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || a.target || a.hasAttribute('download')) return;
    if (u.hash && u.pathname === location.pathname) return;
    e.preventDefault(); lenis?.stop();
    gsap.fromTo(c, { clipPath: 'inset(100% 0 0 0)', display: 'block' }, { clipPath: 'inset(0% 0 0 0)', duration: reduced ? 0.01 : 0.55, ease: 'expo.inOut', onComplete: () => { location.href = a.href; } });
  });
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
}

/* ---------- page modules ---------- */
async function boot() {
  let heroReady = Promise.resolve(); let enter = null;
  const fx = await import('./fx.js'); const viewer = await import('./viewer.js'); viewer.bindLenis(lenis);
  if (page === 'home') {
    const m = await import('./home.js');
    heroReady = m.initHome({ lenis, gsap, ScrollTrigger, fx }); enter = m.enterHero;
  }
  if (page === 'rooms') (await import('./rooms.js')).initRooms();
  if (page === 'room') (await import('./room.js')).initRoom({ gsap, ScrollTrigger });
  if (page === 'story' || page === 'dining') (await import('./extras.js')).initExtras(page, { gsap, ScrollTrigger });
  if (page === 'contact') initForm();
  attachPhotos();
  await welcome(heroReady, enter);
  themeShift(); fx.pointerFx(); marquees(); endExit(); curtain();
  const word = $('.footer__word'); if (word && !reduced) fx.kinetic(word, { from: 400, to: 900, radius: 360 });
  // fonts change line breaks: re-split once they are ready, and on width changes
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  let w = innerWidth; let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (innerWidth !== w) { w = innerWidth; $$('[data-lines].is-split').forEach((el) => { splitLines(el).forEach((n) => n.parentElement.classList.add('is-open')); }); } ScrollTrigger.refresh(); }, 250); });
}

function initForm() {
  const form = $('form.form'); if (!form) return;
  const toast = $('.toast');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    toast.classList.add('is-on'); setTimeout(() => toast.classList.remove('is-on'), 2600);
  });
}

boot();
