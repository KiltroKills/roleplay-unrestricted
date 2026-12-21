
import { chromium } from 'playwright';
const DESK = process.env.VIEW === 'desktop';
const [,, page, probe] = process.argv;
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: DESK ? 1280 : 390, height: DESK ? 720 : 844 } });
await p.goto('file://' + page + '?render=1' + (DESK ? '&desktop=1' : '')); await p.waitForFunction(() => window.__demo && window.__demo.ready);
if (probe) await p.evaluate(() => { const d = document.createElement('div'); d.className = 'probe-box'; d.style.cssText = 'position:absolute;left:10px;top:400px;width:120px;height:44px;border-radius:14px;background:#333'; document.querySelector('#screen').appendChild(d); });
// Every element on screen that paints a box: a rounded corner is allowed only when it draws a circle or a full pill on a small round control.
const r = await p.evaluate(() => {
  const round = [], bad = [];
  for (const el of document.querySelectorAll('#screen *')) {
    const cs = getComputedStyle(el); const rad = parseFloat(cs.borderTopLeftRadius) || 0; if (!rad) continue;
    const rc = el.getBoundingClientRect(); if (!rc.width || !rc.height) continue;
    const paints = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.borderTopWidth !== '0px' || cs.backgroundImage !== 'none' || el.tagName === 'IMG' || cs.boxShadow !== 'none' || cs.overflow === 'hidden';
    if (!paints) continue;
    const isCircle = Math.abs(rc.width - rc.height) < 1.5 && rad >= rc.width / 2 - 1;
    const isPill = rad >= rc.height / 2 - 1;
    const id = (el.id ? '#' + el.id : '') + '.' + [...el.classList].join('.') + '<' + el.tagName.toLowerCase() + '> ' + Math.round(rc.width) + 'x' + Math.round(rc.height) + ' r' + rad;
    if (isCircle) round.push(id); else if (isPill) round.push('PILL ' + id); else bad.push(id);
  }
  return { bad: [...new Set(bad)], pills: [...new Set(round.filter(x => x.startsWith('PILL')))] };
});
console.log(JSON.stringify(r)); await b.close();
