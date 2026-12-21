
import { chromium } from 'playwright';
const [,, url, out] = process.argv;
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 440, height: 400 }, deviceScaleFactor: 1 });
await p.goto(url); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500);
await p.screenshot({ path: out, fullPage: true });
await b.close();
