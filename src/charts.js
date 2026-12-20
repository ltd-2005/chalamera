// Animated SVG charts: drawn from scroll, hover crosshairs and tooltips. All data is invented (see data.js).
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MONTHS, SNOW, OCC, TEMP, SUN, STATS } from './data.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.append(n); return n; };
const season = (a) => [...a.slice(9), ...a.slice(0, 9)];
const MS = season(MONTHS);
const reduced = () => document.documentElement.classList.contains('reduced');

// smooth curve through points (Catmull-Rom to cubic Bezier)
function smooth(p) {
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c[0]},${c[1]}`;
  }
  return d;
}

// each chart: build(box, w) -> { tl, bind }, redrawn when the width changes
function mount(box, build) {
  let played = false; let w = 0; let tl = null; let st = null;
  const draw = () => {
    const nw = Math.round(box.clientWidth); if (!nw || nw === w) return; w = nw;
    tl?.kill(); st?.kill(); box.querySelectorAll('svg').forEach((s) => s.remove());
    const r = build(box, nw); tl = r.tl; tl.pause(); tl.progress(played || reduced() ? 1 : 0);
    st = ScrollTrigger.create({ trigger: box, start: 'top 82%', once: true, onEnter: () => { played = true; tl.play(); } });
  };
  new ResizeObserver(draw).observe(box); draw();
}

function tipper(box) {
  const tip = document.createElement('div'); tip.className = 'tip'; box.append(tip);
  return {
    show(x, y, html) { tip.innerHTML = html; tip.style.transform = `translate(${Math.min(Math.max(x - tip.offsetWidth / 2, 0), box.clientWidth - tip.offsetWidth)}px, ${y - tip.offsetHeight - 14}px)`; tip.classList.add('is-on'); },
    hide() { tip.classList.remove('is-on'); },
  };
}

/* ---- snow depth: area and line, crosshair that follows the pointer ---- */
function snow(box, w) {
  const H = Math.round(Math.min(340, Math.max(220, w * 0.46))); const P = { l: 40, r: 12, t: 14, b: 30 };
  const svg = el('svg', { viewBox: `0 0 ${w} ${H}`, width: w, height: H, role: 'img', 'aria-label': 'Snow depth by month' }, box);
  const data = season(SNOW); const max = 140;
  const X = (i) => P.l + (i / 11) * (w - P.l - P.r); const Y = (v) => H - P.b - (v / max) * (H - P.t - P.b);
  [0, 35, 70, 105, 140].forEach((v) => { el('line', { x1: P.l, x2: w - P.r, y1: Y(v), y2: Y(v), class: 'ax' }, svg); el('text', { x: P.l - 8, y: Y(v) + 4, class: 'tx', 'text-anchor': 'end' }, svg).textContent = v; });
  MS.forEach((m, i) => { el('text', { x: X(i), y: H - 8, class: 'tx', 'text-anchor': 'middle' }, svg).textContent = m; });
  const pts = data.map((v, i) => [X(i), Y(v)]);
  const clip = el('clipPath', { id: 'snowclip' }, svg); const cr = el('rect', { x: 0, y: 0, width: 0, height: H }, clip);
  const line = smooth(pts);
  el('path', { d: `${line}L${X(11)},${Y(0)}L${X(0)},${Y(0)}Z`, class: 'area', 'clip-path': 'url(#snowclip)' }, svg);
  const path = el('path', { d: line, class: 'ln' }, svg);
  const len = path.getTotalLength(); path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
  const cross = el('line', { y1: P.t, y2: H - P.b, class: 'cross' }, svg); const dot = el('circle', { r: 5, class: 'dot' }, svg);
  const tl = gsap.timeline();
  tl.to(path, { strokeDashoffset: 0, duration: 2.2, ease: 'power2.inOut' }, 0).to(cr, { attr: { width: w }, duration: 2.2, ease: 'power2.inOut' }, 0);
  const tip = tipper(box);
  svg.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect(); const x = e.clientX - r.left;
    const i = Math.max(0, Math.min(11, Math.round(((x - P.l) / (w - P.l - P.r)) * 11)));
    cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); dot.setAttribute('cx', X(i)); dot.setAttribute('cy', Y(data[i]));
    svg.classList.add('is-hot'); tip.show(X(i), Y(data[i]), `<b>${MS[i]}</b> ${data[i]} cm`);
  });
  svg.addEventListener('pointerleave', () => { svg.classList.remove('is-hot'); tip.hide(); });
  return { tl };
}

/* ---- occupancy bars ---- */
function occupancy(box, w) {
  const H = Math.round(Math.min(340, Math.max(220, w * 0.62))); const P = { l: 30, r: 6, t: 14, b: 30 };
  const svg = el('svg', { viewBox: `0 0 ${w} ${H}`, width: w, height: H, role: 'img', 'aria-label': 'Occupancy by month' }, box);
  const data = season(OCC); const Y = (v) => H - P.b - (v / 100) * (H - P.t - P.b);
  [0, 50, 100].forEach((v) => { el('line', { x1: P.l, x2: w - P.r, y1: Y(v), y2: Y(v), class: 'ax' }, svg); el('text', { x: P.l - 6, y: Y(v) + 4, class: 'tx', 'text-anchor': 'end' }, svg).textContent = v; });
  const bw = (w - P.l - P.r) / 12; const bars = [];
  data.forEach((v, i) => {
    const x = P.l + i * bw + bw * 0.18;
    el('text', { x: x + bw * 0.32, y: H - 8, class: 'tx', 'text-anchor': 'middle' }, svg).textContent = MS[i][0];
    if (!v) { el('line', { x1: x, x2: x + bw * 0.64, y1: Y(0) - 3, y2: Y(0) - 3, class: 'closed' }, svg); return; }
    const b = el('rect', { x, y: Y(v), width: bw * 0.64, height: Y(0) - Y(v), class: 'bar', rx: 2 }, svg); b.dataset.i = i; bars.push(b);
  });
  const tl = gsap.timeline();
  tl.fromTo(bars, { scaleY: 0, transformBox: 'fill-box', transformOrigin: '50% 100%' }, { scaleY: 1, duration: 1.1, ease: 'expo.out', stagger: 0.07 });
  const tip = tipper(box);
  bars.forEach((b) => {
    b.addEventListener('pointerenter', () => { svg.classList.add('is-hot'); b.classList.add('is-on'); tip.show(+b.getAttribute('x') + +b.getAttribute('width') / 2, +b.getAttribute('y'), `<b>${MS[b.dataset.i]}</b> ${data[b.dataset.i]}% booked`); });
    b.addEventListener('pointerleave', () => { svg.classList.remove('is-hot'); b.classList.remove('is-on'); tip.hide(); });
  });
  return { tl };
}

/* ---- temperature range: floating bars ---- */
function temperature(box, w) {
  const H = Math.round(Math.min(340, Math.max(220, w * 0.46))); const P = { l: 40, r: 12, t: 14, b: 30 };
  const svg = el('svg', { viewBox: `0 0 ${w} ${H}`, width: w, height: H, role: 'img', 'aria-label': 'Temperature range by month' }, box);
  const data = season(TEMP); const lo = -15, hi = 25; const Y = (v) => H - P.b - ((v - lo) / (hi - lo)) * (H - P.t - P.b);
  [-10, 0, 10, 20].forEach((v) => { el('line', { x1: P.l, x2: w - P.r, y1: Y(v), y2: Y(v), class: v === 0 ? 'ax ax--zero' : 'ax' }, svg); el('text', { x: P.l - 8, y: Y(v) + 4, class: 'tx', 'text-anchor': 'end' }, svg).textContent = v + '°'; });
  const bw = (w - P.l - P.r) / 12; const bars = [];
  data.forEach(([a, b], i) => {
    const x = P.l + i * bw + bw * 0.3;
    el('text', { x: x + bw * 0.2, y: H - 8, class: 'tx', 'text-anchor': 'middle' }, svg).textContent = MS[i][0];
    const r = el('rect', { x, y: Y(b), width: bw * 0.4, height: Math.max(4, Y(a) - Y(b)), rx: bw * 0.2, class: 'range' }, svg); r.dataset.i = i; bars.push(r);
  });
  const tl = gsap.timeline();
  tl.fromTo(bars, { scaleY: 0, transformBox: 'fill-box', transformOrigin: '50% 50%' }, { scaleY: 1, duration: 1.1, ease: 'expo.out', stagger: 0.06 });
  const tip = tipper(box);
  bars.forEach((b) => {
    b.addEventListener('pointerenter', () => { svg.classList.add('is-hot'); b.classList.add('is-on'); const [a, h] = data[b.dataset.i]; tip.show(+b.getAttribute('x') + +b.getAttribute('width') / 2, +b.getAttribute('y'), `<b>${MS[b.dataset.i]}</b> ${a}° to ${h}°`); });
    b.addEventListener('pointerleave', () => { svg.classList.remove('is-hot'); b.classList.remove('is-on'); tip.hide(); });
  });
  return { tl };
}

/* ---- sunshine dial: twelve rays, hover reads the nearest ---- */
function sunshine(box, w) {
  const S = Math.round(Math.min(w, 380)); const c = S / 2; const r0 = S * 0.17; const R = S * 0.46;
  const svg = el('svg', { viewBox: `0 0 ${S} ${S}`, width: S, height: S, role: 'img', 'aria-label': 'Hours of sun a day by month', class: 'dial' }, box);
  const data = season(SUN); const max = 9; const rays = [];
  [3, 6, 9].forEach((v) => el('circle', { cx: c, cy: c, r: r0 + (v / max) * (R - r0), class: 'ring' }, svg));
  data.forEach((v, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2; const r1 = r0 + (v / max) * (R - r0);
    const ray = el('line', { x1: c + Math.cos(a) * r0, y1: c + Math.sin(a) * r0, x2: c + Math.cos(a) * r1, y2: c + Math.sin(a) * r1, class: 'ray', pathLength: 1 }, svg); ray.dataset.i = i; rays.push(ray);
    el('text', { x: c + Math.cos(a) * (R + 14), y: c + Math.sin(a) * (R + 14) + 4, class: 'tx', 'text-anchor': 'middle' }, svg).textContent = MS[i][0];
  });
  const mid = el('text', { x: c, y: c + 2, class: 'dial__v', 'text-anchor': 'middle' }, svg); mid.textContent = (data.reduce((s, v) => s + v, 0) / 12).toFixed(1);
  const sub = el('text', { x: c, y: c + 20, class: 'tx', 'text-anchor': 'middle' }, svg); sub.textContent = 'hours a day';
  const tl = gsap.timeline();
  rays.forEach((ray) => { ray.style.strokeDasharray = 1; ray.style.strokeDashoffset = 1; });
  tl.to(rays, { strokeDashoffset: 0, duration: 1.2, ease: 'expo.out', stagger: 0.07 });
  svg.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect(); const ang = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) + Math.PI / 2;
    const i = (Math.round(((ang + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 12)) % 12;
    rays.forEach((x, k) => x.classList.toggle('is-on', k === i)); svg.classList.add('is-hot');
    mid.textContent = data[i].toFixed(1); sub.textContent = `hours in ${MS[i]}`;
  });
  svg.addEventListener('pointerleave', () => { rays.forEach((x) => x.classList.remove('is-on')); svg.classList.remove('is-hot'); mid.textContent = (data.reduce((s, v) => s + v, 0) / 12).toFixed(1); sub.textContent = 'hours a day'; });
  return { tl };
}

export function initNumbers() {
  const wrap = $('.stats');
  if (wrap) {
    wrap.innerHTML = STATS.map((s) => `<div class="stat" data-fade><span class="stat__v serif" data-count="${s.v}" data-suffix="${s.suffix}">0${s.suffix}</span><span class="stat__l">${s.label}</span></div>`).join('');
    $$('[data-count]', wrap).forEach((n) => {
      const to = +n.dataset.count; const o = { v: 0 };
      ScrollTrigger.create({ trigger: n, start: 'top 88%', once: true, onEnter: () => gsap.to(o, { v: to, duration: reduced() ? 0.01 : 2.4, ease: 'power3.out', onUpdate: () => { n.textContent = Math.round(o.v).toLocaleString('en-US') + n.dataset.suffix; } }) });
    });
  }
  const map = { '.c-snow': snow, '.c-occ': occupancy, '.c-temp': temperature, '.c-sun': sunshine };
  for (const sel in map) { const box = $(`${sel} .chart__box`); if (box) mount(box, map[sel]); }
  document.dispatchEvent(new Event('ch:content'));
}
