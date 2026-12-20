import { ROOMS, img } from './data.js';
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

export function initRoom({ gsap, ScrollTrigger }) {
  const slug = new URLSearchParams(location.search).get('r') || ROOMS[0].slug;
  const i = Math.max(0, ROOMS.findIndex((r) => r.slug === slug));
  const r = ROOMS[i]; const next = ROOMS[(i + 1) % ROOMS.length];
  document.title = `${r.name.join(' ')} | Hotel Chalamera`;
  $('meta[name="description"]')?.setAttribute('content', `${r.name.join(' ')} at Hotel Chalamera: ${r.tag.toLowerCase()}. ${r.size}, ${r.bed.toLowerCase()}, from ${r.from} a night.`);
  const hero = $('.room-hero');
  const im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = img(r.photos[0]); hero.prepend(im);
  $('.room-hero__t').innerHTML = `<span class="l" data-chars>${r.name[0]}</span><span class="l" data-chars>${r.name[1]}</span>`;
  const bar = (v, max) => (v / max).toFixed(3);
  const guestsMax = Math.max(...r.guests.match(/\d/g).map(Number));
  const price = Number(r.from.replace(/\D/g, ''));
  const rest = $('#room-rest');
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
    <a class="next" href="room.html?r=${next.slug}"><p class="serif">${next.name.join(' ')}</p><span class="link">Next room</span></a>`;
  $$('.meter i', rest).forEach((b) => {
    if (document.documentElement.classList.contains('reduced')) { b.style.transform = `scaleX(${b.style.getPropertyValue('--v')})`; return; }
    gsap.set(b, { scaleX: 0 });
    ScrollTrigger.create({ trigger: b, start: 'top 92%', once: true, onEnter: () => gsap.to(b, { scaleX: +b.style.getPropertyValue('--v'), duration: 1.6, ease: 'expo.out', delay: 0.15 }) });
  });
}
