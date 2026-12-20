// Story page: the house grows (bars) and the timeline line draws. Dining page: a 24-hour day with a live marker.
import { HOTEL } from './data.js';
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

export function initExtras(page, { gsap, ScrollTrigger }) {
  const host = $('#extra'); const reduced = document.documentElement.classList.contains('reduced');
  if (page === 'story') {
    const years = [['1904', 11, 'beds'], ['1961', 18, 'beds'], ['1998', 24, 'rooms'], ['2022', 34, 'rooms']];
    host.innerHTML = `<div class="section__head section__head--big"><h2 class="big serif" data-chars>How the house grew</h2></div>
      <div class="growth__rows">${years.map(([y, n, u]) => `<div class="growth__row" data-fade><span class="growth__y serif">${y}</span><span class="growth__bar"><i style="--v:${(n / 34).toFixed(3)}"></i></span><span class="growth__n">${n} ${u}</span></div>`).join('')}</div>`;
    $$('.growth__bar i', host).forEach((b) => {
      const v = +b.style.getPropertyValue('--v'); if (reduced) { b.style.transform = `scaleX(${v})`; return; }
      gsap.set(b, { scaleX: 0 }); ScrollTrigger.create({ trigger: b, start: 'top 92%', once: true, onEnter: () => gsap.to(b, { scaleX: v, duration: 1.8, ease: 'expo.out' }) });
    });
    const line = $('.timeline__track i'); const rows = $$('.timeline__row');
    if (line && !reduced) {
      gsap.set(line, { scaleY: 0 });
      gsap.to(line, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 60%', scrub: 0.5, onUpdate: (s) => rows.forEach((r, i) => r.classList.toggle('is-pass', s.progress >= (i + 0.2) / rows.length)) } });
    } else rows.forEach((r) => r.classList.add('is-pass'));
  }
  if (page === 'dining') {
    const rowsData = [
      ['Breakfast', 7.5, 10.5, 'Breakfast, 07:30 to 10:30'],
      ['Bogn spa', 8, 21, 'Bogn, 08:00 to 21:00'],
      ['Quiet hours', 18, 21, 'Quiet hours in the spa, 18:00 to 21:00'],
      ['Cuschina', 19, 21.5, 'Dinner, one seating at 19:00'],
      ['Post bus', 9.2, 9.2, 'Post bus at 09:12'],
    ];
    host.innerHTML = `<div class="section__head section__head--big"><h2 class="big serif" data-chars>A day in the house</h2></div>
      <div class="day__chart"><div class="day__axis">${[0, 6, 12, 18, 24].map((h) => `<span style="left:${h / 24 * 100}%">${String(h).padStart(2, '0')}</span>`).join('')}</div>
        ${rowsData.map(([n, a, b, tip]) => `<div class="day__row" data-fade><span class="day__n">${n}</span><span class="day__track">${a === b ? `<i class="day__tick" style="left:${a / 24 * 100}%" title="${tip}"></i>` : `<i class="day__bar" style="left:${a / 24 * 100}%;width:${(b - a) / 24 * 100}%" title="${tip}"></i>`}</span></div>`).join('')}
        <div class="day__now"><span></span></div></div>`;
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: HOTEL.tz, hour: '2-digit', minute: '2-digit', hour12: false });
    const place = () => { const [h, m] = fmt.format(new Date()).split(':').map(Number); const t = (h + m / 60) / 24; const now = $('.day__now'); now.style.setProperty('--t', t); $('.day__now span').textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; };
    place(); setInterval(place, 30000);
    $$('.day__bar', host).forEach((b) => {
      if (reduced) return; gsap.set(b, { scaleX: 0, transformOrigin: '0 50%' });
      ScrollTrigger.create({ trigger: b, start: 'top 92%', once: true, onEnter: () => gsap.to(b, { scaleX: 1, duration: 1.6, ease: 'expo.out' }) });
    });
    // hovering a row dims the others, so a single day reads at a glance
    const rows = $$('.day__row', host);
    rows.forEach((r) => { r.addEventListener('pointerenter', () => rows.forEach((x) => x.classList.toggle('is-dim', x !== r))); r.addEventListener('pointerleave', () => rows.forEach((x) => x.classList.remove('is-dim'))); });
  }
}
