// Shell pieces: menu, sound, sticky list, entry gate.
import gsap from 'gsap';
import { HOTEL, img, photoOf, focusOf } from './data.js';
import { swipe } from './pixel.js';

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = () => root.classList.contains('reduced');
export const ARROW = '<svg class="arw" viewBox="0 0 44 18" aria-hidden="true"><path d="M1.5 9.8C12 7.2 27 8 42 9M33 1.6c1.8 3.4 5 6.1 9 7.4-4.2.9-7.4 3.6-9.4 7.4"/></svg>';

/* ---------- menu: the white pill folds into "Menu" after the first screen, and opens a stacked list ---------- */
export function menu(lenis) {
  const pill = $('.pill'), nav = $('.nav'), btn = $('.pill__btn'), panel = $('.menu'); if (!pill) return;
  let folded = null; let open = false;
  const wide = () => innerWidth > 900;
  const size = () => { pill.style.width = (folded ? btn.offsetWidth : nav.scrollWidth) + 8 + 'px'; };
  const fold = (v) => { if (v === folded) return; folded = v; pill.classList.toggle('is-folded', v); nav.inert = v; btn.tabIndex = v ? 0 : -1; size(); };
  const check = (l) => fold(!wide() || (l?.animatedScroll ?? scrollY) > innerHeight * 0.55);
  check(); document.fonts.ready.then(size); addEventListener('resize', () => { check(); size(); }); addEventListener('scroll', () => check(), { passive: true }); lenis?.on('scroll', (l) => { if (l.isScrolling === 'smooth') check(l); });
  const items = $$('.menu__list a, .menu__foot > *', panel);
  const clip = () => { const r = pill.getBoundingClientRect(), b = panel.getBoundingClientRect(); return `inset(${r.top - b.top}px ${b.right - r.right}px ${b.bottom - r.bottom}px ${r.left - b.left}px round 7px)`; };
  const toggle = (v) => {
    if (v === open) return; open = v; btn.setAttribute('aria-expanded', v); const d = reduced() ? 0.01 : 1;
    gsap.killTweensOf([panel, items]);
    if (v) {
      panel.hidden = false; lenis?.stop(); root.classList.add('is-menu');
      gsap.fromTo(panel, { clipPath: clip() }, { clipPath: 'inset(0px 0px 0px 0px round 10px)', duration: 0.8 * d, ease: 'expo.inOut' });
      gsap.fromTo(items, { yPercent: 70, rotationX: -80, opacity: 0, transformPerspective: 700, transformOrigin: '50% 100%' }, { yPercent: 0, rotationX: 0, opacity: 1, duration: 0.8 * d, ease: 'expo.out', stagger: 0.05 * d, delay: 0.3 * d });
      $('.menu__close', panel).focus({ preventScroll: true });
    } else {
      lenis?.start(); root.classList.remove('is-menu');
      gsap.to(items, { opacity: 0, duration: 0.2 * d }); gsap.fromTo(panel, { clipPath: 'inset(0px 0px 0px 0px round 10px)' }, { clipPath: clip(), duration: 0.6 * d, ease: 'expo.inOut', onComplete: () => { panel.hidden = true; } });
      btn.focus({ preventScroll: true });
    }
  };
  btn.addEventListener('click', () => toggle(true)); $('.menu__close', panel).addEventListener('click', () => toggle(false));
  document.addEventListener('pointerdown', (e) => { if (open && !panel.contains(e.target)) toggle(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
  const clock = $('.menu__clock'); const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: HOTEL.tz, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  setInterval(() => { if (open || !clock.textContent) clock.textContent = `${HOTEL.village} ${fmt.format(new Date())}`; }, 500);
}

/* ---------- sound: wind and far bells, made in the browser, no audio file ---------- */
let audio = null;
function build() {
  const ac = new (window.AudioContext || window.webkitAudioContext)(); const out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
  const len = ac.sampleRate * 6; const buf = ac.createBuffer(1, len, ac.sampleRate); const ch = buf.getChannelData(0); let b = 0;
  for (let i = 0; i < len; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; ch[i] = b * 3.2; }
  for (let i = 0; i < 4000; i++) { const k = i / 4000; ch[i] = ch[i] * k + ch[len - 4000 + i] * (1 - k); }
  const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.loopEnd = 6 - 4000 / ac.sampleRate; const band = ac.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 420; band.Q.value = 0.7;
  const wind = ac.createGain(); wind.gain.value = 0.5; const lfo = ac.createOscillator(); lfo.frequency.value = 0.07; const lg = ac.createGain(); lg.gain.value = 230; lfo.connect(lg).connect(band.frequency); lfo.start();
  src.connect(band).connect(wind).connect(out); src.start();
  const bell = () => {
    if (audio?.on && !document.hidden) { const t = ac.currentTime, f = [523, 587, 659, 784][(Math.random() * 4) | 0]; [1, 2.76, 5.4].forEach((m, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 / (i * 2 + 1), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2 / (i + 1)); o.connect(g).connect(out); o.start(t); o.stop(t + 3.4); }); }
    setTimeout(bell, 5000 + Math.random() * 9000);
  };
  setTimeout(bell, 2500);
  return { ac, out, on: false };
}
export function setSound(on) {
  if (on && !audio) { try { audio = build(); } catch { return; } }
  if (audio) { audio.on = on; if (on) audio.ac.resume(); audio.out.gain.setTargetAtTime(on ? 0.5 : 0, audio.ac.currentTime, 0.5); if (!on) setTimeout(() => { if (!audio.on) audio.ac.suspend(); }, 2500); }
  sessionStorage.setItem('ch-sound', on ? '1' : '0');
  $$('[data-sound]').forEach((b) => { b.setAttribute('aria-pressed', on); b.classList.toggle('is-on', on); const t = $('.snd__t', b); if (t) t.textContent = on ? 'Sound on' : 'Turn on your sound'; });
}
export function sound() {
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-sound]'); if (b) setSound(b.getAttribute('aria-pressed') !== 'true'); });
  // browsers only allow sound after a click, so a kept choice starts again on the first one
  if (sessionStorage.getItem('ch-sound') === '1') addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-sound]')) setSound(true); }, { once: true });
  document.addEventListener('visibilitychange', () => { if (audio?.on) document.hidden ? audio.ac.suspend() : audio.ac.resume(); });
}

/* ---------- sticky list that follows the chapter on screen ---------- */
export function toc(ScrollTrigger, lenis) {
  const box = $('.toc'); if (!box) return; const links = $$('a', box); const dot = $('.toc__dot', box);
  const set = (i) => { links.forEach((a, k) => a.classList.toggle('is-on', k === i)); dot.style.transform = `translateY(${links[i].offsetTop + links[i].offsetHeight / 2}px)`; };
  links.forEach((a, i) => {
    const sec = $(a.getAttribute('href')); ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && set(i) });
    a.addEventListener('click', (e) => { e.preventDefault(); lenis ? lenis.scrollTo(sec, { offset: -innerHeight * 0.16, duration: 1.4 }) : sec.scrollIntoView(); });
  });
  set(0);
}

/* ---------- entry gate: once a visit, after the loader. Enter plays four short frames, Skip goes straight in ---------- */
const FILM = [['lantern', 'The bus leaves you at the lantern.'], ['first-tracks', 'The snow is the only thing falling.'], ['stove-fire', 'The stove was lit at six.'], ['night-roof', 'And the night is properly dark.']];
export function gate() {
  if (sessionStorage.getItem('ch-in')) return Promise.resolve();
  const g = document.createElement('div'); g.className = 'gate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Welcome');
  g.innerHTML = `<div class="gate__in">
      <svg class="gate__sig" viewBox="0 0 320 110" aria-hidden="true"><path pathLength="1" d="M6 92 C40 78 58 34 84 14 C96 32 104 46 116 58 C126 44 134 34 146 26 C164 48 176 74 204 84 C176 92 150 78 128 88 C112 95 126 104 146 98 C188 86 236 92 314 70"/></svg>
      <p class="gate__t">A house above the clouds, with the stove already lit.</p>
      <div class="gate__a"><button class="btn btn--light btn--lg gate__enter" type="button"><span class="btn__t" data-text="Enter">Enter</span></button></div>
      <button class="gate__snd" type="button" data-sound aria-pressed="false"><span class="snd" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="snd__t">Turn on your sound</span></button>
    </div>
    <div class="film" hidden><div class="film__f"></div><p class="film__t"></p></div>
    <button class="gate__skip" type="button">Skip</button>`;
  document.body.append(g); const frames = FILM.map(([n]) => { const im = new Image(); im.alt = photoOf(n).title; im.src = img(n, 'm'); im.style.objectPosition = focusOf(n); im.decode().catch(() => {}); return im; });
  const parts = $$('.gate__in > *', g); const r = reduced();
  if (!r) { gsap.from($('.gate__sig path', g), { strokeDasharray: '1 1', strokeDashoffset: 1, duration: 1.6, ease: 'power2.inOut' }); gsap.from(parts.slice(1), { yPercent: 60, rotationX: -80, opacity: 0, transformPerspective: 700, transformOrigin: '50% 100%', duration: 1, ease: 'expo.out', stagger: 0.12, delay: 0.5 }); }
  $('.gate__enter', g).focus({ preventScroll: true });
  return new Promise((resolve) => {
    let over = false; const timers = [];
    const end = () => { if (over) return; over = true; timers.forEach(clearTimeout); sessionStorage.setItem('ch-in', '1'); removeEventListener('keydown', key); gsap.killTweensOf($$('*', g)); resolve(); gsap.fromTo(g, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: r ? 0.01 : 0.9, ease: 'expo.inOut', onComplete: () => g.remove() }); };
    const key = (e) => { if (e.key === 'Escape') end(); };
    addEventListener('keydown', key); $('.gate__skip', g).addEventListener('click', end);
    $('.gate__enter', g).addEventListener('click', () => {
      if (r) { end(); return; }
      const film = $('.film', g), f = $('.film__f', g), t = $('.film__t', g);
      gsap.to('.gate__in', { opacity: 0, duration: 0.35, onComplete: () => { $('.gate__in', g).hidden = true; film.hidden = false; $('.gate__skip', g).focus({ preventScroll: true }); play(0); } });
      const play = (i) => {
        if (over) return; if (i === FILM.length) { end(); return; }
        const [n, line] = FILM[i]; t.textContent = line; const im = frames[i];
        if (i) swipe(f, im, { duration: 0.95 }); else { f.append(im); gsap.fromTo(f, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'power3.inOut' }); }
        gsap.fromTo(t, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: 0.35 });
        timers.push(setTimeout(() => gsap.to(t, { opacity: 0, duration: 0.3 }), 2000), setTimeout(() => play(i + 1), 2250));
      };
    });
  });
}
