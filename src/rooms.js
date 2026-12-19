import { ROOMS, img } from './data.js';
const $ = (s, c = document) => c.querySelector(s);

export function initRooms() {
  const grid = $('#tiles');
  grid.innerHTML = ROOMS.map((r) => `
    <a class="tile" href="room.html?r=${r.slug}" data-room="${r.slug}" data-fade>
      <div class="ph"><img alt="" decoding="async" src="${img(r.photos[0])}" style="object-position:50% 50%"></div>
      <div class="tile__cap"><span>${r.name.join(' ')}</span><span>${r.size}</span></div>
    </a>`).join('') + `<div class="tile tile--note" data-fade>Thirty-four rooms in all. These five are the ones we are asked about most.</div>`;
  grid.querySelectorAll('.ph img').forEach((im) => im.decode().then(() => im.classList.add('is-in')).catch(() => {}));
  // the clicked tile's photo morphs into the room hero
  grid.querySelectorAll('.tile[href]').forEach((t) => t.addEventListener('click', () => { t.querySelector('.ph').style.viewTransitionName = 'room-img'; }));
}
