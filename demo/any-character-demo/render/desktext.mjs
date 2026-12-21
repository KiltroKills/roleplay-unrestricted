
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto('file://' + process.argv[2] + '?render=1&desktop=1'); await p.waitForFunction(() => window.__demo && window.__demo.ready);
const dur = await p.evaluate(() => window.__demo.duration); const seen = new Set();
for (let t = 0; t <= dur; t += 250) {
  const ch = await p.evaluate(t => window.__demo.seek(t), t); if (/\b(tap|iphone|swipe)\b/i.test(ch)) seen.add('caption: ' + ch);
  if (t % 5000 === 0) (await p.evaluate(() => [...document.querySelectorAll('#screen *')].filter(e => !e.childElementCount && getComputedStyle(e).visibility === 'visible').map(e => e.textContent))).forEach(x => { if (/\b(tap|iphone|swipe)\b/i.test(x)) seen.add('ui: ' + x.trim().slice(0, 60)); });
}
console.log(JSON.stringify([...seen])); await b.close();
