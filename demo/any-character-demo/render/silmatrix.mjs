
import { chromium } from 'playwright';
import fs from 'node:fs';
const [,, page, out] = process.argv;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await p.goto('file://' + page + '?render=1'); await p.waitForFunction(() => window.__demo && window.__demo.ready);
// Put one copy of each add frame shape on a clean test layer, then try every silhouette in each.
const shapes = await p.evaluate(() => {
  const layer = document.createElement('div'); layer.style.cssText = 'position:absolute;inset:0;z-index:99;background:#1a1c20';
  document.querySelector('#screen').appendChild(layer);
  const src = [['#slotAdd', 108, 108], ['#popUpload', 84, 84], ['#qsRow .addf', 84, 84], ['#paneChars .addf', 118, 157]];
  return src.map(([sel, w, h], i) => { const c = document.querySelector(sel).cloneNode(true); c.removeAttribute('id'); c.style.cssText = 'position:absolute;left:' + (10 + i * 92) + 'px;top:60px;width:' + w + 'px;height:' + h + 'px;flex:none'; layer.appendChild(c); return [sel, 10 + i * 92, 60, w, h]; });
});
const sils = ['witch', 'knight', 'vampire', 'cowboy', 'elf', 'samurai', 'astronaut'];
const res = [];
for (const s of sils) {
  await p.evaluate(s => document.querySelectorAll('#screen > div:last-child .sil use').forEach(u => u.setAttribute('href', '#sil-' + s)), s);
  const f = out + '/' + s + '.png'; await p.screenshot({ path: f }); res.push({ s, f });
}
console.log(JSON.stringify({ shapes, res })); await b.close();
