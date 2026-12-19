import { HOTEL, ROOMS, STRIPS, img } from './data.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const pad = (n) => String(n).padStart(2, '0');

export function initHome({ lenis, gsap, ScrollTrigger }) {
  // room rows
  $('#rows').innerHTML = ROOMS.map((r) => `
    <a class="row" href="room.html?r=${r.slug}" data-cursor data-room="${r.slug}">
      <span class="row__no">(${r.no})</span>
      <h3 class="row__name serif" data-lines>${r.name.join(' ')}</h3>
      <span class="row__from">${r.from}</span>
    </a>`).join('');
  $('.peek').innerHTML = ROOMS.map((r) => `<img alt="" data-room="${r.slug}" src="${img(r.photos[0])}" decoding="async">`).join('');
  // the clicked room's photo morphs into the room page
  $$('.row').forEach((row) => row.addEventListener('click', () => { $('.peek').style.viewTransitionName = 'room-img'; }));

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
  function setStrip(i, instant) {
    active = (i + strips.length) % strips.length;
    strips.forEach((s, k) => s.classList.toggle('is-active', k === active));
    const el = strips[active];
    const x = el.offsetLeft - parseFloat(getComputedStyle(row).paddingLeft);
    // active strip sits at the left margin; the others queue to its right
    row.style.transform = `translate3d(${-x}px,0,0)`;
    gsap.fromTo([title, line], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.05 });
    title.textContent = STRIPS[active].title; line.textContent = STRIPS[active].line; pos.textContent = `${pad(active + 1)} / ${pad(strips.length)}`;
  }
  // widths change as the active strip grows, so offsets are measured after the transition starts
  strips.forEach((s, i) => { s.addEventListener('click', () => setStrip(i)); s.addEventListener('keydown', (e) => { if (e.key === 'Enter') setStrip(i); }); });
  $('.strips__prev').addEventListener('click', () => setStrip(active - 1));
  $('.strips__next').addEventListener('click', () => setStrip(active + 1));
  let timer; const auto = () => { clearInterval(timer); timer = setInterval(() => setStrip(active + 1), 5200); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) auto(); else clearInterval(timer); }, { threshold: 0.3 }).observe($('.strips'));
  setStrip(0);
  addEventListener('resize', () => setStrip(active));

  // hero 3D, scroll driven only (no mouse reaction)
  const canvas = $('.oval canvas');
  let hero = null; let idx = 0;
  const count = $('.hero__count'); const cap = $('.oval__cap');
  const setSlide = () => { count.textContent = `(${pad(idx + 1)}/${pad(ROOMS.length)})`; cap.textContent = ROOMS[idx].name.join(' '); hero?.mood(idx); };
  setSlide();
  const ready = (async () => {
    try {
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) throw new Error('no webgl');
      const { startHero } = await import('./hero3d.js');
      hero = await startHero(canvas);
      ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => hero.scroll(s.progress) });
    } catch (e) {
      console.warn('hero3d fallback:', e && e.message);
      const poster = new Image(); poster.alt = ''; poster.src = img(1); $('.oval').prepend(poster); canvas.remove();
    }
    setInterval(() => { if (!document.hidden) { idx = (idx + 1) % ROOMS.length; setSlide(); } }, 4500);
  })();
  return ready;
}
