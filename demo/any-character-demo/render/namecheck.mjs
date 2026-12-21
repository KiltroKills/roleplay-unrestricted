
import { chromium } from 'playwright';
const DESK = process.env.VIEW === 'desktop';
const [,, page, probe] = process.argv;
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: DESK ? 1280 : 390, height: DESK ? 720 : 844 } });
await p.goto('file://' + page + '?render=1' + (DESK ? '&desktop=1' : '')); await p.waitForFunction(() => window.__demo && window.__demo.ready);
const out = [];
for (const t of [23500, 45000, 66500, 70000]) {
  await p.evaluate(t => window.__demo.frame(t), t);
  if (probe && t === 23500) await p.evaluate(() => { const s = document.createElement('span'); s.textContent = 'Mila'; document.querySelector('.form').appendChild(s); });
  const r = await p.evaluate(() => {
    const names = ['Mila','Dante','Luca','Sienna','Mateo','Valentina','Rafael','Scarlett','Kai','Isabela','Dominic','Chloe','Julian'];
    const re = new RegExp('^["\u201c]?(' + names.join('|') + ')["\u201d]?:?$');
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const bad = []; let n, seen = 0;
    while ((n = w.nextNode())) { const tx = n.textContent.trim(); if (!re.test(tx)) continue; const el = n.parentElement; if (el.closest('.controls,.caption')) continue; seen++;
      const ff = getComputedStyle(el).fontFamily; if (!/Albert Sans/.test(ff)) bad.push(tx + ' <' + el.className + '>'); }
    return { seen, bad };
  });
  out.push({ t, ...r });
}
console.log(JSON.stringify(out)); await b.close();
