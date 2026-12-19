// Screenshots + console check. Usage: node scripts/shots.mjs <outdir> [width]
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] || '/tmp/shots'; const width = +process.argv[3] || 1440;
mkdirSync(out, { recursive: true });
const exe = process.env.CHROME_PATH;
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 800 : 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
const base = 'http://localhost:4173/';
await page.goto(base + 'index.html'); await page.waitForTimeout(6500);
await page.screenshot({ path: `${out}/home-0.png` });
for (const [i, y] of [900, 1900, 3000, 4200, 5200, 6400, 7600].entries()) {
  await page.evaluate((y) => window.scrollTo(0, y), y); await page.waitForTimeout(1600);
  await page.screenshot({ path: `${out}/home-${i + 1}.png` });
}
console.log('errors:', JSON.stringify(errors));
await browser.close();
