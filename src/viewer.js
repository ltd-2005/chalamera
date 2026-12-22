// Full-screen viewer: the clicked photo grows from its own frame to the whole screen (clip-path, no zoom on hover).
import gsap from 'gsap';
import { setPhoto } from './photo.js';
import { ARROW } from './ui.js';
import { stripes } from './pixel.js';

let root, state = null;
const $ = (s, c = root) => c.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');
const lenisRef = { current: null };
export const bindLenis = (l) => { lenisRef.current = l; };

function build() {
  root = document.createElement('div'); root.className = 'viewer'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Photo viewer');
  root.innerHTML = `
    <div class="viewer__bg"></div>
    <div class="viewer__frame"><div class="viewer__layer"></div></div>
    <div class="viewer__info">
      <h3 class="viewer__title serif"></h3>
      <p class="viewer__line"></p>
    </div>
    <button class="viewer__close" type="button" aria-label="Close"><span></span><span></span></button>
    <div class="viewer__nav"><button class="ib ib--back" type="button" data-d="-1" aria-label="Previous">${ARROW}</button><span class="viewer__count"></span><button class="ib" type="button" data-d="1" aria-label="Next">${ARROW}</button></div>`;
  document.body.append(root);
  $('.viewer__close').addEventListener('click', close);
  $('.viewer__bg').addEventListener('click', close);
  root.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => go(+b.dataset.d)));
  addEventListener('keydown', (e) => {
    if (!state) return;
    if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'Tab') { const f = [...root.querySelectorAll('button, a[href]')].filter((x) => x.offsetParent !== null); if (!f.length) return; const first = f[0], last = f.at(-1); if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
  });
}

const insetFor = (r) => `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 4px)`;

function fill(it, i, n) {
  $('.viewer__title').textContent = it.title; $('.viewer__line').textContent = it.line || '';
  $('.viewer__count').textContent = `${pad(i + 1)} / ${pad(n)}`;
}

// els: optional list of frames, so closing returns to the photo now on screen
export function openViewer(items, index, fromEl, els) {
  if (!root) build();
  const reduced = document.documentElement.classList.contains('reduced');
  state = { items, i: index, from: fromEl, els, prevFocus: document.activeElement };
  root.hidden = false; lenisRef.current?.stop(); document.documentElement.classList.add('is-viewing');
  const it = items[index]; fill(it, index, items.length);
  const layer = $('.viewer__layer'); layer.innerHTML = ''; const first = new Image(); first.alt = it.title; layer.append(setPhoto(first, it.n, 'full'));
  const frame = $('.viewer__frame'); const r = fromEl?.getBoundingClientRect();
  gsap.killTweensOf([frame, $('.viewer__bg'), root.querySelectorAll('.viewer__info > *, .viewer__nav, .viewer__close')]);
  gsap.set($('.viewer__bg'), { opacity: 0 }); gsap.to($('.viewer__bg'), { opacity: 1, duration: reduced ? 0.01 : 0.6 });
  if (r && !reduced) gsap.fromTo(frame, { clipPath: insetFor(r) }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 1.1, ease: 'expo.inOut' });
  else gsap.set(frame, { clipPath: 'inset(0px)' });
  gsap.fromTo(layer.firstChild, { scale: reduced ? 1 : 1.18 }, { scale: 1, duration: reduced ? 0.01 : 1.4, ease: 'expo.out' });
  gsap.fromTo(root.querySelectorAll('.viewer__info > *, .viewer__nav, .viewer__close'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: reduced ? 0.01 : 0.8, ease: 'power3.out', stagger: 0.07, delay: reduced ? 0 : 0.55 });
  $('.viewer__close').focus({ preventScroll: true });
}

function go(d) {
  if (!state) return; const n = state.items.length; state.i = (state.i + d + n) % n;
  const it = state.items[state.i]; const layer = $('.viewer__layer');
  const next = new Image(); next.alt = it.title; setPhoto(next, it.n, 'full'); next.className = 'viewer__in'; layer.append(next);
  stripes(next, { n: 9, duration: 1, from: d, onComplete: () => { [...layer.children].forEach((x) => { if (x !== next && x.compareDocumentPosition(next) & 4) x.remove(); }); } });
  fill(it, state.i, n);
  gsap.fromTo(root.querySelectorAll('.viewer__title, .viewer__line'), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.05 });
}

export function close() {
  if (!state) return; const s = state; state = null;
  const frame = $('.viewer__frame'); const reduced = document.documentElement.classList.contains('reduced');
  const done = () => { root.hidden = true; document.documentElement.classList.remove('is-viewing'); lenisRef.current?.start(); s.prevFocus?.focus?.({ preventScroll: true }); };
  gsap.to(root.querySelectorAll('.viewer__info > *, .viewer__nav, .viewer__close'), { opacity: 0, duration: 0.25 });
  const r = (s.els?.[s.i] || s.from)?.getBoundingClientRect(); const inView = r && r.bottom > 0 && r.top < innerHeight;
  gsap.to($('.viewer__bg'), { opacity: 0, duration: 0.6, delay: 0.2 });
  if (inView && !reduced) gsap.to(frame, { clipPath: insetFor(r), duration: 0.9, ease: 'expo.inOut', onComplete: done });
  else gsap.to(frame, { opacity: 0, duration: 0.4, onComplete: () => { gsap.set(frame, { opacity: 1 }); done(); } });
}
