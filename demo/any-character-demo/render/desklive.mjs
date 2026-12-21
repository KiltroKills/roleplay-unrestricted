
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('file://' + process.argv[2]);
await p.waitForFunction(() => window.__demo && window.__demo.ready, null, { timeout: 60000 });
await p.waitForTimeout(12000);
const st = await p.evaluate(() => ({ desk: document.body.classList.contains('desk'), time: document.querySelector('#ctime').textContent, btn: document.querySelector('#btnPlay span').textContent, sw: document.querySelector('.screen').getBoundingClientRect().width, scrollH: document.documentElement.scrollHeight }));
await p.screenshot({ path: process.argv[3] });
console.log(JSON.stringify({ st, errs })); await b.close();
