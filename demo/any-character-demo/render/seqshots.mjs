
import { chromium } from 'playwright';
const DESK = process.env.VIEW === 'desktop';
import fs from 'node:fs';
const [,, page, out, ...ts] = process.argv;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: DESK ? 1280 : 390, height: DESK ? 720 : 844 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('file://' + page + '?render=1' + (DESK ? '&desktop=1' : '')); await p.waitForFunction(() => window.__demo && window.__demo.ready);
const want = ts.map(Number).sort((a, b) => a - b); let t = 0;
for (const w of want) { while (t < w) { t = Math.min(w, t + 100); await p.evaluate(t => window.__demo.frame(t), t); } await p.screenshot({ path: out + '/t' + String(w).padStart(6, '0') + '.png' }); }
const lock = await p.evaluate(() => { const b = document.querySelector('.lock b'); return b ? b.textContent : null; });
console.log(JSON.stringify({ errs, lock })); await b.close();
