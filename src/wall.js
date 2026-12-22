// Gallery page: a white wall of squares with small captions. Filters re-hang the pictures, a click grows one to the full screen.
import gsap from 'gsap';
import { WALL } from './data.js';
import { openViewer } from './viewer.js';

export function initWall() {
  const wall = document.querySelector('#wall'), bar = document.querySelector('.filter'); const reduced = document.documentElement.classList.contains('reduced');
  const groups = ['All', ...new Set(WALL.map((w) => w[2]))]; const count = (g) => (g === 'All' ? WALL.length : WALL.filter((w) => w[2] === g).length);
  bar.innerHTML = groups.map((g, i) => `<button type="button" aria-pressed="${!i}" data-g="${g}">${g} <sup>(${count(g)})</sup></button>`).join('');
  const SHAPES = ['up', 'left', 'slit', 'iris', 'right'];
  wall.innerHTML = WALL.map(([n, t, g], i) => `<figure class="pic" data-g="${g}"><button type="button" class="pic__b" data-view aria-label="Open ${t}"><span class="ph ph--11" data-img data-v="${SHAPES[(i * 2) % 5]}" data-photo="${n}"></span></button><figcaption>${t}</figcaption></figure>`).join('');
  const pics = [...wall.children];
  pics.forEach((p) => p.querySelector('button').addEventListener('click', () => {
    const live = pics.filter((x) => !x.hidden); const items = live.map((x) => { const w = WALL[pics.indexOf(x)]; return { n: w[0], title: w[1], line: w[2] }; });
    openViewer(items, live.indexOf(p), p.querySelector('.ph'), live.map((x) => x.querySelector('.ph')));
  }));
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; [...bar.children].forEach((x) => x.setAttribute('aria-pressed', x === b));
    const was = new Map(pics.filter((p) => !p.hidden).map((p) => [p, p.getBoundingClientRect()]));
    pics.forEach((p) => { p.hidden = b.dataset.g !== 'All' && p.dataset.g !== b.dataset.g; });
    // a picture that was still waiting for its first reveal is simply shown
    pics.filter((p) => !p.hidden).forEach((p) => { p.querySelector('.ph').style.clipPath = 'none'; });
    if (!reduced) {
      pics.filter((p) => !p.hidden).forEach((p, i) => {
        const a = was.get(p), r = p.getBoundingClientRect(); gsap.killTweensOf(p); gsap.set(p, { clearProps: 'transform,clipPath' });
        if (a) gsap.fromTo(p, { x: a.left - r.left, y: a.top - r.top }, { x: 0, y: 0, duration: 0.9, ease: 'expo.inOut' });
        else gsap.fromTo(p, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'expo.inOut', delay: 0.25 + (i % 5) * 0.05, clearProps: 'clipPath' });
      });
    }
    document.dispatchEvent(new Event('ch:layout'));
  });
}
