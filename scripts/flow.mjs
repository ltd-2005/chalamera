// node scripts/flow.mjs <outdir>  : loader timing, reload, viewer, pages, console errors
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] || '/tmp/flow'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage();
const errors = []; page.on('console', (m) => m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text()) && errors.push(m.text())); page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
const base = 'http://localhost:4173/';
async function loaderTime(url) {
  const t0 = Date.now(); await page.goto(base + url);
  await page.waitForFunction(() => !document.documentElement.classList.contains('is-welcome'), null, { timeout: 15000 });
  return ((Date.now() - t0) / 1000).toFixed(2);
}
console.log('home loader s:', await loaderTime('index.html'));
const t1 = Date.now(); await page.reload(); const early = await page.evaluate(() => document.documentElement.classList.contains('is-welcome')); console.log('reload shows loader at once:', early);
await page.waitForFunction(() => !document.documentElement.classList.contains('is-welcome'), null, { timeout: 15000 }); console.log('reload loader s:', ((Date.now() - t1) / 1000).toFixed(2));
await page.waitForTimeout(800);
// scroll to rows, hover, click
await page.evaluate(() => document.querySelector('.rows').scrollIntoView()); await page.waitForTimeout(1800);
await page.hover('.row:nth-child(2)'); await page.waitForTimeout(900); await page.screenshot({ path: out + '/rows-hover.png' });
await page.click('.row:nth-child(2)'); await page.waitForTimeout(500); await page.screenshot({ path: out + '/viewer-mid.png' }); await page.waitForTimeout(1800); await page.screenshot({ path: out + '/viewer.png' });
await page.keyboard.press('ArrowRight'); await page.waitForTimeout(1300); await page.screenshot({ path: out + '/viewer-next.png' });
await page.keyboard.press('Escape'); await page.waitForTimeout(1400); console.log('viewer hidden after esc:', await page.evaluate(() => document.querySelector('.viewer').hidden));
// mosaic open
await page.evaluate(() => document.querySelector('.mosaic__grid').scrollIntoView()); await page.waitForTimeout(2500);
await page.hover('.mos:nth-child(1) .mos__btn'); await page.waitForTimeout(600); await page.screenshot({ path: out + '/mosaic-hover.png' });
// hero pointer
await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(1200); await page.mouse.move(500, 330, { steps: 8 }); await page.waitForTimeout(900); await page.screenshot({ path: out + '/hero-pointer.png' });
for (const p of ['rooms.html', 'room.html?r=lai-suite', 'story.html', 'dining.html', 'contact.html', '404.html']) {
  const s = await loaderTime(p).catch((e) => 'FAIL ' + e.message.slice(0, 60)); await page.waitForTimeout(1200);
  await page.screenshot({ path: out + '/' + p.replace(/[^\w]/g, '_') + '.png' });
  await page.evaluate(() => window.scrollTo(0, 1100)); await page.waitForTimeout(1600); await page.screenshot({ path: out + '/' + p.replace(/[^\w]/g, '_') + '-2.png' });
  console.log(p, 'loader s:', s, 'scrollWidth', await page.evaluate(() => document.documentElement.scrollWidth));
}
console.log('errors:', JSON.stringify(errors));
await browser.close();
