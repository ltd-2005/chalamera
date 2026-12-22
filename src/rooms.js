import { ROOMS, img } from './data.js';
import { openRoom } from './grow.js';
import { pushRows } from './pixel.js';
import { scramble } from './fx.js';
const $ = (s, c = document) => c.querySelector(s);
const VARS = ['up', 'iris', 'left', 'diamond', 'slit', 'right'];

// a plain click grows the photo in place; modifier clicks still open the room page
export const growOnClick = (link, slug, from) => link.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); e.stopPropagation(); openRoom(slug, from(link));
}, true);

// two words with a photo that slides in between them
export const pushRow = ({ a, b, href, src, count, slug = '' }) => `
  <a class="prow serif" href="${href}" data-slug="${slug}"><span class="prow__in"><span class="w">${a}</span><span class="prow__p"><canvas data-src="${src}"></canvas></span><span class="w">${b}</span></span>${count ? `<sup class="prow__n">(${count})</sup>` : ''}</a>`;
export function wirePush(host) {
  const rows = [...host.querySelectorAll('.prow')]; pushRows(rows);
  rows.forEach((r) => r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') scramble(r); }));
  return rows;
}

export function initRooms() {
  const push = $('#push');
  push.innerHTML = ROOMS.map((r) => pushRow({ a: r.name[0], b: r.name[1], href: `room.html?r=${r.slug}`, src: img(r.photos[0]), slug: r.slug })).join('');
  wirePush(push).forEach((r) => growOnClick(r, r.dataset.slug, (el) => $('.prow__p', el)));
  const grid = $('#tiles');
  grid.innerHTML = ROOMS.map((r, i) => `
    <a class="tile" href="room.html?r=${r.slug}" data-view data-slug="${r.slug}">
      <div class="ph" data-img data-v="${VARS[i % VARS.length]}" data-photo="${r.photos[0]}"></div>
      <div class="tile__cap" data-fade><span>${r.name.join(' ')}</span><span>${r.size}</span></div>
    </a>`).join('') + '<div class="tile tile--note" data-fade>Thirty-four rooms in all. These five are the ones we are asked about most.</div>';
  grid.querySelectorAll('.tile[href]').forEach((t) => growOnClick(t, t.dataset.slug, (el) => $('.ph', el)));
}
