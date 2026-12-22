// Four numbers that count up when they come into view.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { STATS } from './data.js';

export function initStats() {
  const wrap = document.querySelector('.stats'); if (!wrap) return; const reduced = document.documentElement.classList.contains('reduced');
  wrap.innerHTML = STATS.map((s) => `<div class="stat"><span class="stat__v serif" data-count="${s.v}" data-suffix="${s.suffix}">0${s.suffix}</span><span class="stat__l" data-fade>${s.label}</span></div>`).join('');
  wrap.querySelectorAll('[data-count]').forEach((n) => {
    const o = { v: 0 };
    ScrollTrigger.create({ trigger: n, start: 'top 88%', once: true, onEnter: () => gsap.to(o, { v: +n.dataset.count, duration: reduced ? 0.01 : 2.4, ease: 'power3.out', onUpdate: () => { n.textContent = Math.round(o.v).toLocaleString('en-US') + n.dataset.suffix; } }) });
  });
  document.dispatchEvent(new Event('ch:content'));
}
