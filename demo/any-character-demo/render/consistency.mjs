
import { chromium } from 'playwright';
const DESK = process.env.VIEW === 'desktop';
const [,, page, probe] = process.argv;
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: DESK ? 1280 : 390, height: DESK ? 720 : 844 } });
await p.goto('file://' + page + '?render=1' + (DESK ? '&desktop=1' : '')); await p.waitForFunction(() => window.__demo && window.__demo.ready);
const until = Number(process.env.UNTIL || 135000);
for (let t = 0; t <= until; t += 100) await p.evaluate(t => window.__demo.frame(t), t);
if (probe) await p.evaluate(() => { document.querySelector('#tab-chat .gem-count').textContent = '999'; });
const r = await p.evaluate(() => {
  const gems = [...document.querySelectorAll('.gem-count')].map(e => e.textContent).concat(document.querySelector('#pfGems').textContent);
  const stats = [...document.querySelectorAll('.pf-stat b')].map(e => e.textContent);
  const chars = document.querySelectorAll('#paneChars .pf-cell:not(.new)').length;
  const rows = document.querySelectorAll('#chatList .cl-row').length;
  const homeGroups = [...document.querySelectorAll('.tile .tile-name.grp')].map(e => e.textContent.trim());
  const listTitles = [...document.querySelectorAll('#chatList .cl-tt')].map(e => e.textContent.trim());
  const groupsMissing = homeGroups.filter(g => !listTitles.includes(g));
  const nameNodes = [...document.querySelectorAll('#chatList .cl-tt.nm, #paneChars .nm, .cl-pv .who, .tile-name')].filter(e => !/Albert Sans/.test(getComputedStyle(e).fontFamily)).map(e => e.textContent);
  return { gemsDistinct: [...new Set(gems)], stats, chars, rows, groupsMissing, nameNodesNotInFont: nameNodes };
});
console.log(JSON.stringify(r)); await b.close();
