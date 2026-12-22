// Marquees: words and small photos. A word under the pointer turns bold and red, and everything on its left and right
// steps aside by the same amount. The words sit in boxes of fixed width, so the loop itself never changes length.
import gsap from 'gsap';
import { MARQUEES, img, focusOf } from './data.js';

export function marquees(lenis) {
  const reduced = document.documentElement.classList.contains('reduced'); const COPIES = 4;
  const rows = [...document.querySelectorAll('[data-marquee]:not([data-on])')].map((el) => {
    el.dataset.on = '1'; const [words, pics] = MARQUEES[el.dataset.marquee];
    const unit = words.map((w, i) => `<span class="mq__w"><span>${w}</span></span><span class="mq__p"><img alt="" src="${img(pics[i % pics.length], 's')}" style="object-position:${focusOf(pics[i % pics.length])}" loading="lazy" decoding="async"></span>`).join('');
    el.innerHTML = `<div class="mq__track" aria-hidden="true">${unit.repeat(COPIES)}</div><span class="sr">${words.join(', ')}</span>`;
    const track = el.firstChild; const items = [...track.children]; const row = { el, track, items, x: 0, w: 1, dir: +el.dataset.dir || -1, hot: null, live: false, speed: 1, placed: false };
    const release = () => { row.hot?.classList.remove('is-hot'); row.hot = null; items.forEach((n) => { n.style.transform = ''; }); };
    track.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return; const box = e.target.closest('.mq__w'); if (box === row.hot) return; release(); if (!box) return;
      const t = box.firstChild; row.hot = box; const a = t.offsetWidth; t.style.transition = 'none'; t.style.fontWeight = 600; const push = (t.offsetWidth - a) / 2; t.style.fontWeight = ''; t.offsetWidth; t.style.transition = '';
      box.classList.add('is-hot'); const at = items.indexOf(box); items.forEach((n, i) => { if (i !== at) n.style.transform = `translateX(${i < at ? -push : push}px)`; });
    });
    track.addEventListener('pointerleave', release);
    new IntersectionObserver(([e]) => { row.live = e.isIntersecting; }, { rootMargin: '10%' }).observe(el);
    return row;
  });
  if (!rows.length) return;
  const measure = () => rows.forEach((r) => {
    r.items.forEach((n) => { if (n.matches('.mq__w')) { n.style.width = ''; } }); const ws = r.items.map((n) => (n.matches('.mq__w') ? n.firstChild.getBoundingClientRect().width : 0));
    r.items.forEach((n, i) => { if (ws[i]) n.style.width = Math.ceil(ws[i]) + 'px'; });
    r.w = r.items[r.items.length / COPIES].offsetLeft - r.items[0].offsetLeft; if (!r.placed) { r.x = -r.w * 1.5; r.placed = true; } r.track.style.transform = `translate3d(${r.x}px,0,0)`;
  });
  measure(); document.fonts.ready.then(measure); let last = innerWidth; addEventListener('resize', () => { if (innerWidth !== last) { last = innerWidth; measure(); } });
  if (reduced) return;
  let push = 0; lenis?.on('scroll', ({ velocity }) => { push = Math.max(-40, Math.min(40, velocity)); });
  gsap.ticker.add((t, dt) => {
    push *= 0.92; const k = Math.min(3, dt / 16.7);
    rows.forEach((r) => {
      if (!r.live) return; r.speed += ((r.hot ? 0.22 : 1) - r.speed) * 0.08;
      r.x += r.dir * (0.9 + Math.abs(push) * 0.35) * r.speed * k;
      // the jump back by one copy waits until no word is held bold
      if (!r.hot) { if (r.x < -2 * r.w) r.x += r.w; if (r.x > -r.w) r.x -= r.w; }
      r.track.style.transform = `translate3d(${r.x.toFixed(2)}px,0,0)`;
    });
  });
}
