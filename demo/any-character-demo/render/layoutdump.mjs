
import { chromium } from 'playwright';
const [,, page, ...ts] = process.argv;
const br = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu'] });
const p = await br.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('file://' + page + '?render=1'); await p.waitForFunction(() => window.__demo && window.__demo.ready);
const out = {};
let cur = 0;
for (const t of ts.map(Number)) {
  await p.evaluate(({ from, to }) => { for (let f = from; f <= to; f += 1000 / 30) window.__demo.seek(f); window.__demo.seek(to); }, { from: cur, to: t });
  cur = t;
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  out[t] = await p.evaluate(() => [...document.querySelectorAll('#screen *')].map(e => {
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    return [e.tagName, e.id, e.getAttribute('class') || '', r.x.toFixed(2), r.y.toFixed(2), r.width.toFixed(2), r.height.toFixed(2), c.opacity, c.visibility, c.display, c.transform, c.color, c.backgroundColor, (e.childElementCount ? '' : (e.textContent || '').slice(0, 40))].join('|');
  }));
}
import('node:fs').then(fs => { fs.writeFileSync(process.env.OUT, JSON.stringify(out)); });
await new Promise(r => setTimeout(r, 200)); await br.close();
