// Rebuilds docs/image-prompts.md from src/data.js (PHOTOS). Run: npm run prompts
import { writeFileSync } from 'node:fs';
import { PHOTOS } from '../src/data.js';
const px = { '16:9': '2400 x 1350', '4:5': '1600 x 2000', '3:2': '2400 x 1600', '3:5': '1500 x 2500' };
const style = 'Shared style: quiet editorial architecture and interiors photography, soft natural window light, muted warm palette (stone, pale pine, linen, charcoal, a single accent of brick red), fine film grain, slight underexposure, real materials with visible texture, shot on a 35 mm or 50 mm lens at eye level, no oversaturation.';
const avoid = 'Avoid: faces, symmetrical centred compositions, text or logos, watermarks, HDR glow, fish-eye distortion, stock-photo staging, people looking at the camera.';
const batches = [['Batch 1: Arrival and rooms (01 to 18)', 1, 18], ['Batch 2: Story, dining and spa (19 to 25)', 19, 25], ['Batch 3: Tall strips for the home carousel (26 to 30)', 26, 30]];
let md = `# Hotel Chalamera: image prompts (30 images)\n\nOne file per slot, named \`img-NN.jpg\`, dropped into \`public/images/\`. Each prompt is self-contained.\n\nPlace the main subject off the centre line; compositions are crop-aware, so leave breathing room at the edges because the site crops to the ratio shown. About 15 percent of the set may include a person, shown only as hands or from behind.\n\n`;
for (const [title, a, b] of batches) {
  md += `## ${title}\n\n`;
  for (const p of PHOTOS.filter((x) => x.id >= a && x.id <= b)) {
    const n = String(p.id).padStart(2, '0');
    md += `### ${n}. ${p.where}\n- File: \`img-${n}.jpg\`  Ratio: ${p.ratio}  Size: ${px[p.ratio]} px\n- Prompt: ${p.desc} Mountain hotel in the Swiss Engadin, winter light. ${style} ${avoid}\n\n`;
  }
}
writeFileSync('docs/image-prompts.md', md);
console.log('docs/image-prompts.md written');
