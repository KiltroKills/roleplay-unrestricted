// Writes out/any-character-ai-demo.html: index.html with every asset inlined, so it opens anywhere as one file.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
let html = readFileSync(join(here, 'index.html'), 'utf8');
html = html.replace(/assets\/([a-z0-9-]+\.jpg)/g, (_, f) => 'data:image/jpeg;base64,' + readFileSync(join(here, 'assets', f)).toString('base64'));
mkdirSync(join(here, 'out'), { recursive: true });
writeFileSync(join(here, 'out', 'any-character-ai-demo.html'), '<!-- height: 760 -->\n' + html);
console.log('wrote', join(here, 'out', 'any-character-ai-demo.html'), (html.length / 1e6).toFixed(2) + ' MB');
