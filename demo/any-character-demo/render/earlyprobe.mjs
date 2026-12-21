
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1022, height: 900 } });
await p.goto('file://' + process.argv[2], { waitUntil: 'domcontentloaded' });
const r = await p.evaluate(() => { const st = document.querySelector('.stage').getBoundingClientRect(); return { scrollH: document.documentElement.scrollHeight, stage: [Math.round(st.top), Math.round(st.bottom)], ready: !!(window.__demo && window.__demo.ready) }; });
console.log(JSON.stringify(r)); await b.close();
