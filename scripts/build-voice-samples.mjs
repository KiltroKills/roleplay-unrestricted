// Records the sample each voice plays in the voice list, into public/assets/voices.
// Run it after changing a voice or SAMPLE_LINE in src/data/voices.ts:
//   node scripts/build-voice-samples.mjs            all of them
//   node scripts/build-voice-samples.mjs ember neve only these
// Needs uv (https://docs.astral.sh/uv/) and ffmpeg. The same model and voices speak in the app.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SAMPLE_LINE, VOICE_CATALOGUE, VOICES } from '../src/data/voices.ts';

const only = process.argv.slice(2);
const outDir = fileURLToPath(new URL('../public/assets/voices/', import.meta.url));
const workDir = mkdtempSync(join(tmpdir(), 'voice-samples-'));
const [, repo, revision] = /co\/(.+)\/resolve\/(\w+)\//.exec(VOICE_CATALOGUE);

mkdirSync(outDir, { recursive: true });
try {
  for (const voice of VOICES) {
    if (only.length > 0 && !only.includes(voice.id)) continue;
    const wav = join(workDir, `${voice.id}.wav`);
    execFileSync('uvx', [
      'ptts==0.10.0', '--lang', 'en', '--quant', 'q8_0', '--device', 'cpu',
      '--voice-catalog', `hf://${repo}@${revision}`,
      // An id can start with a dash or an underscore, so it is joined to its option.
      `--voice=${voice.file}`, '-o', wav, SAMPLE_LINE,
    ], { stdio: ['ignore', 'ignore', 'inherit'] });
    // All equally loud, whatever the voice: one steady change, held under full level.
    const { stderr } = spawnSync('ffmpeg', ['-i', wav, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], {
      encoding: 'utf8',
    });
    const heard = JSON.parse(stderr.slice(stderr.lastIndexOf('{'), stderr.lastIndexOf('}') + 1));
    const gain = Math.min(-18 - heard.input_i, -1.5 - heard.input_tp);
    execFileSync('ffmpeg', [
      '-v', 'error', '-y', '-i', wav, '-af', `volume=${gain.toFixed(2)}dB`, '-ar', '24000', '-ac', '1',
      '-codec:a', 'libmp3lame', '-b:a', '64k', join(outDir, `${voice.id}.mp3`),
    ]);
    console.log(voice.id);
  }
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
