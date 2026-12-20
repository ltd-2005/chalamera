import { ROOMS, ROOM_ITEMS, img } from './data.js';
import { openViewer } from './viewer.js';
const $ = (s, c = document) => c.querySelector(s);
const VARS = ['up', 'iris', 'left', 'diamond', 'slit', 'right'];

export function initRooms() {
  const grid = $('#tiles');
  grid.innerHTML = ROOMS.map((r, i) => `
    <a class="tile" href="room.html?r=${r.slug}" data-room="${r.slug}" data-view data-i="${i}">
      <div class="ph" data-img data-v="${VARS[i % VARS.length]}" data-photo="${r.photos[0]}"></div>
      <div class="tile__cap" data-fade><span>${r.name.join(' ')}</span><span>${r.size}</span></div>
    </a>`).join('') + `<div class="tile tile--note" data-fade>Thirty-four rooms in all. These five are the ones we are asked about most.</div>`;
  // a tile opens the room viewer; modifier clicks still go to the room page
  grid.querySelectorAll('.tile[href]').forEach((t) => t.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation(); openViewer(ROOM_ITEMS, +t.dataset.i, t.querySelector('.ph'));
  }, true));
}
