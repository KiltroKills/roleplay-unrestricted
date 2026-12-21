
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('file://' + process.argv[2] + '?render=1'); await p.waitForFunction(() => window.__demo && window.__demo.ready);
const dur = await p.evaluate(() => window.__demo.duration); const out = []; let last = '';
for (let t = 0; t <= dur; t += 250) { const ch = await p.evaluate(t => window.__demo.frame(t), t); if (ch !== last) { out.push([t, ch]); last = ch; } }
console.log(JSON.stringify({ dur, out })); await b.close();
