
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage();
await p.goto('file://' + process.argv[2] + '?render=1'); await p.waitForFunction(() => window.__demo && window.__demo.ready);
const r = await p.evaluate(() => ({ albert: [...document.fonts].filter(f => f.family.includes('Albert')).map(f => f.status), check: document.fonts.check('500 15px "Albert Sans"'), tile: getComputedStyle(document.querySelector('.tile-name')).fontFamily }));
console.log(JSON.stringify(r)); await b.close();
