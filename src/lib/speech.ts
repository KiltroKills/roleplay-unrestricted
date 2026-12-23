import type { PhononTTS } from 'phonon-tts';
import { VOICE_CATALOGUE, type CharacterVoice } from '../data/voices';

/**
 * Speech made on the visitor's own device by the Phonon model. There is no
 * server and no key, and what is said never leaves the browser. The model is
 * downloaded once, the first time a message is played, and kept by the browser.
 */

/** How a sound reports back while it is made and heard. */
export interface Listener {
  /** Bytes of the model fetched so far. Only a first download reports them. */
  onDownload: (loaded: number, total: number) => void;
  onSound: () => void;
  onEnd: () => void;
}

const SAMPLE_RATE = 24000;

/** About how long one letter takes to say, for a guess at how long a line will be. */
const SECONDS_PER_LETTER = 0.08;
/** The longest piece of sound the model hands over at once. */
const LONGEST_PIECE = 0.7;
/** Most sound to gather before it is heard, so a long text on a slow phone still starts. */
const MOST_GATHERED = 8;

const canRunModel = typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && typeof AudioContext !== 'undefined';
const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;

export const CAN_SPEAK = canRunModel || !!synth;

let model: Promise<PhononTTS> | undefined;
const downloadListeners = new Set<Listener['onDownload']>();

function loadModel(): Promise<PhononTTS> {
  if (!model) {
    model = import('phonon-tts').then(({ PhononTTS }) =>
      PhononTTS.load({
        lang: 'en',
        device: 'auto',
        voices: [],
        onProgress: ({ file, loaded, total, cached }) => {
          if (file !== 'weights' || cached || !total) return;
          downloadListeners.forEach((tell) => tell(loaded, total));
        },
      }),
    );
    // A failed download can be tried again with the next line.
    model.catch(() => {
      model = undefined;
    });
  }
  return model;
}

let speaker: AudioContext | undefined;

/** Has to run in the click itself: iPhones only let a tap turn the sound on. */
function openSpeaker(): AudioContext {
  if (!speaker || speaker.state === 'closed') {
    // Heard with the ringer off too, like any other player.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    speaker = new AudioContext({ sampleRate: SAMPLE_RATE });
  }
  void speaker.resume();
  return speaker;
}

/** Reads `text` out. Returns what stops it. */
export function speak(voice: CharacterVoice, text: string, listener: Listener): () => void {
  if (!canRunModel) return speakWithDevice(voice, text, listener);

  const abort = new AbortController();
  const ctx = openSpeaker();
  const pieces = new Set<AudioBufferSourceNode>();
  let stopDevice: (() => void) | undefined;

  const read = async () => {
    downloadListeners.add(listener.onDownload);
    const tts = await loadModel().finally(() => downloadListeners.delete(listener.onDownload));
    if (abort.signal.aborted) return;
    if (!tts.voices.includes(voice.id)) {
      await tts.addVoice(voice.id, `${VOICE_CATALOGUE}${voice.file}.safetensors`);
    }

    let last: AudioBufferSourceNode | undefined;
    let endsAt = 0;
    const play = (pcm: Float32Array<ArrayBuffer>) => {
      const buffer = ctx.createBuffer(1, pcm.length, SAMPLE_RATE);
      buffer.copyToChannel(pcm, 0);
      const piece = ctx.createBufferSource();
      piece.buffer = buffer;
      piece.connect(ctx.destination);
      if (endsAt <= ctx.currentTime) endsAt = ctx.currentTime + 0.05;
      piece.start(endsAt);
      endsAt += buffer.duration;
      pieces.add(piece);
      piece.onended = () => pieces.delete(piece);
      last = piece;
    };

    // A slow phone makes speech slower than it is heard. Sound is gathered until
    // the rest will be ready in time, so a line does not break up between words.
    let gathered: Float32Array<ArrayBuffer>[] | undefined = [];
    const release = () => {
      if (gathered?.length) listener.onSound();
      gathered?.forEach(play);
      gathered = undefined;
    };
    let firstAt = 0;
    let made = 0;
    let madeSinceFirst = 0;
    const isEnough = (waiting: number) => {
      if (madeSinceFirst < 0.4) return false;
      // Seconds of work for each second of sound.
      const effort = (performance.now() - firstAt) / 1000 / madeSinceFirst;
      const left = Math.max(0, text.length * SECONDS_PER_LETTER - made);
      return waiting >= Math.min(MOST_GATHERED, left * (effort - 1) + LONGEST_PIECE * effort);
    };

    for await (const chunk of tts.stream(text, { voice: voice.id, signal: abort.signal })) {
      const pcm = chunk as Float32Array<ArrayBuffer>;
      const seconds = pcm.length / SAMPLE_RATE;
      if (made === 0) firstAt = performance.now();
      else madeSinceFirst += seconds;
      made += seconds;
      // It ran dry all the same: gather again, for one pause and not many.
      if (last && endsAt <= ctx.currentTime) gathered ??= [];
      if (!gathered) {
        play(pcm);
        continue;
      }
      gathered.push(pcm);
      if (isEnough(gathered.reduce((sum, p) => sum + p.length, 0) / SAMPLE_RATE)) release();
    }
    if (abort.signal.aborted) return;
    release();
    if (!last || !pieces.has(last)) return listener.onEnd();
    // Headphones play the end a moment later than the browser does.
    last.onended = () => setTimeout(listener.onEnd, (ctx.outputLatency || 0.2) * 1000);
  };

  read().catch((error) => {
    if (abort.signal.aborted) return;
    // No download, or a browser the model cannot run in: the device's own voice stands in.
    console.warn('The voice could not be loaded, so the device reads this out.', error);
    if (pieces.size > 0) listener.onEnd();
    else stopDevice = speakWithDevice(voice, text, listener);
  });

  return () => {
    abort.abort();
    stopDevice?.();
    pieces.forEach((piece) => {
      piece.onended = null;
      piece.stop();
    });
    pieces.clear();
    // An open speaker keeps other apps' music quiet on a phone.
    void ctx.suspend();
  };
}

const DEVICE_VOICES = {
  women: ['Samantha', 'Karen', 'Jenny', 'Zira'],
  men: ['Daniel', 'Guy', 'David'],
  fantasy: ['Daniel', 'Samantha'],
};

/** The browser's own speech, on the device where it can be. */
function speakWithDevice(voice: CharacterVoice, text: string, { onSound, onEnd }: Listener): () => void {
  if (!synth) {
    onEnd();
    return () => {};
  }
  const english = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
  const local = english.filter((v) => v.localService);
  const pool = local.length > 0 ? local : english;
  const match = DEVICE_VOICES[voice.group].map((name) => pool.find((v) => v.name.includes(name))).find(Boolean);
  const line = new SpeechSynthesisUtterance(text);
  line.voice = match ?? pool[0] ?? null;
  line.lang = line.voice?.lang ?? 'en-US';
  line.onstart = onSound;
  line.onend = onEnd;
  line.onerror = onEnd;
  synth.cancel();
  synth.speak(line);
  return () => {
    line.onend = null;
    line.onerror = null;
    synth.cancel();
  };
}
