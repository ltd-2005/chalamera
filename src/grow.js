// A room photo grows out of its tile into the full-screen top of the room page, on the same document.
// The address changes to the real room page, so reload, share and Back all work.
import { ROOMS } from './data.js';
import { setPhoto } from './photo.js';
import { renderRoom } from './room.js';

let env = null; let home = null; // home: what to put back on close
export const bindGrow = (e) => {
  env = e;
  addEventListener('popstate', (ev) => { if (home && !ev.state?.room) closeRoom(true); else if (ev.state?.room) { sessionStorage.setItem('ch-nav', '1'); location.reload(); } });
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && home && !document.documentElement.classList.contains('is-menu')) closeRoom(); });
};
const reduced = () => document.documentElement.classList.contains('reduced');
const inset = (r, rad) => `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round ${rad}px)`;
const FULL = 'inset(0px 0px 0px 0px round 0px)';
const sheet = (n) => { const d = document.createElement('div'); d.className = 'grow'; const im = new Image(); im.alt = ''; setPhoto(im, n, 'full'); d.append(im); document.body.append(d); return d; };
// the page height has just changed, so Lenis measures again before it moves
const jump = (y) => { if (env.lenis) { env.lenis.resize(); env.lenis.scrollTo(y, { immediate: true, force: true }); } scrollTo(0, y); };

export function openRoom(slug, el) {
  const room = ROOMS.find((r) => r.slug === slug); if (!room || document.querySelector('.grow')) return;
  const { gsap, ScrollTrigger, lenis } = env; const shape = el.querySelector?.('.ph') || el; const r = shape.getBoundingClientRect(); const rad = parseFloat(getComputedStyle(shape).borderRadius) || 0;
  const g = sheet(room.photos[0]); lenis?.stop();
  const swap = () => {
    const now = [...document.querySelectorAll('main')].find((m) => m.getClientRects().length); const main = document.createElement('main'); main.className = 'roompage'; now.after(main);
    if (home) now.remove(); // a room opened from another room replaces it
    else {
      const held = ScrollTrigger.getAll().filter((t) => now.contains(t.trigger)); home = { main: now, y: scrollY, el, rad, held, title: document.title };
      held.forEach((t) => t.disable(false)); now.style.display = 'none';
    }
    renderRoom(main, slug, env); jump(0);
    history[history.state?.room ? 'replaceState' : 'pushState']({ room: slug }, '', `room.html?r=${slug}`);
    env.content(); ScrollTrigger.refresh(); lenis?.start(); document.querySelector('.room-hero__close').focus({ preventScroll: true });
    requestAnimationFrame(() => requestAnimationFrame(() => g.remove()));
  };
  if (reduced()) { swap(); return; }
  gsap.fromTo(g, { clipPath: inset(r, Math.min(rad, r.width / 2)) }, { clipPath: FULL, duration: 1.1, ease: 'expo.inOut', onComplete: () => g.firstChild.decode().catch(() => {}).then(swap) });
  gsap.fromTo(g.firstChild, { scale: 1.15 }, { scale: 1, duration: 1.1, ease: 'expo.inOut' });
}

export function closeRoom(popped) {
  if (!home || document.querySelector('.grow')) return; const { gsap, ScrollTrigger, lenis } = env; const h = home; home = null;
  const main = document.querySelector('main.roompage'); const slug = main.dataset.slug; const g = sheet(ROOMS.find((r) => r.slug === slug).photos[0]); lenis?.stop();
  // Back is asynchronous and resets the scroll, so the page is put back only after it has landed
  const landed = popped ? Promise.resolve() : new Promise((r) => { addEventListener('popstate', r, { once: true }); setTimeout(r, 400); history.back(); });
  const settle = () => landed.then(() => requestAnimationFrame(() => requestAnimationFrame(back)));
  const back = () => {
    main.remove(); h.main.style.display = ''; h.held.forEach((t) => t.enable(false)); document.title = h.title; ScrollTrigger.refresh(); jump(h.y);
    const r = (h.el.querySelector?.('.ph') || h.el).getBoundingClientRect(); const done = () => { g.remove(); lenis?.start(); h.el.focus?.({ preventScroll: true }); };
    if (reduced()) { done(); return; }
    // a push-apart row has closed again by now, so the photo folds into a line at the middle of the row
    const to = r.width > 4 ? r : { left: r.left - 1, right: r.left + 1, top: r.top, bottom: r.bottom };
    gsap.fromTo(g, { clipPath: FULL }, { clipPath: inset(to, Math.min(h.rad, r.width / 2)), duration: 1, ease: 'expo.inOut', onComplete: done });
  };
  if (scrollY > innerHeight * 0.4 && !reduced()) gsap.fromTo(g, { clipPath: 'inset(100% 0px 0px 0px)' }, { clipPath: 'inset(0% 0px 0px 0px)', duration: 0.6, ease: 'expo.inOut', onComplete: settle }); else settle();
}
export const isGrown = () => !!home;
