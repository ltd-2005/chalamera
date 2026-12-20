import { HOTEL, ROOMS, ROOM_ITEMS, STRIPS, img } from './data.js';
import { openViewer } from './viewer.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const pad = (n) => String(n).padStart(2, '0');
let heroParts = null; let G = null;

export function initHome({ lenis, gsap, ScrollTrigger, fx }) {
  G = gsap;
  const reduced = document.documentElement.classList.contains('reduced');

  // room rows open the room viewer (a click keeps the page; modifier clicks still open the room page)
  $('#rows').innerHTML = ROOMS.map((r) => `
    <a class="row" href="room.html?r=${r.slug}" data-cursor data-room="${r.slug}">
      <span class="row__no">(${r.no})</span>
      <h3 class="row__name serif" data-lines>${r.name.join(' ')}</h3>
      <span class="row__from">${r.from}</span>
    </a>`).join('');
  $('.peek').innerHTML = ROOMS.map((r) => `<img alt="" data-room="${r.slug}" src="${img(r.photos[0])}" decoding="async">`).join('');
  $$('.row').forEach((row, i) => row.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation(); $('.peek').classList.remove('is-on'); openViewer(ROOM_ITEMS, i, row);
  }, true));

  // clock in the hotel's time zone
  const clock = $('.hero__clock');
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: HOTEL.tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tick = () => { clock.textContent = `${HOTEL.village} ${fmt.format(new Date())}`; };
  tick(); setInterval(tick, 1000);

  // strips
  const row = $('.strips__row');
  row.innerHTML = STRIPS.map((s, i) => `<div class="strip" data-i="${i}" role="button" tabindex="0" aria-label="${s.title}"><img alt="" loading="lazy" decoding="async" src="${img(s.n)}"></div>`).join('');
  const strips = $$('.strip', row); let active = 0;
  const title = $('.strips__title'); const line = $('.strips__line'); const pos = $('.strips__pos');
  function setStrip(i) {
    active = (i + strips.length) % strips.length;
    strips.forEach((s, k) => s.classList.toggle('is-active', k === active));
    const el = strips[active];
    const x = el.offsetLeft - parseFloat(getComputedStyle(row).paddingLeft);
    row.style.transform = `translate3d(${-x}px,0,0)`;
    gsap.fromTo([title, line], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.05 });
    title.textContent = STRIPS[active].title; line.textContent = STRIPS[active].line; pos.textContent = `${pad(active + 1)} / ${pad(strips.length)}`;
  }
  strips.forEach((s, i) => { s.addEventListener('click', () => setStrip(i)); s.addEventListener('keydown', (e) => { if (e.key === 'Enter') setStrip(i); }); });
  $('.strips__prev').addEventListener('click', () => setStrip(active - 1));
  $('.strips__next').addEventListener('click', () => setStrip(active + 1));
  let timer; const auto = () => { clearInterval(timer); timer = setInterval(() => setStrip(active + 1), 5200); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) auto(); else clearInterval(timer); }, { threshold: 0.3 }).observe($('.strips'));
  setStrip(0);
  addEventListener('resize', () => setStrip(active));

  // hero: per-letter weight follows the pointer, the ridge draws in, layers drift at different depths
  const hero = $('.hero');
  const lines = $$('.hero__title .l');
  const cfg = [{ from: 400, to: 900 }, { from: 800, to: 480 }, { from: 400, to: 900 }];
  const ks = lines.map((l, i) => fx.kinetic(l, { ...cfg[i], radius: Math.max(180, innerWidth * 0.2) }));
  const ridge = $$('.hero__ridge path');
  ridge.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = reduced ? 0 : L; });
  const chars = ks.flatMap((k) => k.chars);
  const quiet = [$('.oval'), $('.oval__go'), $('.hero__meta')];
  if (!reduced) { gsap.set(chars, { yPercent: 118, rotate: 6 }); gsap.set(quiet, { opacity: 0 }); gsap.set($('.oval'), { y: 60 }); }
  heroParts = { chars, ridge, quiet, reduced };
  fx.depth(hero, '[data-depth]', 34);

  // hero 3D: scroll moves the camera, the pointer nudges it
  const canvas = $('.oval canvas');
  let h3 = null; let idx = 0;
  const count = $('.hero__count'); const cap = $('.oval__cap');
  const setSlide = () => { count.textContent = `(${pad(idx + 1)}/${pad(ROOMS.length)})`; cap.textContent = ROOMS[idx].name.join(' '); h3?.mood(idx); };
  setSlide();
  const ready = (async () => {
    try {
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) throw new Error('no webgl');
      const { startHero } = await import('./hero3d.js');
      h3 = await startHero(canvas);
      ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => h3.scroll(s.progress) });
      if (fx.fine()) addEventListener('pointermove', (e) => { if (scrollY < innerHeight) h3.look(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); }, { passive: true });
    } catch (e) {
      console.warn('hero3d fallback:', e && e.message);
      const poster = new Image(); poster.alt = ''; poster.src = img(1); $('.oval').prepend(poster); canvas.remove();
    }
    setInterval(() => { if (!document.hidden) { idx = (idx + 1) % ROOMS.length; setSlide(); } }, 4500);
  })();

  // sections further down are built in the background while the cover plays
  import('./gallery.js').then((m) => m.initMosaic());
  import('./charts.js').then((m) => m.initNumbers());
  import('./map.js').then((m) => m.initRoute());
  return ready;
}

// plays when the cover lifts
export function enterHero() {
  if (!heroParts || !G) return; const { chars, ridge, quiet, reduced } = heroParts;
  if (reduced) return;
  G.to(chars, { yPercent: 0, rotate: 0, duration: 1.4, ease: 'expo.out', stagger: 0.032 });
  G.to(ridge, { strokeDashoffset: 0, duration: 2.6, ease: 'power2.inOut', stagger: 0.25, delay: 0.2 });
  G.to(quiet, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.12, delay: 0.7 });
}
