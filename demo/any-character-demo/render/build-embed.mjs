
import { transform } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const root = process.argv[2];
const src = fs.readFileSync(path.join(root, 'src/demo.html'), 'utf8');
const E = path.join(root, 'assets/embed');
const files = { mila: 'mila.webp', dante: 'dante.webp', milaFace: 'milaFace.webp', danteFace: 'danteFace.webp', balcony: 'balcony.webp', clip: 'clip.webm', gem: 'gem.webp', nameFont: '../albert-sans.woff2', vthumb: 'vthumb.webp' };
for (let i = 0; i < 11; i++) files['t' + String(i).padStart(2, '0')] = 't' + String(i).padStart(2, '0') + '.webp';
const mime = { webp: 'image/webp', webm: 'video/webm', woff2: 'font/woff2' };
const assets = {};
for (const [k, f] of Object.entries(files)) assets[k] = 'data:' + mime[f.split('.').pop()] + ';base64,' + fs.readFileSync(path.join(E, f)).toString('base64');
const pick = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('marker ' + a); return [i, j]; };
const [cs, ce] = pick('<style>', '</style>');
const [ss, se] = pick('<script>', '</script>');
const css = src.slice(cs + 7, ce);
// The chat-sized page is the phone layout only: drop the desktop-only script block.
let js = src.slice(ss + 8, se).replace(/\/\*DESK\*\/[\s\S]*?\/\*\/DESK\*\//g, '');
const marker = '/*ASSETS*/{}/*END*/';
if (!js.includes(marker)) throw new Error('assets marker missing');
js = js.replace(marker, () => JSON.stringify(assets));
const body = src.slice(src.indexOf('<body>') + 6, ss).replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
const head = src.slice(src.indexOf('<head>') + 6, cs).replace(/>\s+</g, '><').trim();
const mc = (await transform(css, { loader: 'css', minify: true })).code.trim();
const mj = (await transform(js, { loader: 'js', minify: true, target: 'es2020' })).code.trim();
const html = '<!-- height: 900 -->\n<!doctype html><html lang="en"><head>' + head + '<style>' + mc + '</style></head><body>' + body + '<script>' + mj + '</script></body></html>\n';
const out = path.join(root, 'any-character-demo-embed.html');
// Cosmos refuses an embedded page over HTML_EMBED_MAX_BYTES (262144 raw bytes, size line included).
if (Buffer.byteLength(html) > 262144) { console.error('embed is ' + Buffer.byteLength(html) + ' bytes, over the 262144-byte chat cap'); process.exit(1); }
if (/\bfetch\(|XMLHttpRequest/.test(mj.replace(JSON.stringify(assets), ''))) { console.error('embed calls fetch/XHR; the chat frame sets connect-src none'); process.exit(1); }
fs.writeFileSync(out, html);
const assetBytes = Object.values(assets).reduce((n, s) => n + s.length, 0);
console.log(JSON.stringify({ out, bytes: Buffer.byteLength(html), kib: +(Buffer.byteLength(html) / 1024).toFixed(1), css: mc.length, jsWithoutAssets: mj.length - assetBytes, assetChars: assetBytes }));
