
// A copy of the chat frame's own probe (Cosmos media-host 'collect' + the contrast/theme and 'tall'
// checks), run on the live page at the chat's size while stepping through the whole storyboard.
import { chromium } from 'playwright';
const [,, page, inject, step = '2000'] = process.argv;
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1022, height: 900 } });
await p.goto('file://' + page);
await p.waitForFunction(() => window.__demo && window.__demo.ready);
if (inject) await p.addStyleTag({ content: inject });
await p.evaluate(() => { const b = document.querySelector('#btnPlay'); if (b.textContent.includes('Pause')) b.click(); });
const dur = await p.evaluate(() => window.__demo.duration);
const probe = () => {
  const D = document, R = D.documentElement, W = window, cs = e => getComputedStyle(e), bx = e => e.getBoundingClientRect();
  const { abs, max, round, ceil } = Math;
  const up = (e, f, b) => { for (; e && e != b && e.nodeType == 1; e = e.parentNode) if (f(cs(e), e)) return 1; };
  const op = e => { for (var v = 1; e && e.nodeType == 1; e = e.parentNode) v *= cs(e).opacity; return v; };
  const vis = e => cs(e).visibility == 'visible' && op(e);
  const CC = {}; const rgb = s => CC[s] || (CC[s] = (c => (c.fillStyle = s, c.fillRect(0, 0, 1, 1), [...c.getImageData(0, 0, 1, 1).data].map((v, i) => i < 3 ? v : v / 255)))(D.createElement('canvas').getContext('2d')));
  const lum = c => { const a = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; };
  const ratioOf = (a, b) => { const x = lum(a) + .05, y = lum(b) + .05; return round(max(x / y, y / x) * 100) / 100; };
  const same = (a, b) => abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) < 3;
  const cv = [0, 0, 0, 1], otherBg = [255, 255, 255, 1];
  function bgOf(e) { let L = [], au = 0, c, k, bg; for (; e && e.nodeType == 1; e = e.parentNode) { c = cs(e); if (c.backgroundImage != 'none') return; k = rgb(c.backgroundColor); if (k[3] > 0) { L.push(k); if (!((e == D.body || e == R) && same(k, cv))) au = 1; if (k[3] >= 1) break; } } bg = k && k[3] >= 1 ? L.pop() : cv; while (L.length) k = L.pop(), bg = [0, 1, 2].map(i => k[i] * k[3] + bg[i] * (1 - k[3])); return { k: bg, au }; }
  const b = D.body, m = { sy: W.scrollY, w: innerWidth, h: innerHeight, low: 0, TX: [] };
  const E = [...b.querySelectorAll('*')].slice(0, 3000);
  for (let tw = D.createTreeWalker(b, 4), t; (t = tw.nextNode()) && m.TX.length < 500;) {
    const p = t.parentNode, c = cs(p), r = D.createRange();
    if (!/\S/.test(t.data) || p.closest('svg,canvas,code,pre,[aria-hidden=true]') || !vis(p)) continue;
    r.selectNodeContents(t);
    const q = [...r.getClientRects()].filter(q => q.width > 0 && q.height > 0 && !up(p, (c, e, z) => c.overflow != 'visible' && (z = bx(e), q.bottom > z.bottom + 1 || q.top < z.top - 1 || q.right > z.right + 1 || q.left < z.left - 1), b));
    q[0] && m.TX.push({ e: p, c, r: q, v: t.data, f: parseFloat(c.fontSize) });
  }
  const med = E.filter(e => /^(img|svg|canvas|video|input)$/.test(e.tagName.toLowerCase()) && vis(e)).map(e => [e, bx(e)]);
  let lowEl = '';
  for (const x of m.TX) x.r.forEach(q => { if (q.bottom + m.sy > m.low) { m.low = q.bottom + m.sy; lowEl = 'text:' + x.v.slice(0, 20); } });
  for (const [e, q] of med) if (q.width && q.bottom + m.sy > m.low) { m.low = q.bottom + m.sy; lowEl = e.tagName + '#' + (e.id || '') + '.' + (e.getAttribute('class') || '') + ' in ' + (e.closest('section,[id]') || {}).id; }
  const ch = max(R.scrollHeight, b.scrollHeight, ceil(m.low));
  const theme = [];
  for (const x of m.TX) { const f = rgb(x.c.color), v = x.v.trim(); if (f[3] < 1 || op(x.e) < 1 || !v[1] || !/[\p{L}\p{N}]/u.test(v)) continue; const g = bgOf(x.e); if (!g) continue; if (!g.au && ratioOf(f, otherBg) < 1.5) theme.push(v.slice(0, 40)); if (!g.au && ratioOf(f, g.k) < 1.5) theme.push('INVISIBLE ' + v.slice(0, 40)); }
  return { ch, tall: ch > m.h + 1, lowEl, theme: [...new Set(theme)], chapter: (D.querySelector('#caption') || {}).textContent };
};
const out = []; let worst = null;
for (let t = 0; t <= dur; t += Number(step)) {
  await p.evaluate(t => window.__demo.frame(t), t);
  await p.waitForTimeout(650);
  const r = await p.evaluate(probe);
  out.push(r);
  if (!worst || r.ch > worst.ch) worst = { t, ...r };
}
const flagged = out.map((r, i) => [i * Number(step), r]).filter(([, r]) => r.tall || r.theme.length);
console.log(JSON.stringify({ samples: out.length, worst, flaggedCount: flagged.length, flagged: flagged.slice(0, 6).map(([t, r]) => ({ t, ch: r.ch, lowEl: r.lowEl, theme: r.theme, chapter: r.chapter })) }));
await b.close();
