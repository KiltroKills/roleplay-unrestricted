
import { chromium } from 'playwright';
const DESK = process.env.VIEW === 'desktop';
const [,, page, probe] = process.argv;
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: DESK ? 1280 : 390, height: DESK ? 720 : 844 } });
await p.goto('file://' + page + '?render=1' + (DESK ? '&desktop=1' : '')); await p.waitForFunction(() => window.__demo && window.__demo.ready);
const dur = await p.evaluate(() => window.__demo.duration);
const worst = {};
for (let t = 0; t <= dur; t += 250) {
  await p.evaluate(t => window.__demo.seek(t), t);
  const r = await p.evaluate((probe) => {
    if (probe) { const v = document.querySelector('#sceneText .val'); if (v && !v.dataset.p) { v.textContent = 'x '.repeat(400); v.dataset.p = 1; } }
    // Every multi-line box that is not a scroll frame: does its text fit?
    return [...document.querySelectorAll('.input.area:not(.grow)')].map(el => {
      const cs = getComputedStyle(el); const inner = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const txt = el.querySelector('.val'); const range = document.createRange(); range.selectNodeContents(el);
      const h = range.getBoundingClientRect().height; return [el.id, Math.round(h), Math.round(inner), (txt.textContent || '').length];
    });
  }, !!probe);
  for (const [id, h, inner, n] of r) if (!worst[id] || h > worst[id][0]) worst[id] = [h, inner, n, t];
}
console.log(JSON.stringify(worst)); await b.close();
