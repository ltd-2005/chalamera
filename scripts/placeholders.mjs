// Writes 30 placeholder JPGs (img-NN.jpg) with their code, ratio and description. Real photos overwrite them by name.
import sharp from 'sharp';
import { mkdirSync, existsSync } from 'node:fs';
import { PHOTOS } from '../src/data.js';

mkdirSync('public/images', { recursive: true });
const tones = ['#cfc7b8', '#bfc6c8', '#c9bfae', '#b9c0b6', '#d3c8bb', '#aeb6bd'];
const size = { '16:9': [1600, 900], '4:5': [1000, 1250], '3:2': [1500, 1000], '3:5': [900, 1500] };
for (const p of PHOTOS) {
  const file = `public/images/img-${String(p.id).padStart(2, '0')}.jpg`;
  if (existsSync(file) && !process.argv.includes('--force')) continue;
  const [w, h] = size[p.ratio];
  const code = String(p.id).padStart(2, '0');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${tones[p.id % tones.length]}"/>
  <text x="50%" y="46%" font-family="sans-serif" font-size="${Math.round(w / 6)}" fill="#151412" text-anchor="middle" opacity=".75">${code}</text>
  <text x="50%" y="58%" font-family="sans-serif" font-size="${Math.round(w / 32)}" fill="#151412" text-anchor="middle" opacity=".6">${p.ratio}  ${p.where}</text></svg>`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toFile(file);
}
console.log('placeholders ok');
