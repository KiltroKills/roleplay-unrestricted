
import { chromium } from 'playwright';
const DESK = process.env.VIEW === 'desktop';
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: DESK ? 1280 : 390, height: DESK ? 720 : 844 } });
await p.goto('file://' + process.argv[2] + '?render=1' + (DESK ? '&desktop=1' : '')); await p.waitForFunction(() => window.__demo && window.__demo.ready);
const dur = await p.evaluate(() => window.__demo.duration); const out = []; let last = '';
for (let t = 0; t <= dur; t += 250) { const ch = await p.evaluate(t => window.__demo.frame(t), t); if (ch !== last) { out.push([t, ch]); last = ch; } }
console.log(JSON.stringify({ dur, out })); await b.close();
