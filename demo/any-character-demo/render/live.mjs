
import { chromium } from 'playwright';
const [,, htmlPath, outPng] = process.argv;
const browser = await chromium.launch({ channel: 'chrome' });
const out = {};
for (const rm of ['no-preference', 'reduce']) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, reducedMotion: rm });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + htmlPath);
  await page.waitForFunction(() => window.__demo && window.__demo.ready, null, { timeout: 60000 });
  await page.waitForTimeout(rm === 'reduce' ? 1500 : 12000);
  const state = await page.evaluate(() => ({ time: document.querySelector('#ctime').textContent, btn: document.querySelector('#btnPlay span').textContent, caption: document.querySelector('#caption').textContent, title: document.title }));
  if (rm === 'no-preference') {
    await page.screenshot({ path: outPng });
    await page.click('#btnPlay'); await page.waitForTimeout(800);
    state.afterPause = await page.evaluate(() => document.querySelector('#btnPlay span').textContent + ' ' + document.querySelector('#ctime').textContent);
    await page.waitForTimeout(1000);
    state.afterPause2 = await page.evaluate(() => document.querySelector('#ctime').textContent);
  }
  out[rm] = { state, errs };
  await page.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
