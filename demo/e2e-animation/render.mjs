// Renders index.html frame by frame (the page is a pure function of time) and encodes an MP4.
// Usage: node render.mjs --shots 0,4.5,12   -> out/shots/t-<s>.png
//        node render.mjs --video [--workers 6] [--fps 30] -> out/any-character-ai-demo.mp4
import { chromium } from 'playwright-core';
import { mkdirSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = join(here, 'out');

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = join(homedir(), 'Library/Caches/ms-playwright');
  const dirs = existsSync(base) ? readdirSync(base).filter(d => /^chromium-\d+$/.test(d)).sort().reverse() : [];
  for (const d of dirs) {
    const p = join(base, d, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
    if (existsSync(p)) return p;
  }
  return undefined;
}

async function openPage(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('pageerror', e.message));
  await page.goto(pathToFileURL(join(here, 'index.html')).href + '?render=1');
  await page.waitForFunction(() => window.__ready !== undefined);
  await page.evaluate(() => window.__ready);
  return page;
}

const browser = await chromium.launch({ executablePath: chromePath(), args: ['--font-render-hinting=none', '--force-color-profile=srgb'] });
try {
  if (args.includes('--shots')) {
    const times = opt('--shots', '0').split(',').map(Number);
    const dir = join(out, 'shots'); mkdirSync(dir, { recursive: true });
    const page = await openPage(browser);
    for (const t of times) {
      await page.evaluate(t => window.__seek(t), t);
      await page.screenshot({ path: join(dir, 't-' + t.toFixed(2) + '.png') });
    }
    console.log('shots', times.length, dir);
  }
  if (args.includes('--video')) {
    const fps = Number(opt('--fps', '30')), workers = Number(opt('--workers', '6'));
    const probe = await openPage(browser);
    const dur = await probe.evaluate(() => window.__DUR);
    await probe.context().close();
    const n = Math.round(dur * fps), dir = join(out, 'frames');
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    let done = 0; const t0 = Date.now();
    await Promise.all(Array.from({ length: workers }, async (_, w) => {
      const page = await openPage(browser);
      for (let i = w; i < n; i += workers) {
        await page.evaluate(t => window.__seek(t), i / fps);
        await page.screenshot({ path: join(dir, 'f' + String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 95 });
        if (++done % 300 === 0) console.log(done + '/' + n, ((Date.now() - t0) / 1000).toFixed(0) + 's');
      }
    }));
    const mp4 = join(out, 'any-character-ai-demo.mp4');
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(dir, 'f%05d.jpg'),
      '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', mp4], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('ffmpeg failed');
    console.log('video', mp4, n + ' frames');
  }
} finally {
  await browser.close();
}
