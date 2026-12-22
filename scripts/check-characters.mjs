// Runs before every build: a roster that breaks one of these rules does not ship.
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const tilesDir = `${root}public/assets/tiles/`;
const webDir = `${root}public/assets/tiles/web/`;

const vite = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true },
});
const { REALISTIC_CHARACTERS } = await vite.ssrLoadModule('/src/data/realisticCharacters.ts');
const { RECENTS_PHOTOS } = await vite.ssrLoadModule('/src/data/assets.ts');
const { ALL_PRESET_CHARACTERS, createInitialState } = await vite.ssrLoadModule('/src/data/seed.ts');
await vite.close();

const problems = [];
const need = (ok, problem) => ok || problems.push(problem);
const repeats = (list) => [...new Set(list.filter((x, i) => list.indexOf(x) !== i))];
const onDisk = (src) => existsSync(`${root}public/${src.slice(src.indexOf('assets/'))}`);

const { tiles, chats, previousUploads } = createInitialState();
const presets = Object.values(ALL_PRESET_CHARACTERS);
const chatIds = new Set(chats.map((c) => c.id));

need(!existsSync(webDir), 'public/assets/tiles/web/ still exists and should be removed');

for (const c of REALISTIC_CHARACTERS) {
  need(c.age > 20, `${c.name} is ${c.age}: every character must be over 20`);
  need(c.persona.startsWith(`${c.age}-year-old `), `${c.name}'s persona does not open with age ${c.age}`);
}
for (const id of repeats(REALISTIC_CHARACTERS.map((c) => c.id))) problems.push(`id "${id}" is used twice`);
for (const name of repeats(presets.map((c) => c.name))) problems.push(`name "${name}" is used twice`);
for (const id of repeats(tiles.map((t) => t.id))) problems.push(`tile "${id}" is used twice`);
for (const id of repeats(previousUploads.map((c) => c.id))) problems.push(`previousUpload "${id}" is used twice`);

for (const c of presets) need(onDisk(c.photo), `${c.name}'s photo is missing: ${c.photo}`);
for (const p of RECENTS_PHOTOS) need(onDisk(p.src), `RECENTS_PHOTOS entry "${p.id}" is missing: ${p.src}`);
for (const t of tiles) {
  need(!t.id.startsWith('tl-web-'), `retired web tile still present: ${t.id}`);
  need(chatIds.has(t.chatId), `tile ${t.id} opens a missing chat: ${t.chatId}`);
  for (const photo of t.photos) need(onDisk(photo), `tile ${t.id} photo missing: ${photo}`);
}

// No orphan tile images left behind in public/assets/tiles/
const usedTileFiles = new Set(
  [...presets.map((c) => c.photo), ...RECENTS_PHOTOS.map((p) => p.src)]
    .filter((src) => src.includes('assets/tiles/'))
    .map((src) => src.slice(src.lastIndexOf('/') + 1)),
);
const diskTileFiles = readdirSync(tilesDir).filter((f) => f.endsWith('.jpg'));
for (const f of diskTileFiles) {
  need(usedTileFiles.has(f), `orphan tile image on disk: public/assets/tiles/${f}`);
}

if (problems.length > 0) {
  console.error(`Character check failed:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Character check passed: ${tiles.length} tiles, ${REALISTIC_CHARACTERS.length} new realistic characters, ${diskTileFiles.length} tile images on disk`);
