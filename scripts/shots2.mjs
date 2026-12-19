// node scripts/shots2.mjs <outdir> <width> <path> <y1,y2,...>
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';
const [out, w, path, ys] = process.argv.slice(2); const width = +w;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width, height: width < 600 ? 800 : 900 } })).newPage();
const errors = []; page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && errors.push(m.text())); page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
await page.goto('http://localhost:4173/' + path); await page.waitForTimeout(path.startsWith('index') ? 6500 : 2500);
const name = path.replace(/[^\w]/g, '_');
await page.screenshot({ path: `${out}/${name}-0.png` });
for (const [i, y] of (ys || '').split(',').filter(Boolean).entries()) { await page.evaluate((y) => window.scrollTo(0, +y), y); await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/${name}-${i + 1}.png` }); }
console.log(path, 'errors:', JSON.stringify(errors), 'scrollWidth', await page.evaluate(() => document.documentElement.scrollWidth), 'vw', width);
await browser.close();
