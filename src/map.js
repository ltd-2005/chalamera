// Route map: procedural contour lines, lake and river, a route that draws with scroll,
// a travelling dot, and an elevation profile that follows it. Everything is invented.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ROUTE } from './data.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.append(n); return n; };
const W = 1000, H = 560;

function smooth(p) {
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c[0]},${c[1]}`;
  }
  return d;
}

// a height field from a few soft peaks plus a little ripple, then marching squares for contour lines
const PEAKS = [[820, 190, 150, 1.0], [640, 120, 120, 0.7], [930, 330, 120, 0.8], [330, 470, 160, 0.55], [90, 330, 130, 0.45], [520, 500, 120, 0.4]];
const height = (x, y) => PEAKS.reduce((s, [px, py, r, a]) => s + a * Math.exp(-(((x - px) ** 2 + (y - py) ** 2) / (2 * r * r))), 0) + 0.05 * Math.sin(x / 41 + y / 57) + 0.04 * Math.sin(x / 23 - y / 37);
function contours(levels, step = 10) {
  const cols = W / step + 1, rows = H / step + 1; const g = [];
  for (let j = 0; j < rows; j++) { g[j] = []; for (let i = 0; i < cols; i++) g[j][i] = height(i * step, j * step); }
  return levels.map((lv) => {
    let d = '';
    const lerp = (a, b) => (lv - a) / (b - a);
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], dd = g[j + 1][i];
      const idx = (a > lv) * 8 + (b > lv) * 4 + (c > lv) * 2 + (dd > lv);
      if (idx === 0 || idx === 15) continue;
      const x = i * step, y = j * step;
      const top = [x + lerp(a, b) * step, y], right = [x + step, y + lerp(b, c) * step], bot = [x + lerp(dd, c) * step, y + step], left = [x, y + lerp(a, dd) * step];
      const seg = { 1: [left, bot], 2: [bot, right], 3: [left, right], 4: [top, right], 5: [top, left, bot, right], 6: [top, bot], 7: [top, left], 8: [top, left], 9: [top, bot], 10: [top, right, left, bot], 11: [top, right], 12: [left, right], 13: [bot, right], 14: [left, bot] }[idx];
      for (let k = 0; k < seg.length; k += 2) d += `M${seg[k][0].toFixed(1)},${seg[k][1].toFixed(1)}L${seg[k + 1][0].toFixed(1)},${seg[k + 1][1].toFixed(1)}`;
    }
    return d;
  });
}

export function initRoute() {
  const box = $('.map__box'); if (!box) return;
  const reduced = document.documentElement.classList.contains('reduced');
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'map__svg', role: 'img', 'aria-label': 'Route from Zürich to Chalamera' }, box);
  const levels = [0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.9];
  const cl = contours(levels).map((d, i) => el('path', { d, class: `contour${i % 3 === 2 ? ' contour--major' : ''}` }, svg));
  // lake and river
  el('path', { d: smooth([[850, 395], [905, 380], [950, 405], [930, 450], [875, 462], [835, 435], [850, 395]]), class: 'lake' }, svg);
  const river = el('path', { d: smooth([[690, 0], [700, 70], [660, 140], [690, 210], [650, 290], [700, 350], [790, 400], [850, 430]]), class: 'river' }, svg);
  // the route runs through the four stops
  const pts = [[150, 120], [200, 200], [248, 268], [300, 310], [400, 365], [520, 395], [620, 372], [700, 318], [760, 285], [800, 270]];
  const route = el('path', { d: smooth(pts), class: 'route-base' }, svg);
  const line = el('path', { d: smooth(pts), class: 'route-line' }, svg);
  const len = line.getTotalLength(); line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
  const dot = el('circle', { r: 7, class: 'route-dot' }, svg);

  // where along the route each stop sits (0..1)
  const frac = ROUTE.map((s) => { let best = 0, bd = 1e9; for (let k = 0; k <= 400; k++) { const p = route.getPointAtLength((k / 400) * len); const d = (p.x - s.x) ** 2 + (p.y - s.y) ** 2; if (d < bd) { bd = d; best = k / 400; } } return best; });
  frac[0] = 0; frac[frac.length - 1] = 1;
  const altAt = (t) => { for (let k = 0; k < frac.length - 1; k++) if (t <= frac[k + 1]) { const u = (t - frac[k]) / (frac[k + 1] - frac[k]); const e = u * u * (3 - 2 * u); return ROUTE[k].alt + (ROUTE[k + 1].alt - ROUTE[k].alt) * e; } return ROUTE.at(-1).alt; };

  const stops = $('.stops'); if (stops) stops.innerHTML = ROUTE.map((s, i) => `<li data-fade><span>${String(i + 1).padStart(2, '0')}</span><b>${s.name}</b><span>${s.alt.toLocaleString('en-US')} m</span><p>${s.note}</p></li>`).join('');
  // pins (HTML over the svg, placed in %)
  const pins = ROUTE.map((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.style.left = (s.x / W * 100) + '%'; b.style.top = (s.y / H * 100) + '%';
    b.innerHTML = `<i></i><span class="pin__n">${s.name}</span><span class="pin__card"><b>${s.name}</b>${s.alt.toLocaleString('en-US')} m<br>${s.time === 'Start' ? 'Start of the route' : s.time + ' from Zürich'}<br>${s.note}</span>`;
    box.append(b); return b;
  });

  // profile
  const prof = $('.profile__box'); const readout = $('.route__alt'); const timeEl = $('.route__time');
  let marker = null, profSvg = null, pw = 0, ph = 0;
  const padP = { l: 52, r: 16, t: 16, b: 34 };
  const PX = (t) => padP.l + t * (pw - padP.l - padP.r); const PY = (a) => ph - padP.b - ((a - 300) / (1900 - 300)) * (ph - padP.t - padP.b);
  function drawProfile() {
    const w = Math.round(prof.clientWidth); if (!w || w === pw) return; pw = w; ph = Math.round(Math.min(280, Math.max(180, w * 0.34)));
    prof.querySelectorAll('svg').forEach((s) => s.remove());
    profSvg = el('svg', { viewBox: `0 0 ${pw} ${ph}`, width: pw, height: ph, role: 'img', 'aria-label': 'Elevation profile' }, prof);
    [500, 1000, 1500].forEach((a) => { el('line', { x1: padP.l, x2: pw - padP.r, y1: PY(a), y2: PY(a), class: 'ax' }, profSvg); el('text', { x: padP.l - 8, y: PY(a) + 4, class: 'tx', 'text-anchor': 'end' }, profSvg).textContent = a.toLocaleString('en-US') + ' m'; });
    const samples = []; for (let k = 0; k <= 60; k++) samples.push([PX(k / 60), PY(altAt(k / 60))]);
    const d = smooth(samples);
    el('path', { d: `${d}L${PX(1)},${PY(300)}L${PX(0)},${PY(300)}Z`, class: 'area' }, profSvg);
    el('path', { d, class: 'ln' }, profSvg);
    ROUTE.forEach((s, i) => { el('circle', { cx: PX(frac[i]), cy: PY(s.alt), r: 4, class: 'ptn' }, profSvg); const t = el('text', { x: PX(frac[i]), y: ph - 10, class: 'tx', 'text-anchor': i === 0 ? 'start' : i === ROUTE.length - 1 ? 'end' : 'middle' }, profSvg); t.textContent = s.name; });
    marker = el('line', { y1: padP.t, y2: ph - padP.b, class: 'cross is-live' }, profSvg); marker.setAttribute('x1', PX(prog)); marker.setAttribute('x2', PX(prog));
    profSvg.addEventListener('pointermove', (e) => { const r = profSvg.getBoundingClientRect(); const t = Math.max(0, Math.min(1, (e.clientX - r.left - padP.l) / (pw - padP.l - padP.r))); hoverT = t; set(t, true); });
    profSvg.addEventListener('pointerleave', () => { hoverT = null; set(scrollT); });
  }
  let prog = 0, scrollT = 0, hoverT = null;
  function set(t, fromHover) {
    prog = t; line.style.strokeDashoffset = len * (1 - t);
    const p = route.getPointAtLength(t * len); dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
    pins.forEach((b, i) => b.classList.toggle('is-pass', t >= frac[i] - 0.001));
    const a = altAt(t); readout.textContent = Math.round(a).toLocaleString('en-US') + ' m';
    let k = 0; ROUTE.forEach((s, i) => { if (t >= frac[i] - 0.001) k = i; }); timeEl.textContent = ROUTE[k].time === 'Start' ? 'Zürich' : `${ROUTE[k].name}, ${ROUTE[k].time}`;
    if (marker) { marker.setAttribute('x1', PX(t)); marker.setAttribute('x2', PX(t)); }
  }
  new ResizeObserver(drawProfile).observe(prof); drawProfile();

  // scroll draws the route; the profile line moves with it
  if (reduced) { scrollT = 1; set(1); } else {
    set(0);
    ScrollTrigger.create({ trigger: '.route__stage', start: 'top 70%', end: 'bottom 55%', scrub: 0.7, onUpdate: (s) => { scrollT = s.progress; if (hoverT === null) set(scrollT); } });
    // contour lines fade in, one level after another
    gsap.set(cl, { opacity: 0 }); gsap.set([river, $('.lake', svg)], { opacity: 0 });
    ScrollTrigger.create({ trigger: box, start: 'top 80%', once: true, onEnter: () => { gsap.to(cl, { opacity: 1, duration: 1.2, stagger: 0.12, ease: 'power2.out' }); gsap.to([river, $('.lake', svg)], { opacity: 1, duration: 1.4, delay: 0.5 }); } });
  }
  // pin hover also reads the profile
  pins.forEach((b, i) => {
    b.addEventListener('pointerenter', () => { hoverT = frac[i]; set(frac[i], true); b.classList.add('is-on'); });
    b.addEventListener('pointerleave', () => { hoverT = null; set(scrollT); b.classList.remove('is-on'); });
    b.addEventListener('focus', () => b.classList.add('is-on')); b.addEventListener('blur', () => b.classList.remove('is-on'));
  });
  document.dispatchEvent(new Event('ch:content'));
}
