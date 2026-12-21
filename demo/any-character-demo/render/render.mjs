
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [,, mode, htmlPath, out, ...rest] = process.argv;
const fps = 30;
// VIEW=desktop renders the 16:9 layout: 1280x720 CSS px captured at 1.5x, so 1920x1080 frames.
const DESK = process.env.VIEW === 'desktop';
const VW = DESK ? 1280 : 390, VH = DESK ? 720 : 844, OUTW = DESK ? 1920 : 1080;
const jobs = Math.max(1, Number(process.env.JOBS || 3));
// Software raster: GPU compositing re-rasters moving layers with launch-dependent subpixel snapping,
// so two launches (or two render segments) could differ by a pixel on text edges mid-transition.
const launch = () => chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--disable-gpu'] });
const browser = await launch();
const dpr = mode === 'video' || mode === 'shots3' ? (DESK ? 1.5 : 3) : 1;
const errs = [];
// Pages that share one browser can share a renderer process and its raster threads, which let
// concurrent segments differ by a level or two; each render segment gets its own browser.
async function openPage(br = browser) {
  const page = await br.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await page.goto('file://' + htmlPath + '?render=1' + (DESK ? '&desktop=1' : ''));
  await page.waitForFunction(() => window.__demo && window.__demo.ready, null, { timeout: 60000 });
  const cdp = await page.context().newCDPSession(page);
  const grab = async fmt => {
    const r = await cdp.send('Page.captureScreenshot', { format: fmt, quality: fmt === 'jpeg' ? 93 : undefined, optimizeForSpeed: true, captureBeyondViewport: false, clip: { x: 0, y: 0, width: VW, height: VH, scale: dpr } });
    return Buffer.from(r.data, 'base64');
  };
  return { page, grab };
}
const run = (args) => new Promise((res, rej) => { const p = spawn('ffmpeg', args, { stdio: ['ignore', 'inherit', 'inherit'] }); p.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg exit ' + c))); });
if (mode === 'shots' || mode === 'shots3') {
  const { page, grab } = await openPage();
  fs.mkdirSync(out, { recursive: true });
  const res = [];
  for (const t of rest.map(Number)) {
    const ch = await page.evaluate(t => window.__demo.frame(t), t);
    const f = out + '/t' + String(t).padStart(6, '0') + '.png';
    fs.writeFileSync(f, await grab('png'));
    res.push({ t, ch, f });
  }
  const duration = await page.evaluate(() => window.__demo.duration);
  console.log(JSON.stringify({ duration, res, errs }, null, 1));
} else {
  // Segments render side by side; each page steps (without drawing) to its first frame, so its state
  // matches a serial render. The finished file is written beside the target and moved in only on success.
  const probe = await openPage();
  const duration = await probe.page.evaluate(() => window.__demo.duration);
  await probe.page.close();
  const frames = Math.ceil(duration / 1000 * fps) + 1;
  const part = out.replace(/\.mp4$/, '') + '.part.mp4';
  const segs = [];
  const per = Math.ceil(frames / jobs);
  const t0 = Date.now();
  await Promise.all(Array.from({ length: jobs }, async (_, j) => {
    const a = j * per, b = Math.min(frames, a + per);
    if (a >= b) return;
    // Each segment is stored losslessly; the one lossy encode happens once over all frames in order,
    // so the MP4 does not depend on how many segments captured it.
    const seg = out.replace(/\.mp4$/, '') + '.seg' + j + '.mkv';
    segs[j] = seg;
    const own = await launch();
    const { page, grab } = await openPage(own);
    await page.evaluate(({ a, fps }) => { for (let f = 0; f < a; f++) window.__demo.seek(f * 1000 / fps); }, { a, fps });
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-vf', 'scale=' + OUTW + ':-2:flags=lanczos', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-pix_fmt', 'yuv420p', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg seg ' + j + ' exit ' + c))));
    for (let f = a; f < b; f++) {
      await page.evaluate(t => window.__demo.frame(t), f * 1000 / fps);
      const buf = await grab('jpeg');
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if ((f - a) % 300 === 0) console.log('job', j, 'frame', f, '/', b - 1, ((Date.now() - t0) / 1000).toFixed(1) + 's');
    }
    ff.stdin.end();
    await closed;
    await own.close();
  }));
  const list = out.replace(/\.mp4$/, '') + '.segs.txt';
  fs.writeFileSync(list, segs.filter(Boolean).map(s => "file '" + path.resolve(s).replace(/'/g, "'\\''") + "'").join('\n') + '\n');
  await run(['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-vf', 'setpts=N/(' + fps + '*TB)', '-r', String(fps),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', part]);
  fs.renameSync(part, out);
  for (const s of segs.filter(Boolean)) fs.unlinkSync(s);
  fs.unlinkSync(list);
  console.log(JSON.stringify({ duration, frames, jobs, secs: (Date.now() - t0) / 1000, errs }));
}
await browser.close();
