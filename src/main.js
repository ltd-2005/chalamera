import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { HOTEL, ROOMS, STRIPS, PHOTOS, img, MARQUEE_A, MARQUEE_B } from './data.js';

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
if (root.classList.contains('is-welcome')) lenis?.stop();

/* ---------- image helpers: photos fade in only after decode ---------- */
function photo(id, alt = '') {
  const im = new Image();
  im.alt = alt; im.decoding = 'async'; im.src = img(id);
  im.decode().then(() => im.classList.add('is-in')).catch(() => {});
  return im;
}
const attachPhotos = () => $$('[data-photo]:not([data-done])').forEach((el) => { el.dataset.done = '1'; el.append(photo(+el.dataset.photo, el.dataset.alt || '')); });
attachPhotos();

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
      if (/^\s+$/.test(w)) { if (prev) prev.dataset.sp = '1'; else frag.append(' '); return; }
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

/* ---------- reveals ---------- */
const hold = []; // reveals wait for the welcome cover
function revealAll() {
  $$('[data-lines]').forEach((el) => {
    const nodes = splitLines(el);
    if (reduced) { nodes.forEach((n) => n.parentElement.classList.add('is-open')); return; }
    gsap.set(nodes, { yPercent: 112 });
    const play = () => gsap.to(nodes, { yPercent: 0, duration: 1.05, ease: 'expo.out', stagger: 0.07, onComplete: () => nodes.forEach((n) => n.parentElement.classList.add('is-open')) });
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: play });
  });
  $$('[data-fade]').forEach((el) => {
    if (reduced) return;
    gsap.set(el, { opacity: 0, y: 24 });
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', delay: +el.dataset.fade || 0 }) });
  });
  $$('[data-img]').forEach((el) => {
    if (reduced) return;
    const inner = $('img', el);
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => el.classList.add('is-in') });
  });
}

/* ---------- one smooth light to dark shift ---------- */
function themeShift() {
  const dark = $('[data-theme-start]') || $('.site-footer'); if (!dark) return;
  const set = (st) => root.classList.toggle('is-dark', st.scroll() >= st.start - 1);
  ScrollTrigger.create({ trigger: dark, start: 'top 55%', end: 'max', onUpdate: set, onRefresh: set });
}

/* ---------- cursor + room preview (follow the pointer exactly) ---------- */
function pointerFx() {
  const cur = $('.cursor'); const peek = $('.peek');
  if (!cur || matchMedia('(hover: none)').matches) return;
  const peekImgs = peek ? $$('img', peek) : [];
  window.addEventListener('pointermove', (e) => {
    cur.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    if (peek) peek.style.transform = `translate(${e.clientX - peek.offsetWidth / 2}px, ${e.clientY - peek.offsetHeight / 2}px)`;
  }, { passive: true });
  $$('[data-cursor]').forEach((row) => {
    row.addEventListener('pointerenter', () => {
      cur.classList.add('is-on');
      if (peek) { peekImgs.forEach((im) => im.classList.toggle('is-on', im.dataset.room === row.dataset.room)); peek.classList.add('is-on'); }
    });
    row.addEventListener('pointerleave', () => { cur.classList.remove('is-on'); peek?.classList.remove('is-on'); });
  });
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

/* ---------- welcome cover ---------- */
function welcome(heroReady) {
  const cover = $('.cover'); const mark = $('.cover__mark');
  if (!root.classList.contains('is-welcome')) { revealAll(); return Promise.resolve(); }
  const done = () => { sessionStorage.setItem('ch-welcome', '1'); };
  return new Promise((resolve) => {
    let finished = false;
    const finish = () => {
      if (finished) return; finished = true; done();
      gsap.to(cover, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'power3.inOut', onComplete: () => { root.classList.remove('is-welcome'); lenis?.start(); } });
      revealAll(); resolve();
    };
    $('.cover__skip').addEventListener('click', finish);
    Promise.all([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]).then(() => {
      gsap.to(mark, { opacity: 1, duration: 0.6 });
      Promise.race([heroReady, new Promise((r) => setTimeout(r, 4500))]).then(() => setTimeout(finish, 600));
    });
  });
}

/* ---------- page modules ---------- */
async function boot() {
  let heroReady = Promise.resolve();
  if (page === 'home') {
    const m = await import('./home.js');
    heroReady = m.initHome({ lenis, gsap, ScrollTrigger });
  }
  if (page === 'rooms') (await import('./rooms.js')).initRooms();
  if (page === 'room') (await import('./room.js')).initRoom();
  if (page === 'contact') initForm();
  attachPhotos();
  await welcome(heroReady);
  themeShift(); pointerFx(); marquees(); endExit();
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
