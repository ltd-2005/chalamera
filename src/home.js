import { HOTEL, ROOMS, STRIPS, INDEX, img } from './data.js';
import { openRoom } from './grow.js';
import { growOnClick, pushRow, wirePush } from './rooms.js';
import { stripes } from './pixel.js';
import { ARROW, doodle } from './ui.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const pad = (n) => String(n).padStart(2, '0');
let heroParts = null; let G = null;

export function initHome({ gsap, ScrollTrigger, fx }) {
  G = gsap;
  const reduced = document.documentElement.classList.contains('reduced');

  // room rows: a red dot, a preview that follows the pointer, and a click that grows it into the room page
  $('#rows').innerHTML = ROOMS.map((r) => `
    <a class="row" href="room.html?r=${r.slug}" data-cursor data-room="${r.slug}">
      <span class="row__no">(${r.no})</span>
      <h3 class="row__name serif" data-lines>${r.name.join(' ')}</h3>
      <span class="row__from">${r.from}</span>
    </a>`).join('');
  const peek = $('.peek');
  peek.innerHTML = ROOMS.map((r) => `<img alt="" data-room="${r.slug}" src="${img(r.photos[0])}" decoding="async">`).join('');
  $$('.row').forEach((row) => growOnClick(row, row.dataset.room, () => (peek.classList.contains('is-on') ? peek : row)));

  // counted rows
  const index = $('#index');
  index.innerHTML = INDEX.map((x) => pushRow({ ...x, count: x.n, src: img(x.photo) })).join('');
  wirePush(index);

  // clock in the hotel's time zone
  const clock = $('.hero__clock');
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: HOTEL.tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tick = () => { clock.textContent = `${HOTEL.village} ${fmt.format(new Date())}`; };
  tick(); setInterval(tick, 1000);

  initStrips(gsap, reduced);

  // hero title: thin letters that grow heavy near the pointer
  const lines = $$('.hero__title .l');
  const cfg = [{ from: 200, to: 800 }, { from: 640, to: 160 }, { from: 200, to: 800 }];
  const chars = lines.map((l, i) => fx.kinetic(l, { ...cfg[i], radius: Math.max(180, innerWidth * 0.2) })).flatMap((k) => k.chars);
  const pick = $('.hero__pick'), rest = [$('.hero__meta'), $('.hero__lead')];
  if (!reduced) { gsap.set(chars, { yPercent: 70, rotationX: -96, transformPerspective: 900, transformOrigin: '50% 100%' }); gsap.set(rest, { clipPath: 'inset(0% 100% 0% 0%)' }); gsap.set(pick, { clipPath: 'inset(100% -20% -20% -20%)' }); }
  fx.depth($('.hero'), '[data-depth]', 34);

  // the oval cycles the five rooms; each slide brings its own light to the valley behind
  const oval = $('.oval'), oin = $('.oval__in'), go = $('.oval__go'), count = $('.hero__count'), cap = $('.oval__cap'); go.innerHTML = ARROW;
  const imgs = ROOMS.map((r) => { const im = new Image(); im.alt = ''; im.src = img(r.photos[0]); return im; });
  let h3 = null, idx = 0;
  const slide = (first) => {
    count.textContent = `(${pad(idx + 1)}/${pad(ROOMS.length)})`; cap.textContent = ROOMS[idx].name.join(' '); oval.href = `room.html?r=${ROOMS[idx].slug}`; h3?.mood(idx);
    const im = imgs[idx]; oin.append(im); if (!first) stripes(im, { n: 6, duration: 1.1 });
  };
  slide(true);
  setInterval(() => { if (!document.hidden && scrollY < innerHeight && $('.hero').getClientRects().length && !document.querySelector('.grow')) { idx = (idx + 1) % ROOMS.length; slide(); } }, 4500);
  oval.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); openRoom(ROOMS[idx].slug, oval); });
  go.addEventListener('click', () => openRoom(ROOMS[idx].slug, oval));

  const hero = $('.hero'), stage = $('.hero__stage'), canvas = $('.hero__gl');
  // the hero shrinks into a card while the page slides over it
  if (!reduced) gsap.fromTo(stage, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: () => `inset(${innerHeight * 0.13}px ${innerWidth * 0.09}px ${innerHeight * 0.13}px ${innerWidth * 0.09}px round 14px)`, ease: 'none', scrollTrigger: { trigger: '.page', start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true } });
  heroParts = { chars, pick, rest, reduced, h3: null };
  const ready = (async () => {
    try {
      const { startHero } = await import('./hero3d.js');
      h3 = await startHero(canvas); heroParts.h3 = h3; if (reduced) h3.clear(1);
      ScrollTrigger.create({ trigger: '.page', start: 'top bottom', end: 'top top', scrub: true, onUpdate: (s) => { h3.scroll(s.progress); h3.pause(s.progress >= 1); } });
      if (fx.fine() && !reduced) hero.addEventListener('pointermove', (e) => { h3.look(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); h3.touch(e.clientX / innerWidth, e.clientY / innerHeight); }, { passive: true });
    } catch (e) {
      console.warn('hero poster shown instead of 3D:', e && e.message);
      const poster = new Image(); poster.alt = ''; poster.className = 'hero__gl'; poster.src = img(1); canvas.replaceWith(poster);
    }
  })();

  // sections further down are built in the background while the cover plays
  import('./gallery.js').then((m) => m.initMosaic());
  import('./charts.js').then((m) => m.initNumbers());
  import('./map.js').then((m) => m.initRoute());
  return ready;
}

/* strips: one in colour, the others faded; the title carries small drawings on its letters */
function initStrips(gsap, reduced) {
  const box = $('.strips'), row = $('.strips__row'), mode = $('.strips__mode'), prev = $('.strips__prev'), next = $('.strips__next');
  prev.classList.add('rb--back'); prev.innerHTML = ARROW; next.innerHTML = ARROW;
  row.innerHTML = STRIPS.map((s, i) => `<div class="strip" data-i="${i}" role="button" tabindex="0" aria-label="${s.title}"><img alt="" loading="lazy" decoding="async" src="${img(s.n)}"></div>`).join('');
  const strips = $$('.strip', row); let active = -1;
  const title = $('.strips__title'), line = $('.strips__line'), pos = $('.strips__pos');
  const place = () => { row.style.transform = `translate3d(${-(strips[active].offsetLeft - parseFloat(getComputedStyle(row).paddingLeft))}px,0,0)`; };
  function set(i) {
    i = (i + strips.length) % strips.length; if (i === active) return; active = i;
    strips.forEach((s, k) => s.classList.toggle('is-active', k === active)); place(); setTimeout(place, 1050);
    title.innerHTML = STRIPS[active].title.split(' ').map((w) => `<span class="cw">${[...w].map((c) => `<span class="ci" data-c="${c}">${c}</span>`).join('')}</span>`).join(' ');
    line.textContent = STRIPS[active].line; pos.textContent = `(${pad(active + 1)}/${pad(strips.length)})`;
    const chars = $$('.ci', title); const seen = active; const opened = () => { if (seen === active) { $$('.cw', title).forEach((w) => { w.style.overflow = 'visible'; }); doodle(chars); } };
    if (reduced) { opened(); return; }
    gsap.fromTo(chars, { yPercent: 60, rotationX: -96, transformPerspective: 900, transformOrigin: '50% 100%' }, { yPercent: 0, rotationX: 0, duration: 0.9, ease: 'expo.out', stagger: 0.02, onComplete: opened });
    gsap.fromTo(line, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.inOut' });
  }
  let timer; const auto = () => { clearInterval(timer); if (!reduced) timer = setInterval(() => set(active + 1), 5200); };
  const pickOne = (i) => { set(i); auto(); };
  strips.forEach((s, i) => { s.addEventListener('click', () => pickOne(i)); s.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickOne(i); } }); });
  prev.addEventListener('click', () => pickOne(active - 1)); next.addEventListener('click', () => pickOne(active + 1));
  mode.addEventListener('click', () => { const on = box.classList.toggle('is-single'); mode.setAttribute('aria-pressed', on); $('span', mode).textContent = on ? 'Strips' : 'Single'; place(); setTimeout(place, 1050); });
  new IntersectionObserver(([e]) => { if (e.isIntersecting) auto(); else clearInterval(timer); }, { threshold: 0.3 }).observe(box);
  set(0); addEventListener('resize', place);
}

// plays when the cover, or the entry gate, lifts
export function enterHero() {
  if (!heroParts || !G) return; const { chars, pick, rest, reduced } = heroParts; if (reduced) return;
  const o = { v: 0 }; G.to(o, { v: 1, duration: 2.6, ease: 'power1.inOut', onUpdate: () => heroParts.h3?.clear(o.v) });
  G.to(chars, { yPercent: 0, rotationX: 0, duration: 1.4, ease: 'expo.out', stagger: 0.03, delay: 0.35 });
  G.to(rest, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut', stagger: 0.12, delay: 0.8, clearProps: 'clipPath' });
  G.to(pick, { clipPath: 'inset(-20% -20% -20% -20%)', duration: 1.4, ease: 'expo.inOut', delay: 0.7, clearProps: 'clipPath' });
}
