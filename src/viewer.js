// Full-screen viewer: the clicked photo grows from its own frame to the whole screen (clip-path, no zoom on hover).
import gsap from 'gsap';
import { img } from './data.js';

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
      <ul class="viewer__facts"></ul>
      <a class="btn btn--light viewer__go" href="#"><span class="btn__t" data-text="Open the room">Open the room</span></a>
    </div>
    <button class="viewer__close" type="button" aria-label="Close"><span></span><span></span></button>
    <div class="viewer__nav"><button class="sq" type="button" data-d="-1" aria-label="Previous">&larr;</button><span class="viewer__count"></span><button class="sq" type="button" data-d="1" aria-label="Next">&rarr;</button></div>`;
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
  const f = $('.viewer__facts'); f.innerHTML = (it.facts || []).map((x) => `<li>${x}</li>`).join(''); f.hidden = !it.facts?.length;
  const go = $('.viewer__go'); go.hidden = !it.href; if (it.href) { go.href = it.href; go.querySelector('.btn__t').dataset.text = it.cta || 'Open the room'; go.querySelector('.btn__t').textContent = it.cta || 'Open the room'; }
  $('.viewer__count').textContent = `${pad(i + 1)} / ${pad(n)}`;
}

export function openViewer(items, index, fromEl) {
  if (!root) build();
  const reduced = document.documentElement.classList.contains('reduced');
  state = { items, i: index, from: fromEl, prevFocus: document.activeElement };
  root.hidden = false; lenisRef.current?.stop(); document.documentElement.classList.add('is-viewing');
  const it = items[index]; fill(it, index, items.length);
  const layer = $('.viewer__layer'); layer.innerHTML = `<img alt="" src="${img(it.n)}">`;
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
  const next = new Image(); next.alt = ''; next.src = img(it.n); next.className = 'viewer__in'; layer.append(next);
  const from = d > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
  const old = layer.firstElementChild;
  gsap.fromTo(next, { clipPath: from }, { clipPath: 'inset(0 0 0 0)', duration: 0.9, ease: 'expo.inOut', onComplete: () => { old?.remove(); next.classList.remove('viewer__in'); next.style.clipPath = ''; } });
  fill(it, state.i, n);
  gsap.fromTo(root.querySelectorAll('.viewer__title, .viewer__line, .viewer__facts li'), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.05 });
}

export function close() {
  if (!state) return; const s = state; state = null;
  const frame = $('.viewer__frame'); const reduced = document.documentElement.classList.contains('reduced');
  const done = () => { root.hidden = true; document.documentElement.classList.remove('is-viewing'); lenisRef.current?.start(); s.prevFocus?.focus?.({ preventScroll: true }); };
  gsap.to(root.querySelectorAll('.viewer__info > *, .viewer__nav, .viewer__close'), { opacity: 0, duration: 0.25 });
  const r = s.from?.getBoundingClientRect(); const inView = r && r.bottom > 0 && r.top < innerHeight;
  gsap.to($('.viewer__bg'), { opacity: 0, duration: 0.6, delay: 0.2 });
  if (inView && !reduced) gsap.to(frame, { clipPath: insetFor(r), duration: 0.9, ease: 'expo.inOut', onComplete: done });
  else gsap.to(frame, { opacity: 0, duration: 0.4, onComplete: () => { gsap.set(frame, { opacity: 1 }); done(); } });
}
