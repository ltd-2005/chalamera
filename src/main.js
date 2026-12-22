import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { img, MARQUEE_A, MARQUEE_B } from './data.js';
import * as ui from './ui.js';

gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduced) root.classList.add('reduced');
const page = document.body.dataset.page || 'home';

ui.grain();

/* ---------- nav state ---------- */
$$('.nav a, .menu__list a').forEach((a) => { const to = a.getAttribute('href').replace('.html', '').replace('index', 'home'); if (to === page || (page === 'room' && to === 'rooms')) a.setAttribute('aria-current', 'page'); });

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
// lines tip up from lying flat, hinged on their lower edge
const FLIP = { yPercent: 70, rotationX: -96, transformPerspective: 900, transformOrigin: '50% 100%' };
const RULED = '.row, .prow, .facts__row, .stat, .stops li, .growth__row, .day__row';
function revealAll(scope = document) {
  const all = (s) => $$(s, scope).filter((e) => !e.dataset.rv);
  all('[data-lines]').forEach((el) => {
    el.dataset.rv = '1';
    const nodes = splitLines(el);
    if (reduced) { nodes.forEach((n) => n.parentElement.classList.add('is-open')); return; }
    gsap.set(nodes, FLIP);
    const play = () => gsap.to(nodes, { yPercent: 0, rotationX: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09, onComplete: () => nodes.forEach((n) => n.parentElement.classList.add('is-open')) });
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: play });
  });
  all('[data-chars]').forEach((el) => {
    el.dataset.rv = '1';
    const chars = splitChars(el); if (reduced) { el.classList.add('is-open'); if (el.hasAttribute('data-doodle')) ui.doodle(chars); return; }
    gsap.set(chars, { ...FLIP, yPercent: 60 });
    let line = -1, top = null; const at = chars.map((c) => { const y = c.parentElement.offsetTop; if (y !== top) { top = y; line++; } return line; });
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(chars, { yPercent: 0, rotationX: 0, duration: 1.2, ease: 'expo.out', stagger: (i) => at[i] * 0.14 + i * 0.008, onComplete: () => { el.classList.add('is-open'); if (el.hasAttribute('data-doodle')) ui.doodle(chars); } }) });
  });
  all('[data-scrub]').forEach((el) => {
    el.dataset.rv = '1';
    const words = splitWords(el, 'sw'); if (reduced) return;
    gsap.set(words, { opacity: 0.14 });
    gsap.to(words, { opacity: 1, ease: 'none', stagger: 0.12, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 52%', scrub: 0.4 } });
  });
  // small text: plain copy flips up line by line, anything with parts inside is wiped open from the left
  all('[data-fade]').forEach((el) => {
    el.dataset.rv = '1'; if (reduced) return; const delay = +el.dataset.fade || 0;
    if (!el.children.length) {
      const nodes = splitLines(el); gsap.set(nodes, FLIP);
      ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(nodes, { yPercent: 0, rotationX: 0, duration: 1, ease: 'expo.out', stagger: 0.07, delay, onComplete: () => { el.innerHTML = originals.get(el); } }) });
    } else {
      gsap.set(el, { clipPath: 'inset(-20% 100% -20% 0%)' });
      ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(el, { clipPath: 'inset(-20% -2% -20% 0%)', duration: 1.2, ease: 'expo.inOut', delay, onComplete: () => { el.style.clipPath = ''; } }) });
    }
  });
  // round buttons open like an iris
  all('[data-pop]').forEach((el) => {
    el.dataset.rv = '1'; if (reduced) return; gsap.set(el, { clipPath: 'circle(0% at 50% 50%)' });
    ScrollTrigger.create({ trigger: el, start: 'top 94%', once: true, onEnter: () => gsap.to(el, { clipPath: 'circle(56% at 50% 50%)', duration: 1, ease: 'expo.inOut', onComplete: () => { el.style.clipPath = ''; } }) });
  });
  // hairlines draw across
  all(RULED).forEach((el) => { el.dataset.rv = '1'; el.classList.add('rl'); if (reduced) { el.classList.add('is-drawn'); return; } ScrollTrigger.create({ trigger: el, start: 'top 96%', once: true, onEnter: () => el.classList.add('is-drawn') }); });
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

/* ---------- one smooth light to dark shift, and a light header while a full-screen picture is behind it ---------- */
function themeShift() {
  let darkAt = 1e9, heroAt = -1; const shown = (q) => $$(q).find((e) => e.getClientRects().length);
  const set = () => { root.classList.toggle('is-dark', scrollY >= darkAt); root.classList.toggle('is-hero', scrollY < heroAt); };
  const measure = () => {
    const d = shown('[data-theme-start]') || $('.site-footer'); darkAt = d ? d.getBoundingClientRect().top + scrollY - innerHeight * 0.55 : 1e9;
    const r = shown('.room-hero'); heroAt = shown('.hero') ? innerHeight * 0.3 : r ? r.offsetHeight - 48 : -1; set();
  };
  ScrollTrigger.addEventListener('refresh', measure); lenis?.on('scroll', set); addEventListener('scroll', set, { passive: true }); measure();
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

/* ---------- end of page: the details slide off, the giant line and the round button stay ---------- */
function endExit() {
  const footer = $('.site-footer'); if (!footer) return;
  $('.footer__up', footer).addEventListener('click', () => (lenis ? lenis.scrollTo(0, { duration: 2.2 }) : scrollTo(0, 0)));
  if (reduced) return;
  const word = $('.footer__word', footer), pin = $('.footer__pin', footer);
  const tl = gsap.timeline({ scrollTrigger: { trigger: footer, start: 'top top', end: 'bottom bottom', scrub: 0.4, invalidateOnRefresh: true } });
  $$('[data-exit]', footer).forEach((p, i) => tl.to(p, { x: () => +p.dataset.exit * innerWidth, ease: 'power2.in', duration: 1 }, i * 0.07));
  tl.to(word, { y: () => -(pin.offsetHeight - word.offsetHeight) / 2 + 40, ease: 'power1.inOut', duration: 1.2 }, 0.2);
  [[$('.logo'), -60, 0], [$('.pill'), 0, -140], [$('.head__r'), 60, 0]].forEach(([el, x, y], i) => el && tl.to(el, { x: x + 'vw', y, ease: 'power2.in', duration: 0.9 }, 0.1 + i * 0.05));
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
      // the entry gate waits behind the cover on the first visit to the home page
      const gated = page === 'home' && !sessionStorage.getItem('ch-in');
      if (gated) root.classList.add('is-gate');
      const entered = gated ? ui.gate() : null;
      const go = () => { enter?.(); revealAll(); };
      const free = () => { root.classList.remove('is-gate'); lenis?.start(); ScrollTrigger.refresh(); resolve(); };
      const tl = gsap.timeline({ onComplete: () => { root.classList.remove('is-welcome'); if (!gated) free(); } });
      entered?.then(() => { go(); free(); });
      tl.to(mark, { yPercent: -50, opacity: 0, duration: 0.6, ease: 'expo.in' }, 0)
        .to([num, alt, $('.cover__ridge'), $('.cover__bar')], { opacity: 0, duration: 0.4 }, 0)
        .to(cover, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, 0.1)
        .add(() => { if (!gated) go(); }, 0.35);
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
  ui.menu(lenis); ui.sound(); ui.roundButtons(); themeShift();
  const fx = await import('./fx.js'); (await import('./grow.js')).bindGrow({ lenis, gsap, ScrollTrigger, content: () => { attachPhotos(); revealAll(); } }); const viewer = await import('./viewer.js'); viewer.bindLenis(lenis);
  if (page === 'home') {
    const m = await import('./home.js');
    heroReady = m.initHome({ lenis, gsap, ScrollTrigger, fx }); enter = m.enterHero;
  }
  if (page === 'gallery') (await import('./wall.js')).initWall();
  if (page === 'rooms') (await import('./rooms.js')).initRooms();
  if (page === 'room') (await import('./room.js')).initRoom({ gsap, ScrollTrigger });
  if (page === 'story') ui.toc(ScrollTrigger, lenis);
  if (page === 'story' || page === 'dining') (await import('./extras.js')).initExtras(page, { gsap, ScrollTrigger });
  if (page === 'contact') initForm();
  attachPhotos();
  await welcome(heroReady, enter);
  fx.pointerFx(); marquees(); endExit(); curtain();
  const word = $('.footer__word'); if (word && !reduced) fx.kinetic(word, { from: 200, to: 800, radius: 360 });
  // fonts change line breaks: re-split once they are ready, and on width changes
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  let w = innerWidth; let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (innerWidth !== w) { w = innerWidth; $$('[data-lines].is-split').filter((el) => el.querySelector('.lm.is-open')).forEach((el) => { splitLines(el).forEach((n) => n.parentElement.classList.add('is-open')); }); } ScrollTrigger.refresh(); }, 250); });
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
