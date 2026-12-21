
import { chromium } from 'playwright';
import fs from 'node:fs';
import crypto from 'node:crypto';
const [,, page, out, a, b] = process.argv;
fs.mkdirSync(out, { recursive: true });
const br = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--disable-gpu'] });
const p = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await p.goto('file://' + page + '?render=1'); await p.waitForFunction(() => window.__demo && window.__demo.ready);
await p.evaluate(({ a }) => { for (let f = 0; f < a; f++) window.__demo.seek(f * 1000 / 30); }, { a: Number(a) });
const cdp = await p.context().newCDPSession(p); const res = [];
for (let f = Number(a); f <= Number(b); f++) {
  await p.evaluate(t => window.__demo.frame(t), f * 1000 / 30);
  const r = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, clip: { x: 0, y: 0, width: 390, height: 844, scale: 3 } });
  const buf = Buffer.from(r.data, 'base64'); fs.writeFileSync(out + '/f' + f + '.png', buf);
  res.push(crypto.createHash('md5').update(buf).digest('hex').slice(0, 10));
}
console.log(JSON.stringify(res)); await br.close();
