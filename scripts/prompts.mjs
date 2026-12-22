// Rebuilds docs/image-prompts.md from src/data.js (order, ratios, where each picture is used) and photo-briefs.mjs (the words). Run: npm run prompts
import { readFileSync, writeFileSync } from 'node:fs';
import { BATCHES, PHOTOS, WALL, ROOMS, STRIPS, GALLERY, INDEX, MARQUEES, photoOf } from '../src/data.js';
import { BRIEFS, SETS } from './photo-briefs.mjs';

export const PX = { '16:9': [3840, 2160], '4:5': [2400, 3000], '3:2': [3600, 2400], '3:5': [2160, 3600], '9:16': [2160, 3840], '1:1': [2048, 2048], '4:3': [2400, 1800] };
const pct = (v) => `${Math.round(v * 100)}%`; const num = (r) => { const [a, b] = r.split(':').map(Number); return a / b; };
const keep = (r, crop) => (crop < num(r) ? [`${pct(crop / num(r))} of the width`, crop / num(r)] : [`${pct(num(r) / crop)} of the height`, num(r) / crop]);
const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// every place a picture is shown, read from the site itself
const html = Object.fromEntries([['index', 'Home'], ['story', 'Story'], ['dining', 'Dining and spa'], ['contact', 'Contact'], ['404', 'Page not found']].map(([f, n]) => [n, readFileSync(`${f}.html`, 'utf8')]));
function uses(p) {
  const out = []; const add = (where, crop) => out.push({ where, crop });
  if (p.key.startsWith('footer')) return [{ where: 'Footer of every page, filling the screen (the bottom edge always stays, the sides are cropped on phones)', crop: 9 / 19.5 }];
  if (p.key.startsWith('door')) return [{ where: `Footer of every page: the ${p.key.slice(5)} door that swings open. The site trims the margin itself`, crop: null }];
  if (p.key === 'tx-wool') return [{ where: 'Background of the dark sections, repeated', crop: null }];
  if (p.key === 'tx-pine') return [{ where: 'Background of the Rooms, room and not-found pages, repeated', crop: null }];
  for (const [page, s] of Object.entries(html)) { const m = s.match(new RegExp(`ph--(\\d+)"[^>]*data-photo="${p.key}"`)); if (m) add(`${page} page`, null); }
  for (const r of ROOMS) { const i = r.photos.indexOf(p.key); if (i === 0) { add(`${r.name.join(' ')}: full-screen top of the room page`, 9 / 19.5); add('Rooms page tile', 4 / 5); add('Home hero, tall oval', 5 / 8); add(`Rooms page headline "${r.name.join(' [photo] ')}"`, 1.78); } else if (i > 0) add(`${r.name.join(' ')} page`, null); }
  if (p.key === 'house-blue' || p.key === 'house-day') add('Top of the home page, full screen (both pictures share one camera position and fade into each other)', 9 / 19.5);
  if (STRIPS.some((s) => s.n === p.key)) { add('Home strip while waiting, a tall sliver', 0.26); add('Home strip shown one at a time, very wide', 2.4); }
  if (['lantern', 'first-tracks', 'stove-fire', 'night-roof'].includes(p.key)) add('Opening film', 3 / 4);
  for (const x of INDEX) if (x.photo === p.key) add(`Home headline "${title(x.a)} [photo] ${x.b}"`, 1.78);
  if (GALLERY.some((g) => g.n === p.key)) add('Home picture section', null);
  const words = new Set(); for (const [w, pics] of Object.values(MARQUEES)) pics.forEach((k, i) => { if (k === p.key) words.add(w[i]); });
  if (words.size) add(`Running text, small tile after ${[...words].map((w) => `"${w}"`).join(' and ')}`, 1.8);
  if (WALL.some((w) => w[0] === p.key)) { add('Gallery page square', 1); add('Gallery full-screen view on a computer', 16 / 9); add('Gallery full-screen view on a phone', 9 / 19.5); }
  return out;
}
const PHOTO_LOOK = 'It is a real photograph taken by a working editorial photographer on location, on a full-frame camera. Natural available light and true colour with a muted palette of stone grey, pale pine, linen, charcoal and one small touch of brick red. Real, imperfect materials: visible grain, dust, scratches, wear, and skin or fabric texture where present. Natural sharpness that falls off with depth of field, fine irregular film grain, honest exposure with detail in the shadows and highlights.';
const SHARED_AVOID = 'AI-looking smoothness, plastic or waxy surfaces, 3D-render or illustration look, HDR glow, over-sharpening, oversaturated colour, teal and orange grading, fake bokeh, lens flare, warped or melted objects, repeated or cloned details, impossible reflections, bent straight lines, extra or fused fingers, mirrored halves, centred subjects, matching pairs, tidy rows, straight-on one-point views, catalogue-perfect styling, faces, blurred faces, people looking at the camera, text, letters, numbers, logos, watermarks, signatures, sparkle marks in a corner, white or coloured borders, frames, mats, rounded corners, drop shadows, letterbox bars, vignettes, collages, split screens, a photo of a printed or framed picture';
const FLAT_AVOID = 'plastic or computer-made look, blur, over-sharpening, oversaturated colour, repeated or cloned details, text, letters, numbers, logos, watermarks, signatures, sparkle marks in a corner, glow, people, collages';

export function promptFor(p) {
  const b = BRIEFS[p.key], batch = SETS[p.batch]; const [w, h] = PX[p.ratio]; const object = p.key.startsWith('door'); const crops = uses(p).filter((u) => u.crop); const words = [];
  words.push(`Create one single photorealistic picture, aspect ratio ${p.ratio}, ${w} x ${h} pixels or the highest resolution available, maximum quality.`);
  words.push(`SUBJECT: ${b.what}`); if (batch.set) words.push(`SETTING: ${batch.set}`);
  words.push(`COMPOSITION: ${b.frame}`);
  if (crops.length) {
    const side = (axis) => crops.map((u) => keep(p.ratio, u.crop)).filter((k) => k[0].endsWith(axis) && k[1] < 0.9).sort((x, y) => x[1] - y[1])[0]; const parts = [side('width'), side('height')].filter(Boolean).map((k) => `the middle ${k[0]}`);
    if (parts.length && !p.key.startsWith('footer')) words.push(`CROPPING: The picture is also shown in tighter crops that keep only ${parts.join(', and elsewhere only ')}. Keep the main subject inside the middle half of the frame, slightly off the centre line, with a readable part of it close to the middle, and let only secondary things reach the outer areas.`);
    const small = uses(p).filter((u) => /headline|Running text/.test(u.where)); if (small.length) words.push('It also appears very small beside large words, so it needs one bold, simple shape in the middle band.');
  }
  words.push(`LIGHT: ${b.light}`); words.push(`CAMERA: ${b.lens}.`);
  if (b.people) words.push(`PEOPLE: ${b.people} They are busy with what they do and never pose. No face is visible.`); else if (!b.flat && !object) words.push('PEOPLE: None.');
  words.push(`REAL-LIFE DETAIL: ${title(b.real)}.`);
  words.push(b.flat ? 'LOOK: A true scan of a real material, matt, tactile and irregular up close, neutral colour, sharp from corner to corner.' : object ? 'LOOK: A true studio photograph of a real old object, matt, tactile and irregular up close, muted natural colour, sharp from corner to corner.' : b.film ? `LOOK: ${b.film} Real, worn materials and natural irregular grain.` : `LOOK: ${PHOTO_LOOK}`);
  if (b.cut) words.push(`BACKGROUND: ${b.cut}`);
  words.push(object ? 'EDGE TO EDGE: The flat background reaches all four edges of the canvas, with no frame or border.' : `EDGE TO EDGE: The ${p.key === 'footer-near' ? 'snow' : 'picture'} fills the canvas ${p.key === 'footer-near' ? 'from side to side and down to the bottom edge' : 'to all four edges'}, with no border, frame or empty margin.`);
  words.push(`VARIATION: For another take, make a new single picture and change only this: ${b.takes}. Never put several takes in one image.`);
  words.push(`AVOID: ${[b.not, b.flat || object || p.key === 'footer-near' ? FLAT_AVOID : SHARED_AVOID].filter(Boolean).join(', ')}.`);
  return words.join(' ');
}
const range = (ids) => (ids.length > 1 ? `${ids[0]} to ${ids.at(-1)}` : `${ids[0]}`); const id = (k) => photoOf(k).id;
const ext = (p) => (/^door|footer-near/.test(p.key) ? 'png' : 'jpg'); const file = (p) => `${p.id}-${p.slug}.${ext(p)}`; const at = (i) => PHOTOS[i - 1];
const people = PHOTOS.filter((p) => BRIEFS[p.key].people);

const md = [`# Hotel Chalamera: ${PHOTOS.length} image prompts`, `The site uses exactly these ${PHOTOS.length} different pictures: ${PHOTOS.filter((p) => !/^(tx|door|footer)/.test(p.key)).length} photos, ${PHOTOS.filter((p) => p.key.startsWith('footer')).length} layers of the footer view, ${PHOTOS.filter((p) => p.key.startsWith('door')).length} footer shutters and ${PHOTOS.filter((p) => p.key.startsWith('tx')).length} background textures. The faint linen, red check and grain behind the text are drawn by code and need no picture. Each prompt is complete on its own. Copy the text in its box, paste it into the image generator and add nothing.`,
  '## How to use this file', [
    '1. Work batch by batch, in one sitting, with the same tool and the same settings.',
    `2. Set the aspect ratio in the tool as well as in the prompt. If it has no 4:5, use 3:4. If it has no 3:5, use 9:16. The site trims the small difference.`,
    '3. Ask for the largest size and highest quality. If the tool stops at a lower size, upscale the chosen picture with a photo upscaler set to low creativity.',
    `4. Pictures ${id('footer-near')} and ${id('door-right')} need an earlier picture as input: ${id('footer-near')} is an edit of ${id('footer-far')}, and ${id('door-right')} uses ${id('door-left')} as its reference.`,
    `5. Save each file under the name shown, for example \`${file(at(id('house-blue')))}\`. The number comes first and matches the prompt. The site finds each file by the words after the number, or by the number alone.`,
    '6. Look at each picture at full size before keeping it. Check hands, straight lines, window rows, steps and repeated textures, and make another take if anything looks melted, copied or too clean.' ].join('\n'),
  '## Batches', ['| Batch | Pictures | What must match |', '| --- | --- | --- |', ...BATCHES.map((b, i) => `| ${i + 1}. ${b.name} | ${range(b.photos.map(([k]) => id(k)))} | ${SETS[b.name].note} |`)].join('\n'),
  '## How the pictures are cropped', `The same picture appears in several shapes. A 16:9 room photo fills a computer screen, but a phone screen keeps only about the middle ${pct(9 / 19.5 / (16 / 9))} of its width, and a gallery square keeps the middle ${pct(9 / 16)}. A tall 3:5 strip loses its sides while it waits and its top and bottom when it is shown alone. Each prompt therefore keeps its subject inside the middle half of the frame, slightly off centre. The line "Shown at" under each title lists the places.`,
  '## Rules for the edges', `Every photo fills its canvas to all four edges. The exceptions are the cut-outs: ${id('footer-near')}, ${id('door-left')} and ${id('door-right')} have a transparent or flat magenta area that the site removes. Some generators stamp their own mark in a corner. A prompt cannot remove that mark, so make the picture again or use another tool, and do not keep the marked file.`,
  '## People', `${people.length} of the ${PHOTOS.length} pictures include people, always from behind, turned away or as hands only: ${people.map((p) => p.id).join(', ')}. No face is visible anywhere.`,
];
for (const [i, b] of BATCHES.entries()) {
  const ps = b.photos.map(([k]) => photoOf(k)); md.push(`# Batch ${i + 1}: ${b.name} (pictures ${range(ps.map((p) => p.id))})`, SETS[b.name].note);
  for (const p of ps) md.push(`## ${p.id}. ${p.title}`, `- File: \`${file(p)}\`\n- Ratio and size: ${p.ratio}, ${PX[p.ratio].join(' x ')} px\n- Shown at: ${uses(p).map((u) => u.where + (u.crop && Math.abs(u.crop - num(p.ratio)) > 0.1 ? ` (keeps the middle ${keep(p.ratio, u.crop)[0]})` : '')).join('; ')}`, '```text\n' + promptFor(p) + '\n```');
}
writeFileSync('docs/image-prompts.md', md.join('\n\n') + '\n'); console.log(`docs/image-prompts.md: ${PHOTOS.length} prompts, ${people.length} with people`);
