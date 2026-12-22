// Picks the right file size for each place, and keeps a loaded smaller copy underneath while a bigger one arrives.
import { img, ratioOf, focusOf, LONG } from './data.js';

const loaded = new Map();
// cssWidth: how wide the whole picture is drawn, in CSS pixels or as a CSS length. A full-screen photo covers the window.
export function setPhoto(im, key, cssWidth) {
  const r = ratioOf(key); const width = (size) => Math.round(LONG[size] * Math.min(1, r));
  im.style.objectPosition = focusOf(key);
  if (loaded.has(key)) im.style.background = `url("${loaded.get(key)}") ${focusOf(key)} / cover`;
  const k = Math.min(1, 2 / devicePixelRatio); // twice the CSS size is enough, also on 3x phones
  im.sizes = cssWidth === 'full' ? `calc(max(100vw, ${Math.round(r * 100)}vh) * ${k.toFixed(2)})` : `${Math.ceil(cssWidth * k)}px`;
  im.srcset = ['s', 'm', 'l'].map((s) => `${img(key, s)} ${width(s)}w`).join(', '); im.src = img(key, 'm');
  im.addEventListener('load', () => { loaded.set(key, im.currentSrc); }, { once: true });
  return im;
}
// the drawn width of a picture that covers a box
export const coverWidth = (el, key) => { const w = el.offsetWidth, h = el.offsetHeight; return Math.max(w, h * ratioOf(key)) || 480; };
