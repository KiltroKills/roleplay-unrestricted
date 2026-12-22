// Runs before every build: a roster that breaks one of these rules does not ship.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const webDir = `${root}public/assets/tiles/web/`;

const vite = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true },
});
const { WEB_CHARACTERS } = await vite.ssrLoadModule('/src/data/webCharacters.ts');
const { ALL_PRESET_CHARACTERS, createInitialState } = await vite.ssrLoadModule('/src/data/seed.ts');
await vite.close();

const problems = [];
const need = (ok, problem) => ok || problems.push(problem);
const repeats = (list) => [...new Set(list.filter((x, i) => list.indexOf(x) !== i))];
const onDisk = (src) => existsSync(`${root}public/${src.slice(src.indexOf('assets/'))}`);

const { tiles, chats, previousUploads } = createInitialState();
const presets = Object.values(ALL_PRESET_CHARACTERS);
const chatIds = new Set(chats.map((c) => c.id));
const isPhoto = (c) => c.style === 'selfie' || c.style === 'realistic';

for (const c of WEB_CHARACTERS) {
  need(c.age > 20, `${c.name} is ${c.age}: every character is over 20`);
  need(c.persona.startsWith(`${c.age}-year-old `), `${c.name}'s persona does not open with age ${c.age}`);
  need(!(c.spicy && isPhoto(c)), `${c.name} is a real person's photo and cannot be spicy`);
}
for (const id of repeats(WEB_CHARACTERS.map((c) => c.id))) problems.push(`id "${id}" is used twice`);
for (const name of repeats(presets.map((c) => c.name))) problems.push(`name "${name}" is used twice`);
for (const id of repeats(tiles.map((t) => t.id))) problems.push(`tile "${id}" is used twice`);

for (const c of presets) need(onDisk(c.photo), `${c.name}'s photo is missing: ${c.photo}`);
for (const t of tiles) need(chatIds.has(t.chatId), `tile ${t.id} opens a missing chat: ${t.chatId}`);

const photoIds = new Set(WEB_CHARACTERS.filter(isPhoto).map((c) => c.id));
for (const c of previousUploads) {
  need(!photoIds.has(c.id), `${c.name} is a real person's photo and cannot be in the New chat picker`);
}

// Characters, image files and credit rows are the same set.
const ids = new Set(WEB_CHARACTERS.map((c) => c.id));
const files = readdirSync(webDir).filter((f) => f.endsWith('.jpg')).map((f) => f.slice(0, -4));
const rows = [...readFileSync(`${webDir}CREDITS.md`, 'utf8').matchAll(/^\| ([a-z0-9-]+) \| http/gm)].map((m) => m[1]);
for (const id of ids) need(rows.includes(id), `${id}.jpg has no row in CREDITS.md`);
for (const id of files) need(ids.has(id), `${id}.jpg belongs to no character`);
for (const id of rows) need(ids.has(id), `CREDITS.md lists ${id}, which is no character`);
for (const id of repeats(rows)) problems.push(`CREDITS.md lists ${id} twice`);

if (problems.length > 0) {
  console.error(`Character check failed:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Character check passed: ${tiles.length} tiles, ${WEB_CHARACTERS.length} web characters`);
