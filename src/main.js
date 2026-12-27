import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { photoOf, formatReady } from './data.js';
import { setPhoto, coverWidth, preview, firstScreen, firstScreenIs } from './photo.js';
import { scrollbar } from './scrollbar.js';
import { marquees } from './marquee.js';
import { footer } from './footer.js';
import * as ui from './ui.js';

gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduced) root.classList.add('reduced');
const page = document.body.dataset.page || 'home';

// asks for the two fonts by name: document.fonts.ready can settle before the browser has started on them, and lines would then break in the wrong places
const fontsIn = Promise.all(['1em "Fraunces Variable"', '1em "Instrument Sans Variable"'].map((f) => document.fonts.load(f))).catch(() => {});

/* ---------- nav state ---------- */
$$('.nav a, .menu__list a').forEach((a) => { const to = a.getAttribute('href').replace('.html', '').replace('index', 'home'); if (to === page || (page === 'room' && to === 'rooms')) a.setAttribute('aria-current', 'page'); });

/* ---------- smooth scroll: one clock for Lenis, ScrollTrigger and pointer effects ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
  lenis.on('scroll', (l) => { if (l.isScrolling === 'smooth') ScrollTrigger.update(); });
  gsap.ticker.add((t) => lenis.raf(t * 1000), false, true); // first in the frame, before anything has written a style
  ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.ticker.lagSmoothing(0);
  // while Lenis glides, ScrollTrigger runs once per frame from lenis, not from native scroll too
  window.addEventListener('scroll', (e) => { if (lenis.isScrolling === 'smooth') e.stopImmediatePropagation(); }, true);
}
lenis?.stop();
history.scrollRestoration = 'manual'; scrollTo(0, 0);
scrollbar(lenis);

/* ---------- image helpers: photos fade in only after decode ---------- */
function photo(id, alt, width, first) {
  const im = new Image();
  im.alt = alt; im.decoding = 'async'; im.fetchPriority = first ? 'high' : 'low'; setPhoto(im, id, width);
  const ready = im.decode().catch(() => {}).then(() => im.classList.add('is-in'));
  return [im, ready];
}
// The photos on the first screen load first and alone. Then come those within a screen and a half, and once the page is quiet
// the rest follow, nearest first, three at a time.
const attach = (el, first) => { if (el.dataset.done === '2') return null; el.dataset.done = '2'; near.unobserve(el); const [im, ready] = photo(el.dataset.photo, el.dataset.alt ?? (el.closest('a, button') ? '' : photoOf(el.dataset.photo).title), coverWidth(el, el.dataset.photo), first); el.append(im); return ready; };
const away = (el) => { const r = el.getBoundingClientRect(); return Math.max(0, r.top - innerHeight, -r.bottom); };
const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) attach(e.target, !away(e.target)); }), { rootMargin: '150% 0px' });
let started = false;
const attachPhotos = () => { if (started) $$('[data-photo]:not([data-done])').forEach((el) => { el.dataset.done = '1'; preview(el, el.dataset.photo); near.observe(el); }); };
function startPhotos(heroReady) {
  $$('[data-photo]').forEach((el) => preview(el, el.dataset.photo));
  const now = $$('[data-photo]').filter((el) => el.getClientRects().length && !away(el)).map((el) => attach(el, true));
  firstScreenIs(Promise.race([Promise.all([heroReady, ...now]), new Promise((r) => setTimeout(r, 2500))]));
  firstScreen.then(() => { started = true; root.classList.add('is-settled'); attachPhotos(); if (document.readyState === 'complete') setTimeout(loadRest, 1200); else addEventListener('load', () => setTimeout(loadRest, 1200), { once: true }); });
}
async function loadRest() {
  if (navigator.connection?.saveData) return;
  const next = () => $$('[data-photo][data-done="1"]').filter((el) => el.getClientRects().length).map((el) => [away(el), el]).sort((a, b) => a[0] - b[0])[0]?.[1];
  await Promise.all([0, 1, 2].map(async () => { for (let el = next(); el; el = next()) await attach(el); }));
  $$('img[loading="lazy"]').forEach((im) => { im.loading = 'eager'; });
}
// sections built after the first paint announce themselves
document.addEventListener('ch:content', () => { attachPhotos(); revealAll(); });

/* ---------- split text into masked lines (room above and below the glyphs) ---------- */
const originals = new Map();
function splitLines(el) {
  if (!originals.has(el)) originals.set(el, el.innerHTML);
  el.innerHTML = originals.get(el);
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts = []; while (walker.nextNode()) texts.push(walker.currentNode);
  let prev = null; // the word before, also across a change of emphasis
  texts.forEach((t) => {
    const frag = document.createDocumentFragment(); const mark = t.parentElement.closest('b'); // bold and accent words keep their look once they move into a line
    t.textContent.split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) { if (prev) prev.dataset.sp = '1'; frag.append(' '); return; }
      const s = document.createElement('span'); s.className = 'w'; if (mark && el.contains(mark)) s.classList.add('b', ...mark.classList); s.style.display = 'inline-block'; s.textContent = w; frag.append(s); prev = s;
    });
    t.replaceWith(frag);
  });
  $$('b', el).forEach((b) => b.replaceWith(...b.childNodes)); // the words carry the emphasis now, so a line never starts inside a bold tag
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
const FLAT = { yPercent: 0, rotationX: 0, ease: 'expo.out', clearProps: 'transform,transformOrigin' };
// until then they wait below their mask, untilted: anything tilted in 3D holds a graphics layer of its own, on every frame of the scroll
const WAIT = { yPercent: 145 };
const RULED = '.row, .prow, .facts__row, .stat, .stops li, .growth__row, .day__row';
function revealAll(scope = document) {
  const all = (s) => $$(s, scope).filter((e) => !e.dataset.rv);
  all('[data-lines]').forEach((el) => {
    el.dataset.rv = '1';
    const nodes = splitLines(el);
    if (reduced) { nodes.forEach((n) => n.parentElement.classList.add('is-open')); return; }
    gsap.set(nodes, WAIT);
    const play = () => gsap.fromTo(nodes, FLIP, { ...FLAT, duration: 1.2, stagger: 0.09, onComplete: () => nodes.forEach((n) => n.parentElement.classList.add('is-open')) });
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: play });
  });
  all('[data-chars]').forEach((el) => {
    el.dataset.rv = '1';
    const chars = splitChars(el); if (reduced) { el.classList.add('is-open'); return; }
    gsap.set(chars, WAIT);
    let line = -1, top = null; const at = chars.map((c) => { const y = c.parentElement.offsetTop; if (y !== top) { top = y; line++; } return line; });
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.fromTo(chars, { ...FLIP, yPercent: 60 }, { ...FLAT, duration: 1.2, stagger: (i) => at[i] * 0.14 + i * 0.008, onComplete: () => { el.classList.add('is-open'); } }) });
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
      const nodes = splitLines(el); gsap.set(nodes, WAIT);
      ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.fromTo(nodes, FLIP, { ...FLAT, duration: 1, stagger: 0.07, delay, onComplete: () => { el.innerHTML = originals.get(el); } }) });
    } else {
      gsap.set(el, { clipPath: 'inset(-20% 100% -20% 0%)' });
      ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(el, { clipPath: 'inset(-20% -2% -20% 0%)', duration: 1.2, ease: 'expo.inOut', delay, onComplete: () => { el.style.clipPath = ''; } }) });
    }
  });
  // buttons are wiped open
  all('[data-pop]').forEach((el) => {
    el.dataset.rv = '1'; if (reduced) return; gsap.set(el, { clipPath: 'inset(0% 100% 0% 0%)' });
    ScrollTrigger.create({ trigger: el, start: 'top 94%', once: true, onEnter: () => gsap.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.inOut', onComplete: () => { el.style.clipPath = ''; } }) });
  });
  // hairlines draw across
  all(RULED).forEach((el) => { el.dataset.rv = '1'; el.classList.add('rl'); if (reduced) { el.classList.add('is-drawn'); return; } ScrollTrigger.create({ trigger: el, start: 'top 96%', once: true, onEnter: () => el.classList.add('is-drawn') }); });
  all('[data-img]').forEach((el, k) => {
    el.dataset.rv = '1'; if (reduced) { el.style.clipPath = 'none'; return; }
    const v = CLIP[el.dataset.v] ? el.dataset.v : VARIANTS[k % VARIANTS.length]; const [from, to] = CLIP[v];
    gsap.set(el, { clipPath: from });
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => {
      const inner = $('img', el);
      // both ends in full: the browser shortens equal sides, and the shape would then open from one edge
      gsap.fromTo(el, { clipPath: from }, { clipPath: to, duration: 1.5, ease: 'expo.inOut', onComplete: () => { el.style.clipPath = 'none'; el.classList.add('is-done'); } });
      if (inner) gsap.fromTo(inner, { scale: 1.28 }, { scale: 1, duration: 2, ease: 'expo.out' });
    } });
  });
}

/* ---------- one smooth light to dark shift, and a light header while a full-screen picture is behind it ---------- */
function themeShift() {
  let darkAt = 1e9, heroAt = -1; const shown = (q) => $$(q).find((e) => e.getClientRects().length);
  // the new colour fades in on a sheet behind the content, which costs no restyling; the text changes once, on the way
  const hosts = $$('.tone'); let dark = false, flip = 0;
  const tone = (v) => {
    if (v === dark) return; dark = v; const time = reduced ? 0 : 620;
    hosts.forEach((h) => {
      const i = document.createElement('i'); i.classList.toggle('is-night', v); h.append(i);
      i.animate([{ opacity: 0 }, { opacity: 1 }], { duration: time, easing: 'ease-in-out' }).onfinish = () => { while (i.previousSibling) i.previousSibling.remove(); if (!v) i.remove(); }; // the page itself is light
    });
    clearTimeout(flip); flip = setTimeout(() => root.classList.toggle('is-dark', v), time * 0.42);
  };
  const set = (l) => { const y = l?.animatedScroll ?? scrollY; tone(y >= darkAt); root.classList.toggle('is-hero', y < heroAt); };
  const measure = () => {
    const d = shown('[data-theme-start]') || $('.site-footer'); darkAt = d ? d.getBoundingClientRect().top + scrollY - innerHeight * 0.55 : 1e9;
    const r = shown('.room-hero'); heroAt = shown('.hero') ? innerHeight * 0.3 : r ? r.offsetHeight - 48 : -1; set();
  };
  ScrollTrigger.addEventListener('refresh', measure); lenis?.on('scroll', (l) => { if (l.isScrolling === 'smooth') set(l); }); addEventListener('scroll', () => set(), { passive: true }); measure();
}

/* ---------- loading cover: three seconds on a first load and on every reload ---------- */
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
    Promise.race([fontsIn, new Promise((r) => setTimeout(r, 1200))]).then(() => {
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

/* ---------- between pages: a dark wipe closes over this page and opens on the next one, without the loader ---------- */
async function arrive(heroReady, enter) {
  const c = $('.curtain'); await Promise.race([Promise.all([heroReady, fontsIn]), new Promise((r) => setTimeout(r, 1500))]);
  await new Promise((r) => {
    gsap.fromTo(c, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: reduced ? 0.01 : 0.7, ease: 'expo.inOut', onComplete: r });
    gsap.delayedCall(reduced ? 0 : 0.2, () => { enter?.(); revealAll(); });
  });
  root.classList.remove('is-arriving'); c.style.clipPath = ''; lenis?.start(); ScrollTrigger.refresh();
}
function curtain() {
  const c = $('.curtain'); if (!c) return;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || a.target || a.hasAttribute('download')) return;
    if (u.hash && u.pathname === location.pathname) return;
    e.preventDefault(); lenis?.stop();
    gsap.fromTo(c, { clipPath: 'inset(100% 0 0 0)', display: 'block' }, { clipPath: 'inset(0% 0 0 0)', duration: reduced ? 0.01 : 0.55, ease: 'expo.inOut', onComplete: () => { sessionStorage.setItem('ch-nav', '1'); location.href = a.href; } });
  });
  addEventListener('pageshow', (e) => { if (!e.persisted) return; sessionStorage.removeItem('ch-nav'); gsap.set(c, { display: 'none' }); lenis?.start(); });
}

/* ---------- page modules ---------- */
async function boot() {
  let heroReady = Promise.resolve(); let enter = null;
  ui.menu(lenis); ui.sound(); themeShift();
  const extra = { home: () => import('./home.js'), gallery: () => import('./wall.js'), rooms: () => import('./rooms.js'), room: () => import('./room.js'), story: () => import('./extras.js'), dining: () => import('./extras.js') }[page];
  const [fx, grow, viewer, own] = await Promise.all([import('./fx.js'), import('./grow.js'), import('./viewer.js'), extra?.(), formatReady]);
  grow.bindGrow({ lenis, gsap, ScrollTrigger, content: () => { attachPhotos(); revealAll(); } }); viewer.bindLenis(lenis);
  if (page === 'home') {
    heroReady = own.initHome({ lenis, gsap, ScrollTrigger, fx }); enter = own.enterHero;
  }
  if (page === 'gallery') own.initWall();
  if (page === 'rooms') own.initRooms();
  if (page === 'room') heroReady = own.initRoom({ gsap, ScrollTrigger });
  if (page === 'story') ui.toc(ScrollTrigger, lenis);
  if (page === 'story' || page === 'dining') own.initExtras(page, { gsap, ScrollTrigger });
  if (page === 'contact') initForm();
  startPhotos(heroReady);
  marquees(lenis);
  await (root.classList.contains('is-welcome') ? welcome : arrive)(heroReady, enter);
  fx.pointerFx(lenis); footer({ gsap, lenis, reduced }); curtain();
  // fonts change line breaks: re-split once they are ready, and on width changes
  fontsIn.then(() => ScrollTrigger.refresh());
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

// returning visitors get photos and fonts from their own disk (GitHub Pages asks again after ten minutes)
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.top === window) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
