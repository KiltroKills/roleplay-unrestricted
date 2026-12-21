
import { chromium } from 'playwright';
import fs from 'node:fs';
const [,, htmlPath, outDir] = process.argv;
const base = fs.readFileSync(htmlPath, 'utf8');
const variants = {
  plain: null,
  cspDataBlob: "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src data: blob:; connect-src 'none'",
  cspDataOnly: "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src data:; connect-src 'none'",
  cspBlobOnly: "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src blob:; connect-src 'none'",
};
const browser = await chromium.launch({ channel: 'chrome' });
const out = {};
for (const [name, csp] of Object.entries(variants)) {
  const html = csp ? base.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="' + csp + '">') : base;
  const f = outDir + '/embed-' + name + '.html';
  fs.writeFileSync(f, html);
  const page = await browser.newPage({ viewport: { width: 680, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
  await page.goto('file://' + f);
  await page.waitForFunction(() => window.__demo && window.__demo.ready, null, { timeout: 30000 });
  // jump the live clock to the video moment and let it play for real
  await page.evaluate(() => { document.querySelector('#btnPlay').click(); });
  const r = await page.evaluate(async () => {
    window.__demo.frame(134750);
    return true;
  }).catch(e => String(e));
  await page.evaluate(() => { document.querySelector('#btnPlay').click(); });
  await page.waitForTimeout(2500);
  const st = await page.evaluate(() => { const v = document.querySelector('.media video'); return v ? { src: v.currentSrc.slice(0, 12), t: +v.currentTime.toFixed(2), ready: v.readyState, err: v.error && v.error.code, paused: v.paused } : null; });
  await page.screenshot({ path: outDir + '/embed-' + name + '.png' });
  out[name] = { st, errs: errs.slice(0, 4) };
  await page.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
