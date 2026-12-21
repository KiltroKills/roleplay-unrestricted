
import { chromium } from 'playwright';
import fs from 'node:fs';
const [,, page, out, ...ts] = process.argv;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await p.goto('file://' + page + '?render=1'); await p.waitForFunction(() => window.__demo && window.__demo.ready);
let t = 0; const res = [];
for (const w of ts.map(Number)) {
  while (t < w) { t = Math.min(w, t + 100); await p.evaluate(t => window.__demo.frame(t), t); }
  const frames = await p.evaluate(() => [...document.querySelectorAll('.addf')].map(el => {
    const rc = el.getBoundingClientRect(); const hit = document.elementFromPoint(rc.left + rc.width / 2, rc.top + rc.height / 3);
    const pen = el.querySelector('.pen').getBoundingClientRect();
    return { id: el.id || el.className, sil: el.querySelector('.sil use').getAttribute('href'), hit: hit ? (hit.id || String(hit.className && hit.className.baseVal !== undefined ? hit.className.baseVal : hit.className) || hit.tagName) : null, visible: !!hit && (el.contains(hit) || (hit.closest && hit.closest('.addf') === el)), box: [rc.left, rc.top, rc.width, rc.height], penHalf: pen.width / 2 };
  }).filter(f => f.box[2] > 20 && f.box[1] < 844 && f.box[1] + f.box[3] > 0 && (f.visible || /pf-cell/.test(f.id))));
  const f = out + '/t' + String(w).padStart(6, '0') + '.png'; await p.screenshot({ path: f });
  res.push({ t: w, file: f, frames });
}
console.log(JSON.stringify(res)); await b.close();
