// Gallery page: a white wall of squares with small captions. Filters dim the others, a click grows one to the full screen.
import { WALL } from './data.js';
import { openViewer } from './viewer.js';

export function initWall() {
  const wall = document.querySelector('#wall'), bar = document.querySelector('.filter');
  const groups = ['All', ...new Set(WALL.map((w) => w[2]))]; const count = (g) => (g === 'All' ? WALL.length : WALL.filter((w) => w[2] === g).length);
  bar.innerHTML = groups.map((g, i) => `<button type="button" aria-pressed="${!i}" data-g="${g}">${g} <sup>(${count(g)})</sup></button>`).join('');
  const SHAPES = ['up', 'left', 'slit', 'iris', 'right'];
  wall.innerHTML = WALL.map(([n, t, g], i) => `<figure class="pic" data-g="${g}"><button type="button" class="pic__b" data-view aria-label="Open ${t}"><span class="ph ph--11" data-img data-v="${SHAPES[(i * 2) % 5]}" data-photo="${n}"></span></button><figcaption>${t}</figcaption></figure>`).join('');
  const pics = [...wall.children];
  pics.forEach((p) => p.querySelector('button').addEventListener('click', () => {
    const live = pics.filter((x) => !x.classList.contains('is-off')); const items = live.map((x) => { const w = WALL[pics.indexOf(x)]; return { n: w[0], title: w[1], line: w[2] }; });
    openViewer(items, live.indexOf(p), p.querySelector('.ph'), live.map((x) => x.querySelector('.ph')));
  }));
  // a filter dims the other pictures where they hang, so nothing on the page changes place
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; [...bar.children].forEach((x) => x.setAttribute('aria-pressed', x === b));
    pics.forEach((p) => { const off = b.dataset.g !== 'All' && p.dataset.g !== b.dataset.g; p.classList.toggle('is-off', off); p.querySelector('button').disabled = off; });
  });
}
