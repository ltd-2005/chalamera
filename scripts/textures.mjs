// Bakes the seamless background tiles in src/textures. Run: npm run textures
// A real photo with the same name and a seamless edge can replace any of them (docs/background-prompts.md).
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
