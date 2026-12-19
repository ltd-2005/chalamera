import { ROOMS, img } from './data.js';
const $ = (s, c = document) => c.querySelector(s);

export function initRoom() {
  const slug = new URLSearchParams(location.search).get('r') || ROOMS[0].slug;
  const i = Math.max(0, ROOMS.findIndex((r) => r.slug === slug));
  const r = ROOMS[i]; const next = ROOMS[(i + 1) % ROOMS.length];
  document.title = `${r.name.join(' ')} | Hotel Chalamera`;
  $('.room-hero__no').textContent = `Room ${r.no} of 05`;
  $('.room-hero__t').innerHTML = `<span class="l" style="display:block">${r.name[0]}</span><span class="l" style="display:block">${r.name[1]}</span>`;
  const rest = $('#room-rest');
  rest.innerHTML = `
    <section class="section">
      <div class="grid"><p class="room-text" data-lines>${r.lines.join(' ')}</p></div>
      <div class="grid" style="margin-top:clamp(40px,7vw,100px)">
        <div class="room-a ph ph--45" data-img data-photo="${r.photos[1]}"></div>
        <div class="room-b ph ph--32" data-img data-photo="${r.photos[2]}"></div>
      </div>
    </section>
    <section class="facts" style="margin-bottom:clamp(60px,10vw,160px)">
      <div class="facts__row" data-fade><span>Size</span><span>${r.size}</span></div>
      <div class="facts__row" data-fade><span>Guests</span><span>${r.guests}</span></div>
      <div class="facts__row" data-fade><span>Bed</span><span>${r.bed}</span></div>
      <div class="facts__row" data-fade><span>Features</span><span>${r.facts.join(', ')}</span></div>
      <div class="facts__row" data-fade><span>From</span><span>${r.from} per night, breakfast included</span></div>
    </section>
    <a class="next" href="room.html?r=${next.slug}"><p class="label">Next room</p><p class="serif">${next.name.join(' ')}</p></a>`;
  // the hero image was written inline in room.html so the page transition has a target at once
  const close = $('.room-hero__close');
  close.addEventListener('click', () => { $('.room-hero').style.viewTransitionName = 'room-img'; });
}
