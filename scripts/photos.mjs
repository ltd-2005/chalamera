// Puts finished pictures into the site: npm run photos -- <folder> [--trim]
// Files are matched by the words in their name (12-the-frozen-lake.jpg, the-frozen-lake.png) or, failing that, by the leading number.
// Photos are cropped to their slot and saved in three sizes (never enlarged), cut-outs lose their magenta, textures become faint repeating overlays. --trim removes a plain border first.
import sharp from 'sharp';
import { readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { PHOTOS, LONG, SIZES, img, ratioOf } from '../src/data.js';

const [folder, ...flags] = process.argv.slice(2); if (!folder) { console.error('Usage: npm run photos -- <folder> [--trim]'); process.exit(1); }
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
// Cuts the picture where its pattern repeats, blends the last strip into the first, and keeps only how each point differs from its
// surroundings, as a see-through overlay. The tile is saved at the picture's own scale; its size is printed for the CSS.
async function texture(im, name, width, strength, tint) {
  const { data, info } = await im.greyscale().raw().toBuffer({ resolveWithObject: true }); const W = info.width, H = info.height, ch = info.channels;
  const blur = await sharp(data, { raw: { width: W, height: H, channels: ch } }).blur(40).raw().toBuffer(); const f = Float32Array.from({ length: W * H }, (_, i) => data[i * ch] - blur[i * ch]);
  const e = Math.round(Math.min(W, H) * 0.07); const at = (x, y) => f[y * W + x];
  const seam = (N, M, get) => { let best = Infinity, cut = 0; for (let c = Math.round(N * 0.7); c <= N - e; c++) { let q = 0; for (let j = 0; j < M; j += 3) for (let i = 0; i < e; i += 2) q += (get(i, j) - get(i + c, j)) ** 2; if (q < best) { best = q; cut = c; } } return cut; };
  const w = seam(W, H, at), h = seam(H, W, (i, j) => at(j, i)); const d = Buffer.alloc(w * h * 4);
  const row = (x, y) => (x < e ? at(x, y) * (x / e) + at(x + w, y) * (1 - x / e) : at(x, y));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = (y < e ? row(x, y) * (y / e) + row(x, y + h) * (1 - y / e) : row(x, y)) * strength; const k = (y * w + x) * 4;
    if (tint) { d[k] = tint[0]; d[k + 1] = tint[1]; d[k + 2] = tint[2]; d[k + 3] = Math.max(0, Math.min(34, 12 - q)); } else { d[k] = d[k + 1] = d[k + 2] = q > 0 ? 255 : 0; d[k + 3] = Math.min(70, Math.abs(q)); }
  }
  await sharp(d, { raw: { width: w, height: h, channels: 4 } }).resize({ width, withoutEnlargement: true }).webp({ quality: 60, alphaQuality: 60 }).toFile(`src/textures/${name}.webp`); console.log(`${name}: ${w} x ${h}`);
}

const only = flags.includes('--avif'); // --avif: only (re)make the AVIF copies of the photos
let done = 0;
for (const p of flags.includes('--previews') ? [] : PHOTOS) { // --previews: only remake src/tiny.js
  const f = find(p); if (!f) continue; used.add(f); const im = await open(join(folder, f));
  if (only && /^(footer|door|tx)/.test(p.key)) continue;
  if (p.key === 'footer-far') await im.resize(2560, 1440, { fit: 'cover', withoutEnlargement: true }).webp({ quality: 84 }).toFile('src/footer/far.webp');
  else if (p.key === 'footer-near') await (await cutOut(im.resize(2560, 1440, { fit: 'cover', withoutEnlargement: true }))).webp({ quality: 84 }).toFile('src/footer/near.webp');
  else if (p.key.startsWith('door')) { const cut = await (await cutOut(im)).png().toBuffer(); await sharp(cut).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 20 }).resize({ height: 1500, withoutEnlargement: true }).webp({ quality: 84 }).toFile(`src/footer/shutter-${p.key.slice(5)}.webp`); }
  else if (p.key === 'tx-wool') await texture(im, 'wool', 560, 1);
  else if (p.key === 'tx-pine') await texture(im, 'pine', 1050, 1.3, [122, 78, 40]);
  else {
    const r = ratioOf(p.key), src = await im.toBuffer(), m = await sharp(src).metadata(); const long = Math.min(LONG.l, Math.max(m.width, m.height));
    for (const s of only ? [] : SIZES.webp) { const L = s === 'l' ? long : LONG[s]; const [w, h] = r > 1 ? [L, Math.round(L / r)] : [Math.round(L * r), L]; await sharp(src).resize(w, h, { fit: 'cover' }).webp({ quality: s === 'l' ? 80 : 82, effort: 5, smartSubsample: true }).toFile('public/' + img(p.key, s).replace(/^\.\//, '')); }
    for (const s of SIZES.avif) { const L = Math.min(long, LONG[s]); const [w, h] = r > 1 ? [L, Math.round(L / r)] : [Math.round(L * r), L]; await sharp(src).resize(w, h, { fit: 'cover' }).avif({ quality: 64, effort: 3, chromaSubsampling: '4:4:4' }).toFile('public/' + img(p.key, s, 'avif').replace(/^\.\//, '')); }
  }
  console.log(`${p.id}. ${p.title} <- ${f}`); done++;
}
console.log(`${done} of ${PHOTOS.length} placed. Not recognised: ${files.filter((f) => !used.has(f)).join(', ') || 'none'}`);

// a 20-pixel preview of every photo, shown in its frame until the real one is in
const tiny = {};
for (const p of PHOTOS) {
  const f = 'public/' + img(p.key, 's', 'webp').replace(/^\.\//, ''); if (/^(tx|footer|door)/.test(p.key) || !existsSync(f)) continue;
  tiny[p.key] = (await sharp(f).resize(20, 20, { fit: 'inside' }).blur(0.6).webp({ quality: 45, effort: 6 }).toBuffer()).toString('base64');
}
writeFileSync('src/tiny.js', `// Made by npm run photos: a 20-pixel WebP of every photo\nexport const TINY = ${JSON.stringify(tiny, null, 1)};\n`);
