import { HOTEL, ROOMS, STRIPS, INDEX, img } from './data.js';
import { setPhoto, firstScreen } from './photo.js';
import { openRoom } from './grow.js';
import { pushRow, wirePush } from './rooms.js';
import { swipe } from './pixel.js';
import { ARROW } from './ui.js';
import { snow } from './footer.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const pad = (n) => String(n).padStart(2, '0');
let heroParts = null; let G = null;

export function initHome({ gsap, ScrollTrigger }) {
  G = gsap;
  const reduced = document.documentElement.classList.contains('reduced');

  // counted rows
  const index = $('#index');
  index.innerHTML = INDEX.map((x) => pushRow({ ...x, count: x.n, src: img(x.photo, 's') })).join('');
  wirePush(index);

  // clock in the hotel's time zone
  const clock = $('.hero__clock');
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: HOTEL.tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tick = () => { clock.textContent = `${HOTEL.village} ${fmt.format(new Date())}`; };
  tick(); setInterval(tick, 1000);

  initStrips(gsap, reduced);

  // hero title: each line is split into letters for the entrance only; it does not react to the mouse
  const chars = $$('.hero__title .l').flatMap((l) => {
    const text = l.textContent.trim(); l.innerHTML = `<span class="lm"><span class="li">${[...text].map((c) => (c === ' ' ? ' ' : `<span class="kch">${c}</span>`)).join('')}</span></span>`; return $$('.kch', l);
  });
  const pick = $('.hero__pick'), rest = [$('.hero__meta'), $('.hero__lead')];
  if (!reduced) { gsap.set(chars, { yPercent: 70, rotationX: -96, transformPerspective: 900, transformOrigin: '50% 100%' }); gsap.set(rest, { clipPath: 'inset(0% 100% 0% 0%)' }); gsap.set(pick, { clipPath: 'inset(100% -20% -20% -20%)' }); }

  // the oval cycles the five rooms; each slide brings its own light to the house behind
  const oval = $('.oval'), oin = $('.oval__in'), go = $('.oval__go'), count = $('.hero__count'), cap = $('.oval__cap'); go.innerHTML = ARROW;
  const imgs = ROOMS.map((r, i) => { const im = new Image(); im.alt = ''; const fill = () => setPhoto(im, r.photos[0], 480); if (i) firstScreen.then(fill); else fill(); return im; });
  let photo = null, idx = 0;
  const slide = (first) => {
    count.textContent = `(${pad(idx + 1)}/${pad(ROOMS.length)})`; cap.textContent = ROOMS[idx].name.join(' '); oval.href = `room.html?r=${ROOMS[idx].slug}`; photo?.mood(idx);
    const im = imgs[idx]; if (first) oin.append(im); else swipe(oin, im, { duration: 1.1 });
  };
  slide(true);
  setInterval(() => { if (!document.hidden && scrollY < innerHeight && $('.hero').getClientRects().length && !document.querySelector('.grow')) { idx = (idx + 1) % ROOMS.length; slide(); } }, 4500);
  oval.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); openRoom(ROOMS[idx].slug, oval); });
  go.addEventListener('click', () => openRoom(ROOMS[idx].slug, oval));

  const hero = $('.hero'), stage = $('.hero__stage'), canvas = $('.hero__gl');
  // the hero shrinks into a card while the page slides over it
  if (!reduced) gsap.fromTo(stage, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: () => `inset(${innerHeight * 0.13}px ${innerWidth * 0.09}px ${innerHeight * 0.13}px ${innerWidth * 0.09}px round 14px)`, ease: 'none', scrollTrigger: { trigger: '.page', start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true } });
  heroParts = { chars, pick, rest, reduced, photo: null };
  const ready = (async () => {
    try {
      const { startHero } = await import('./hero.js');
      photo = await startHero(canvas); heroParts.photo = photo; photo.mood(idx); if (reduced) photo.still();
      ScrollTrigger.create({ trigger: '.page', start: 'top bottom', end: 'top top', scrub: true, onUpdate: (s) => { photo.scroll(s.progress); photo.pause(s.progress >= 1); hero.classList.toggle('is-covered', s.progress >= 1); } });
    } catch (e) {
      console.warn('plain hero photo shown:', e && e.message);
      const poster = new Image(); poster.alt = ''; poster.className = 'hero__gl'; poster.src = img('house-blue'); canvas.replaceWith(poster);
    }
  })();

  // sections further down are built in the background while the cover plays
  import('./gallery.js').then((m) => m.initMosaic());
  import('./stats.js').then((m) => m.initStats());
  import('./map.js').then((m) => m.initRoute());
  return ready;
}

/* strips: one in colour, the others faded */
function initStrips(gsap, reduced) {
  const box = $('.strips'), row = $('.strips__row'), mode = $('.strips__mode'), prev = $('.strips__prev'), next = $('.strips__next');
  prev.classList.add('ib--back'); prev.innerHTML = ARROW; next.innerHTML = ARROW;
  row.innerHTML = STRIPS.map((s, i) => `<div class="strip" data-i="${i}" role="button" tabindex="0" aria-label="${s.title}"><img alt="" decoding="async" loading="lazy"></div>`).join('');
  const strips = $$('.strip', row); let active = -1; strips.forEach((s, i) => setPhoto(s.firstChild, STRIPS[i].n, 380));
  const title = $('.strips__title'), line = $('.strips__line'), pos = $('.strips__pos');
  // the selected strip stands in the middle of the screen, two neighbours on each side; the one that goes round the back fades in
  const n = strips.length, half = Math.floor(n / 2); const clamp = (a, v, b) => Math.max(a, Math.min(b, v)); const at = [];
  const place = (instant) => {
    const w = box.clientWidth, idle = clamp(54, w * 0.07, 120), wide = clamp(150, w * 0.2, 330), gap = parseFloat(getComputedStyle(row).columnGap) || 20;
    strips.forEach((s, k) => {
      const d = ((k - active + half + n) % n) - half; const x = d && Math.sign(d) * ((wide + idle) / 2 + gap + (Math.abs(d) - 1) * (idle + gap));
      const round = instant || at[k] === undefined || Math.abs(d - at[k]) > half;
      if (round) s.style.transition = 'none'; s.style.setProperty('--x', `${x}px`);
      if (round) { s.offsetWidth; s.style.transition = ''; if (!instant && at[k] !== undefined && !reduced) s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease' }); }
      at[k] = d;
    });
  };
  function set(i) {
    i = (i + strips.length) % strips.length; if (i === active) return; active = i;
    strips.forEach((s, k) => s.classList.toggle('is-active', k === active)); place();
    title.innerHTML = STRIPS[active].title.split(' ').map((w) => `<span class="cw">${[...w].map((c) => `<span class="ci">${c}</span>`).join('')}</span>`).join(' ');
    line.textContent = STRIPS[active].line; pos.textContent = `(${pad(active + 1)}/${pad(strips.length)})`;
    const chars = $$('.ci', title); const seen = active; const opened = () => { if (seen === active) { $$('.cw', title).forEach((w) => { w.style.overflow = 'visible'; }); } };
    if (reduced) { opened(); return; }
    gsap.fromTo(chars, { yPercent: 60, rotationX: -96, transformPerspective: 900, transformOrigin: '50% 100%' }, { yPercent: 0, rotationX: 0, duration: 0.9, ease: 'expo.out', stagger: 0.02, clearProps: 'transform,transformOrigin', onComplete: opened });
    gsap.fromTo(line, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.inOut' });
  }
  let timer; const auto = () => { clearInterval(timer); if (!reduced) timer = setInterval(() => set(active + 1), 5200); };
  const pickOne = (i) => { set(i); auto(); };
  strips.forEach((s, i) => { s.addEventListener('click', () => pickOne(i)); s.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickOne(i); } }); });
  prev.addEventListener('click', () => pickOne(active - 1)); next.addEventListener('click', () => pickOne(active + 1));
  mode.addEventListener('click', () => { const on = box.classList.toggle('is-single'); mode.setAttribute('aria-pressed', on); strips.forEach((s) => { s.firstChild.sizes = on ? '100vw' : '380px'; }); const t = $('.btn__t', mode); t.textContent = t.dataset.text = on ? 'Show all five' : 'One at a time'; });
  new IntersectionObserver(([e]) => { if (e.isIntersecting) auto(); else clearInterval(timer); }, { threshold: 0.3 }).observe(box);
  set(0); addEventListener('resize', () => place(true));
}

// plays when the cover, or the entry gate, lifts
export function enterHero() {
  if (!heroParts || !G) return; const { chars, pick, rest, reduced } = heroParts; if (reduced) return;
  const seen = $('.hero').classList; // reading scrollY here would force a layout on every frame
  const flakes = $('.hero__snow'); if (flakes) snow(flakes, G, { stars: false, amount: 0.7, active: () => !seen.contains('is-covered') }); const o = { v: 0 }; G.to(o, { v: 1, duration: 2.6, ease: 'power1.inOut', onUpdate: () => heroParts.photo?.clear(o.v) });
  G.to(chars, { yPercent: 0, rotationX: 0, duration: 1.4, ease: 'expo.out', stagger: 0.03, delay: 0.35, clearProps: 'transform,transformOrigin', onComplete: () => $$('.hero__title .lm').forEach((m) => m.classList.add('is-open')) });
  G.to(rest, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut', stagger: 0.12, delay: 0.8, clearProps: 'clipPath' });
  G.to(pick, { clipPath: 'inset(-20% -20% -20% -20%)', duration: 1.4, ease: 'expo.inOut', delay: 0.7, clearProps: 'clipPath' });
}
