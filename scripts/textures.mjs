// Bakes the seamless background tiles in src/textures and the two shutters in src/footer. Run: npm run textures
// A real photo with the same name and a seamless edge can replace any of them (docs/image-prompts.md).
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
mkdirSync('src/textures', { recursive: true });
let seed = 7; const R = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const grid = (n) => Float32Array.from({ length: n * n }, R);
// value noise that repeats every `n` cells
const noise = (g, n, x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); const q = (p, r) => g[(((r % n) + n) % n) * n + (((p % n) + n) % n)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
// fn(x, y) returns [shade 0..255 or [r, g, b], alpha 0..1]
async function tile(name, w, h, fn, quality = 72) {
  const d = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [c, a] = fn(x, y); const k = (y * w + x) * 4; const rgb = Array.isArray(c) ? c : [c, c, c]; d[k] = rgb[0]; d[k + 1] = rgb[1]; d[k + 2] = rgb[2]; d[k + 3] = Math.max(0, Math.min(255, a * 255)); }
  const o = await sharp(d, { raw: { width: w, height: h, channels: 4 } }).webp({ quality, alphaQuality: quality }).toFile(`src/textures/${name}.webp`); console.log(name, w, h, (o.size / 1024).toFixed(0) + ' KB');
}
const signed = (v) => [v > 0 ? 255 : 0, Math.abs(v)];
await tile('grain', 220, 220, () => signed((R() + R() - 1) * 0.15), 45);
{ // linen: uneven threads both ways, each over the other in turn
  const N = 480, hor = Array.from({ length: N / 4 }, () => R() - 0.5), ver = Array.from({ length: N / 4 }, () => R() - 0.5), g = grid(12);
  await tile('linen', N, N, (x, y) => { const i = x >> 2, j = y >> 2, over = (i + j) % 2; const t = over ? hor[j] : ver[i]; const edge = (over ? y % 4 : x % 4) === 0 ? -0.09 : 0.03; return signed(t * 0.075 + edge * 0.55 + (noise(g, 12, x / 40, y / 40) - 0.5) * 0.025); });
}
{ // stone pine: long grain lines bent by slow noise, with two knots
  const W = 1200, H = 900, g = grid(6), f = grid(60); const knots = [[330, 260], [930, 640]];
  await tile('pine', W, H, (x, y) => {
    let yy = y + (noise(g, 6, x / 200, y / 150) - 0.5) * 120;
    for (const [kx, ky] of knots) { const dx = (x - kx) / 2.6, dy = y - ky, r = Math.hypot(dx, dy); yy += (dy / (Math.abs(dy) + 14)) * 40 * Math.exp(-r / 46); }
    const line = Math.sin(yy / 900 * Math.PI * 2 * 26) * 0.5 + 0.5; const fine = noise(f, 60, x / 20, y * 60 / 900 * 6) - 0.5;
    return [[122, 78, 40], Math.pow(line, 5) * 0.085 + fine * 0.06 + 0.03];
  });
}
{ // red and white check, woven on the diagonal like a table cloth
  const S = 192, h = S / 2; await tile('check', S, S, (x, y) => { const a = x < h, b = y < h; const tw = ((x + y) % 6) < 3; return [[200, 69, 43], a && b ? 0.2 : a ? (tw ? 0.14 : 0.06) : b ? (tw ? 0.06 : 0.14) : 0]; }, 88);
}
{ // knitted wool for the dark sections
  const C = 24, Q = 20, W = C * 20, H = Q * 20, tone = grid(20);
  await tile('wool', W, H, (x, y) => { const cx = x % C, left = cx < C / 2; const t = left ? cx / (C / 2) : 1 - (cx - C / 2) / (C / 2); const yy = y - t * Q * 0.62; const v = (((yy % Q) + Q) % Q) / Q; const body = Math.sin(v * Math.PI) * Math.sin(Math.min(1, t * 1.05) * Math.PI) ; const k = tone[((Math.floor(((yy + H) % H) / Q)) % 20) * 20 + Math.floor(x / C)]; return signed(body * (0.075 + k * 0.05) - 0.03 + (R() - 0.5) * 0.05); });
}

// Footer shutters: old boards under worn red paint, two battens, a diagonal brace, forged strap hinges and a cut-out heart
const heart = (x, y) => { const a = x * x + y * y - 1; return a * a * a - x * x * y * y * y; }; // below 0 is inside, y up
for (const side of ['left', 'right']) {
  const W = 540, H = 1440, B = W / 4, g = grid(64), wob = grid(24), d = Buffer.alloc(W * H * 4); const n = (f, x, y) => noise(f, f === g ? 64 : 24, x, y) - 0.5;
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k); const cl = (v) => Math.max(0, Math.min(1, v)); const off = side === 'left' ? 0 : 311;
  const tone = Array.from({ length: 7 }, () => 0.86 + R() * 0.24); const battens = [[150, 246], [1194, 1290]];
  for (let y = 0; y < H; y++) for (let px = 0; px < W; px++) {
    const x = side === 'left' ? px : W - 1 - px; // x = 0 is the hinge side
    const u = px + off, hor = battens.find(([a, b]) => y >= a && y < b);
    // the brace runs from the lower hinge corner to the upper free corner
    const mid = 1194 - (x / W) * 948, slope = 948 / W, dist = (y - mid) / Math.hypot(1, slope); const brace = !hor && y > 246 && y < 1194 && Math.abs(dist) < 44;
    let along, across, light = 1, plank;
    if (hor) { along = u; across = y; plank = hor[0] < 500 ? 4 : 5; const k = y - hor[0], l = hor[1] - y; light += k < 5 ? 0.34 * (1 - k / 5) : l < 6 ? -0.42 * (1 - l / 6) : 0; }
    else if (brace) { along = y + x * 0.5; across = dist * 1.1 + 900; plank = 6; const k = dist + 44, l = 44 - dist; light += k < 5 ? 0.28 * (1 - k / 5) : l < 6 ? -0.4 * (1 - l / 6) : 0; }
    else { along = y; across = u; const p = Math.floor(x / B), e = Math.min(x % B, B - (x % B)); plank = p; if (e < 5) light *= 0.3 + e * 0.14; else if (x % B < 9) light += 0.12;
      const under = battens.find(([, b]) => y >= b && y < b + 16); if (under) light *= 0.55 + (y - under[1]) * 0.028; if (dist > 44 && dist < 58 && y > 246 && y < 1194) light *= 0.62 + (dist - 44) * 0.027; }
    // grain: long fibres, bent slowly, with fine cracks
    const bend = n(wob, along / 260, across / 40 + plank * 3) * 26; const fibre = n(g, (across + bend) / 2.6 + plank * 9, along / 150), soft = n(g, (across + bend) / 9, along / 330 + plank); const crack = n(g, (across + bend) / 3.4 + 20, along / 210 + 7);
    light *= tone[plank] * (1 + fibre * 0.42 + soft * 0.34); if (crack < -0.36) light *= 0.62;
    // paint wears off along the fibres, more near the foot and the edges
    const edge = Math.min(px, W - px, y, H - y); const wear = n(wob, px / 62 + 5, y / 95) * 0.9 + fibre * 0.95 + n(g, px / 11, y / 19) * 0.45 + cl((y - 1050) / 390) * 0.24 + (edge < 16 ? (16 - edge) * 0.016 : 0); const bare = cl((wear - 0.4) * 6), fade = cl(0.42 + n(wob, px / 130, y / 210) * 1.1);
    let c = mix([122, 42, 28], [156, 68, 48], fade); c = mix(c, [148, 128, 108], bare); if (bare > 0.05 && bare < 0.75) light *= 0.82;
    c = c.map((v) => v * light * 0.97);
    // iron strap hinges on the battens
    for (const [a, b] of battens) {
      const m = (a + b) / 2, q = Math.abs(y - m); const len = 392, wd = x < 330 ? 21 - x * 0.026 : x < len ? 12.4 + Math.sin(((x - 330) / 62) * Math.PI) * 13 - ((x - 330) / 62) * 12.4 : -1; const rim = wd + n(g, x / 9, y / 9) * 2.4;
      if (q < rim) { const t = (y - m) / rim; let k = 0.8 + n(g, x / 3, y / 3) * 0.5 + n(wob, x / 22, y / 14) * 0.5 - t * 0.4 + (t < -0.72 ? 0.7 : 0); for (const bx of [44, 150, 256, 330]) { const r = Math.hypot(x - bx, y - m); if (r < 9) k = 1.05 - ((y - m) + (px - (side === 'left' ? bx : W - 1 - bx))) * 0.07; else if (r < 12) k *= 0.45; } c = mix([46, 42, 40], [96, 58, 40], cl(n(wob, x / 16 + 9, y / 16) * 1.6)).map((v) => v * Math.max(0.2, k)); }
      else if (y > m && q < rim + 9 && wd > 0) c = c.map((v) => v * (0.45 + (q - rim) * 0.06));
    }
    // nail heads through the free half of the battens
    if (hor) for (const nx of [B * 3.28, B * 3.74]) { const r = Math.hypot(x - nx, y - (hor[0] + 30)); if (r < 5.5) c = [40, 34, 31].map((v) => v * (1.5 - (y - hor[0] - 30) * 0.12)); else if (r < 12 && y > hor[0] + 30) c = mix(c, [70, 34, 22], 0.4 * (1 - (r - 5.5) / 6.5)); }
    // the heart, sawn right through: a lit lower lip, a dark upper one
    const h = heart((px - W * 0.5) / 62, -(y - 420) / 62), h2 = heart((px - W * 0.5) / 71, -(y - 420) / 71); let al = 1; if (h < 0) { const thick = heart((px - W * 0.5) / 62, -(y - 432) / 62); if (thick < 0) al = 0; else c = [58, 26, 17]; } else if (h2 < 0) c = c.map((v) => v * Math.max(0.72, Math.min(1.2, 0.96 + (y - 415) / 260)));
    if (edge < 4) c = c.map((v) => v * (y < 4 || px < 4 ? 1.15 : 0.5));
    const k = (y * W + px) * 4; d[k] = Math.max(0, Math.min(255, c[0])); d[k + 1] = Math.max(0, Math.min(255, c[1])); d[k + 2] = Math.max(0, Math.min(255, c[2])); d[k + 3] = al * 255;
  }
  const o = await sharp(d, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 80 }).toFile(`src/footer/shutter-${side}.webp`); console.log('shutter', side, (o.size / 1024).toFixed(0) + ' KB');
}
