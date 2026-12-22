// Writes a placeholder JPG (public/images/img-NN.jpg) for every photo in src/data.js, with its number, ratio and caption.
// Real photos replace them through `npm run photos -- <folder>`. Existing files are kept unless --force is given.
import sharp from 'sharp';
import { mkdirSync, existsSync } from 'node:fs';
import { PICTURES } from '../src/data.js';

mkdirSync('public/images', { recursive: true });
const tones = ['#cfc7b8', '#bfc6c8', '#c9bfae', '#b9c0b6', '#d3c8bb', '#aeb6bd'];
const size = { '16:9': [1600, 900], '4:5': [1000, 1250], '3:2': [1500, 1000], '3:5': [900, 1500] };
for (const p of PICTURES) {
  const code = String(p.id).padStart(2, '0'); const file = `public/images/img-${code}.jpg`;
  if (existsSync(file) && !process.argv.includes('--force')) continue;
  const [w, h] = size[p.ratio];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${tones[p.id % tones.length]}"/>
  <text x="50%" y="50%" font-family="sans-serif" font-size="${Math.round(Math.min(w, h) / 5)}" fill="#151412" text-anchor="middle" opacity=".75">${code}</text>
  <text x="50%" y="58%" font-family="sans-serif" font-size="${Math.round(Math.min(w, h) / 26)}" fill="#151412" text-anchor="middle" opacity=".6">${p.ratio}  ${p.title}</text></svg>`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toFile(file);
}
console.log(`placeholders ok (${PICTURES.length})`);
