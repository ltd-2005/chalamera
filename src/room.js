import { ROOMS } from './data.js';
import { setPhoto, preview } from './photo.js';
import { openRoom, closeRoom, isGrown } from './grow.js';
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

export function initRoom(env) { renderRoom($('main'), new URLSearchParams(location.search).get('r'), env); return $('.room-hero img').decode().catch(() => {}); }

// Fills a <main> with one room. Used by room.html and by a tile that grows in place.
export function renderRoom(main, slug, { gsap, ScrollTrigger }) {
  const i = Math.max(0, ROOMS.findIndex((r) => r.slug === slug));
  const r = ROOMS[i]; const next = ROOMS[(i + 1) % ROOMS.length];
  $('meta[name="description"]')?.setAttribute('content', `${r.name.join(' ')} at Hotel Chalamera: ${r.tag.toLowerCase()}. ${r.size}, ${r.bed.toLowerCase()}, from ${r.from} a night.`);
  main.dataset.slug = r.slug;
  main.innerHTML = `<section class="room-hero"><a class="room-hero__close" href="rooms.html" aria-label="Close the room"><span></span><span></span></a><h1 class="room-hero__t serif"></h1></section><div class="room-rest"></div>`;
  const hero = $('.room-hero', main);
  $('.room-hero__close', hero).addEventListener('click', (e) => { if (isGrown()) { e.preventDefault(); e.stopPropagation(); closeRoom(); } });
  const im = new Image(); im.alt = ''; im.decoding = 'async'; im.fetchPriority = 'high'; preview(hero, r.photos[0]); setPhoto(im, r.photos[0], 'full'); hero.prepend(im);
  $('.room-hero__t', main).innerHTML = `<span class="l" data-chars>${r.name[0]}</span><span class="l" data-chars>${r.name[1]}</span>`;
  const bar = (v, max) => (v / max).toFixed(3);
  const guestsMax = Math.max(...r.guests.match(/\d/g).map(Number));
  const price = Number(r.from.replace(/\D/g, ''));
  const rest = $('.room-rest', main);
  rest.innerHTML = `
    <section class="section">
      <div class="grid"><p class="room-text" data-lines>${r.lines.join(' ')}</p></div>
      <div class="grid" style="margin-top:clamp(40px,7vw,100px)">
        <div class="room-a ph ph--45" data-img data-v="up" data-photo="${r.photos[1]}"></div>
        <div class="room-b ph ph--32" data-img data-v="iris" data-photo="${r.photos[2]}"></div>
      </div>
    </section>
    <section class="facts" style="margin-bottom:clamp(60px,10vw,160px)">
      <div class="facts__row facts__row--bar" data-fade><span>Size</span><span class="meter"><i style="--v:${bar(parseFloat(r.size), 96)}"></i><b>${r.size}</b></span></div>
      <div class="facts__row facts__row--bar" data-fade><span>Guests</span><span class="meter"><i style="--v:${bar(guestsMax, 4)}"></i><b>${r.guests}</b></span></div>
      <div class="facts__row facts__row--bar" data-fade><span>From, a night</span><span class="meter"><i style="--v:${bar(price, 1350)}"></i><b>${r.from}</b></span></div>
      <div class="facts__row" data-fade><span>Bed</span><span>${r.bed}</span></div>
      <div class="facts__row" data-fade><span>Features</span><span>${r.facts.join(', ')}</span></div>
      <div class="facts__row" data-fade><span>Breakfast</span><span>Included, served from 07:30 to 10:30</span></div>
    </section>
    <a class="next" href="room.html?r=${next.slug}"><p class="serif" data-lines>${next.name.join(' ')}</p><span class="link">Next room</span><span class="next__p ph" data-photo="${next.photos[0]}"></span></a>`;
  $('.next', rest).addEventListener('click', (e) => { if (!isGrown() || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); openRoom(next.slug, $('.next__p', rest)); });
  $$('.meter i', rest).forEach((b) => {
    if (document.documentElement.classList.contains('reduced')) { b.style.transform = `scaleX(${b.style.getPropertyValue('--v')})`; return; }
    gsap.set(b, { scaleX: 0 });
    ScrollTrigger.create({ trigger: b, start: 'top 92%', once: true, onEnter: () => gsap.to(b, { scaleX: +b.style.getPropertyValue('--v'), duration: 1.6, ease: 'expo.out', delay: 0.15 }) });
  });
}
