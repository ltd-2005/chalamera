// Puts finished pictures into the site: npm run photos -- <folder> [--trim]
// Files are matched by the words in their name (12-the-frozen-lake.jpg, the-frozen-lake.png) or, failing that, by the leading number.
// Photos are cropped to their slot, cut-outs lose their magenta, textures become faint repeating overlays. --trim removes a plain border first.
import sharp from 'sharp';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PHOTOS } from '../src/data.js';

const [folder, ...flags] = process.argv.slice(2); if (!folder) { console.error('Usage: npm run photos -- <folder> [--trim]'); process.exit(1); }
const MAX = { '16:9': [2560, 1440], '4:5': [1440, 1800], '3:2': [2100, 1400], '3:5': [1380, 2300] };
const base = (f) => f.replace(/\.[^.]+$/, '').toLowerCase(); const plain = (f) => base(f).replace(/^\d+[-_ ]*/, '').replace(/[-_ ]+/g, '-');
const files = readdirSync(folder).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)); const used = new Set();
const find = (p) => files.find((f) => plain(f) === p.slug) || files.find((f) => { const m = base(f).match(/^(\d+)/); const known = PHOTOS.some((q) => q.slug === plain(f)); return m && +m[1] === p.id && !known; });

const open = async (path) => { let im = sharp(path).rotate(); if (flags.includes('--trim')) im = sharp(await im.trim({ threshold: 12 }).toBuffer()); return im; };
// magenta becomes transparent, and the pink tint it leaves on the edges is taken out
async function cutOut(im) {
  const { data: d, info } = await im.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < d.length; i += 4) { const m = Math.min(d[i], d[i + 2]) - d[i + 1]; if (m <= 40) continue; const a = Math.max(0, 1 - (m - 40) / 130); const g = d[i + 1]; d[i] = Math.min(d[i], g + 40); d[i + 2] = Math.min(d[i + 2], g + 40); d[i + 3] = Math.round(d[i + 3] * a); }
  return sharp(d, { raw: { width: info.width, height: info.height, channels: 4 } });
}
// keeps only how each point differs from the average, blends opposite edges, and saves that as a see-through overlay
async function texture(im, name, w, h, strength, tint) {
  const e = Math.round(w * 0.12), W = w + e, H = h + e; const s = await im.resize(W, H, { fit: 'cover' }).greyscale().raw().toBuffer(); const ch = s.length / (W * H);
  const blur = await sharp(s, { raw: { width: W, height: H, channels: ch } }).blur(60).raw().toBuffer(); const v = (x, y) => s[(y * W + x) * ch] - blur[(y * W + x) * ch];
  const d = Buffer.alloc(w * h * 4); const row = (x, y) => (x < e ? v(x, y) * (x / e) + v(x + w, y) * (1 - x / e) : v(x, y));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = (y < e ? row(x, y) * (y / e) + row(x, y + h) * (1 - y / e) : row(x, y)) * strength; const k = (y * w + x) * 4; if (tint) { d[k] = tint[0]; d[k + 1] = tint[1]; d[k + 2] = tint[2]; d[k + 3] = Math.max(0, Math.min(70, 10 - q)); } else { const c = q > 0 ? 255 : 0; d[k] = d[k + 1] = d[k + 2] = c; d[k + 3] = Math.min(60, Math.abs(q)); } }
  await sharp(d, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 72 }).toFile(`src/textures/${name}.webp`);
}

let done = 0;
for (const p of PHOTOS) {
  const f = find(p); if (!f) continue; used.add(f); const im = await open(join(folder, f));
  if (p.key === 'footer-far') await im.resize(2560, 1440, { fit: 'cover' }).webp({ quality: 84 }).toFile('src/footer/far.webp');
  else if (p.key === 'footer-near') await (await cutOut(im.resize(2560, 1440, { fit: 'cover' }))).webp({ quality: 84 }).toFile('src/footer/near.webp');
  else if (p.key.startsWith('door')) { const cut = await (await cutOut(im)).png().toBuffer(); await sharp(cut).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 20 }).resize(720, 1920, { fit: 'fill' }).webp({ quality: 84 }).toFile(`src/footer/shutter-${p.key.slice(5)}.webp`); }
  else if (p.key === 'tx-wool') await texture(im, 'wool', 480, 400, 0.9);
  else if (p.key === 'tx-pine') await texture(im, 'pine', 1200, 900, 0.8, [122, 78, 40]);
  else { const [w, h] = MAX[p.ratio]; await im.resize(w, h, { fit: 'cover', withoutEnlargement: false }).jpeg({ quality: 86, mozjpeg: true }).toFile(`public/images/img-${String(p.id).padStart(2, '0')}.jpg`); }
  console.log(`${p.id}. ${p.title} <- ${f}`); done++;
}
console.log(`${done} of ${PHOTOS.length} placed. Not recognised: ${files.filter((f) => !used.has(f)).join(', ') || 'none'}`);
