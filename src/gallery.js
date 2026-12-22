// Photo mosaic: every tile reveals in its own way, drifts at its own depth with the pointer, and opens in the viewer.
import { GALLERY, PHOTOS, img } from './data.js';
import { openViewer } from './viewer.js';
import { depth } from './fx.js';

export function initMosaic() {
  const host = document.querySelector('.mosaic__grid'); if (!host) return;
  const ratio = (n) => { const r = PHOTOS.find((p) => p.id === n)?.ratio || '3:2'; const [a, b] = r.split(':'); return `${a} / ${b}`; };
  host.innerHTML = GALLERY.map((g, i) => `
    <figure class="mos" style="--c:${g.c}">
      <button class="mos__btn" type="button" data-view data-i="${i}" aria-label="Open ${g.title}">
        <span class="ph" style="aspect-ratio:${ratio(g.n)}" data-img data-depth="${(0.4 + (i % 4) * 0.3).toFixed(1)}" data-v="${g.v}" data-photo="${g.n}"></span>
      </button>
      <figcaption class="mos__cap" data-fade><b>${g.title}</b><span>${g.line}</span></figcaption>
    </figure>`).join('');
  const items = GALLERY.map((g) => ({ n: g.n, title: g.title, line: g.line }));
  host.querySelectorAll('.mos__btn').forEach((b) => b.addEventListener('click', () => openViewer(items, +b.dataset.i, b.querySelector('.ph'), [...host.querySelectorAll('.ph')])));
  // the others quiet down while one is hovered
  host.addEventListener('pointerover', (e) => { const m = e.target.closest('.mos'); host.classList.toggle('is-pick', !!m); host.querySelectorAll('.mos').forEach((x) => x.classList.toggle('is-on', x === m)); });
  host.addEventListener('pointerleave', () => { host.classList.remove('is-pick'); host.querySelectorAll('.mos').forEach((x) => x.classList.remove('is-on')); });
  depth(document.querySelector('.mosaic'), '.mos .ph', 22);
  document.dispatchEvent(new Event('ch:content'));
}
