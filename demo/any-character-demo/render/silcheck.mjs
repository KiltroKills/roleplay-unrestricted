
import { chromium } from 'playwright';
import fs from 'node:fs';
const [,, page, out, ...ts] = process.argv;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('file://' + page + '?render=1'); await p.waitForFunction(() => window.__demo && window.__demo.ready);
const want = ts.map(Number); let t = 0; const seen = [];
for (const w of want) {
  while (t < w) { t = Math.min(w, t + 100); await p.evaluate(t => window.__demo.frame(t), t); }
  const r = await p.evaluate(() => {
    // the add frame actually on screen: visible, not covered at its centre
    const vis = [];
    for (const el of document.querySelectorAll('.addf')) {
      const rc = el.getBoundingClientRect(); if (rc.width < 20 || rc.bottom < 0 || rc.top > 844) continue;
      const hit = document.elementFromPoint(rc.left + rc.width / 2, rc.top + rc.height / 3);
      if (hit && el.contains(hit)) vis.push({ where: el.id || el.className, sil: el.querySelector('.sil use').getAttribute('href'), box: [rc.left, rc.top, rc.width, rc.height].map(Math.round) });
    }
    return vis.length ? vis[vis.length - 1] && { all: vis, sil: vis[vis.length - 1].sil, box: vis[vis.length - 1].box } : null;
  });
  seen.push([w, r]);
  if (r) await p.screenshot({ path: out + '/t' + String(w).padStart(6, '0') + '.png', clip: { x: Math.max(0, r.box[0] - 8), y: Math.max(0, r.box[1] - 8), width: r.box[2] + 16, height: r.box[3] + 30 } });
}
console.log(JSON.stringify({ errs, seen })); await b.close();
