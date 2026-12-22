// node scripts/clip-audit.mjs : on every page and three widths, finds large text whose ink is cut by a clipping parent or the screen edge,
// and anything wider than the page. Needs `vite preview` on port 4173.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const b = await chromium.launch(); const pages = ['index.html', 'rooms.html', 'room.html?r=chesa-suite', 'gallery.html', 'story.html', 'dining.html', 'contact.html', '404.html'];
const run = async (path, w) => {
  const c = await b.newContext({ viewport: { width: w, height: 850 }, reducedMotion: 'reduce' }); await c.addInitScript(() => { sessionStorage.setItem('ch-in', '1'); sessionStorage.setItem('ch-nav', '1'); });
  const p = await c.newPage(); await p.goto('http://localhost:4173/' + path); await p.waitForFunction(() => !document.documentElement.matches('.is-welcome,.is-arriving'), null, { timeout: 30000 });
  await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } }); await p.waitForTimeout(1200);
  const bad = await p.evaluate(() => {
    const cx = document.createElement('canvas').getContext('2d'); const out = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) {
      const t = tw.currentNode, el = t.parentElement, s = t.textContent.trim(); if (!s || el.closest('.mq,.cover,.menu,.sr,.btn,script,style,noscript,.curtain')) continue; const cs = getComputedStyle(el); const fs = parseFloat(cs.fontSize); if (fs < 24 || cs.visibility === 'hidden') continue;
      const r = document.createRange(); r.selectNodeContents(t); cx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`; const txt = cs.textTransform === 'uppercase' ? s.toUpperCase() : s; const m = cx.measureText(txt);
      for (const q of r.getClientRects()) {
        const mid = (q.top + q.bottom) / 2; const base = mid + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2; const top = base - m.actualBoundingBoxAscent, bot = base + m.actualBoundingBoxDescent;
        if (q.right > innerWidth + 1 || q.left < -1) out.push(`side: ${s}`);
        for (let a = el; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a); if (o.overflowY === 'visible') continue; const k = a.getBoundingClientRect(); if (top < k.top - 1 || bot > k.bottom + 1) out.push(`${a.className}: ${s} ${(k.top - top).toFixed(0)}/${(bot - k.bottom).toFixed(0)}`); }
      }
    }
    if (document.body.scrollWidth > innerWidth) out.push('page wider than the screen: ' + document.body.scrollWidth); return [...new Set(out)];
  });
  await c.close(); return bad.length ? `${path} ${w}: ${bad.join(' ; ')}` : null;
};
const res = []; for (const w of [1440, 768, 390]) res.push(...await Promise.all(pages.map((x) => run(x, w)))); const bad = res.filter(Boolean); console.log(bad.length ? bad.join('\n') : `clean: ${res.length} page views`); await b.close();
