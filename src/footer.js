// Footer: a shuttered window opens, its view grows to the whole screen, the details stand in the sky on dotted lines,
// then they leave and the name rises from behind the hills. Snow falls the whole time.
export function footer({ gsap, lenis, reduced }) {
  const foot = document.querySelector('.site-footer'); if (!foot) return;
  const $ = (s) => foot.querySelector(s), $$ = (s) => [...foot.querySelectorAll(s)];
  $('.foot__up').addEventListener('click', () => (lenis ? lenis.scrollTo(0, { duration: 2.2 }) : scrollTo(0, 0)));
  if (reduced) return;
  snow($('.foot__snow'), gsap);
  const scene = $('.foot__scene'), shut = $('.foot__shut'), [sl, sr] = $$('.foot__shut i'), word = $('.foot__word'), pegs = $$('.peg'), up = $('.foot__up');
  const box = () => { const p = $('.foot'); return { t: shut.offsetTop, l: shut.offsetLeft, r: p.offsetWidth - shut.offsetLeft - shut.offsetWidth, b: p.offsetHeight - shut.offsetTop - shut.offsetHeight }; };
  gsap.set(pegs, { clipPath: 'inset(110% -40% -5% -10%)' });
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: foot, start: 'top 35%', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } });
  tl.fromTo(sl, { rotationY: 0 }, { rotationY: -112, duration: 1.7, ease: 'power2.inOut' }, 0.5).fromTo(sr, { rotationY: 0 }, { rotationY: 112, duration: 1.7, ease: 'power2.inOut' }, 0.5)
    .fromTo(scene, { clipPath: () => { const b = box(); return `inset(${b.t}px ${b.r}px ${b.b}px ${b.l}px round 6px)`; } }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 2.2, ease: 'power2.inOut' }, 1.7)
    .to(sl, { x: () => -innerWidth * 0.6, duration: 2.2, ease: 'power2.inOut' }, 1.7).to(sr, { x: () => innerWidth * 0.6, duration: 2.2, ease: 'power2.inOut' }, 1.7)
    .to('.foot__side--l', { x: () => -innerWidth * 0.5, duration: 1.7, ease: 'power2.in' }, 1.3).to('.foot__side--r', { x: () => innerWidth * 0.5, duration: 1.7, ease: 'power2.in' }, 1.3)
    .fromTo('.foot__near', { scale: 1.16, yPercent: 7 }, { scale: 1, yPercent: 0, duration: 7.4, ease: 'power1.out' }, 1.2)
    .fromTo(pegs, { clipPath: 'inset(110% -40% -5% -10%)' }, { clipPath: 'inset(0% -40% -5% -10%)', duration: 1, ease: 'power2.out', stagger: 0.16 }, 3.7)
    .fromTo('.foot__pegs', { '--sh': 0 }, { '--sh': innerWidth < 900 ? 1 : 0.45, duration: 1 }, 3.7).to('.foot__pegs', { '--sh': 0, duration: 1 }, 7)
    .to(pegs, { y: () => -innerHeight, duration: 1.1, ease: 'power2.in', stagger: 0.1 }, 6.7)
    .fromTo(word, { y: () => innerHeight * 0.95 }, { y: 0, duration: 2, ease: 'power2.out' }, 7.7)
    .fromTo(up, { clipPath: 'inset(-10% 110% -30% -5%)' }, { clipPath: 'inset(-10% -10% -30% -5%)', duration: 0.7 }, 8.8).to({}, { duration: 0.5 }, 9.5);
  [['.logo', -60, 0], ['.pill', 0, -140], ['.head__r', 60, 0]].forEach(([q, x, y], i) => tl.to(q, { x: x + 'vw', y, ease: 'power2.in', duration: 0.9 }, 6.7 + i * 0.06));
  // a link reached by keyboard brings its part of the scene into view
  foot.addEventListener('focusin', (e) => { if (!e.target.closest('.peg')) return; const y = foot.offsetTop + (foot.offsetHeight - innerHeight) * 0.52; if (Math.abs(scrollY - y) > innerHeight * 0.4) lenis ? lenis.scrollTo(y, { duration: 0.8 }) : scrollTo(0, y); });
}

export function snow(c, gsap, { stars: withStars = true, amount = 1, active = () => true } = {}) {
  const x = c.getContext('2d'); let w = 0, h = 0, live = false, t = 0; const N = Math.round((innerWidth < 700 ? 60 : 130) * amount);
  const flakes = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() ** 2 * 2.6, s: Math.random() * 6 })); const stars = Array.from({ length: withStars ? 26 : 0 }, () => [Math.random(), Math.random() * 0.3, Math.random() * 6]);
  const size = () => { w = c.offsetWidth; h = c.offsetHeight; const d = Math.min(1.5, devicePixelRatio); c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size); new IntersectionObserver(([e]) => { live = e.isIntersecting; }).observe(c);
  gsap.ticker.add((_, dt) => {
    if (!live || document.hidden || !active()) return; const k = Math.min(50, dt) / 1000; t += k; x.clearRect(0, 0, w, h); x.fillStyle = '#fff';
    for (const [a, b, s] of stars) { x.globalAlpha = Math.max(0, Math.sin(t * 1.3 + s)) * 0.9; x.fillRect(a * w, b * h, 2, 2); }
    for (const f of flakes) { f.y += k * (0.022 + f.r * 0.02); f.x += Math.sin(t * 0.7 + f.s) * k * 0.012 + k * 0.006; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); } if (f.x > 1.02) f.x = -0.02; x.globalAlpha = 0.3 + f.r * 0.2; x.beginPath(); x.arc(f.x * w, f.y * h, f.r, 0, 7); x.fill(); }
  });
}
