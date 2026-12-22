import { useCallback, useEffect, useState } from 'react';
import { parseNarration } from './format';

export interface CharacterVoice {
  id: string;
  name: string;
  note: string;
  pitch: number;
  rate: number;
  /** Device voices to look for, best first. Any English one stands in. */
  prefer: string[];
}

export const VOICES: CharacterVoice[] = [
  { id: 'ember', name: 'Ember', note: 'Woman, warm and relaxed', pitch: 1, rate: 0.96, prefer: ['Samantha', 'Zira', 'Jenny'] },
  { id: 'sable', name: 'Sable', note: 'Woman, low and slow', pitch: 0.75, rate: 0.88, prefer: ['Karen', 'Zira', 'Samantha'] },
  { id: 'wren', name: 'Wren', note: 'Woman, bright and quick', pitch: 1.15, rate: 1.1, prefer: ['Tessa', 'Aria', 'Samantha'] },
  { id: 'isolde', name: 'Isolde', note: 'Woman, soft and formal', pitch: 1, rate: 0.92, prefer: ['Moira', 'Hazel', 'Karen'] },
  { id: 'atlas', name: 'Atlas', note: 'Man, deep and steady', pitch: 0.75, rate: 0.94, prefer: ['Daniel', 'David', 'Guy'] },
  { id: 'dorian', name: 'Dorian', note: 'Man, calm and formal', pitch: 1, rate: 0.95, prefer: ['Daniel', 'George', 'Mark'] },
  { id: 'flint', name: 'Flint', note: 'Man, gruff and slow', pitch: 0.6, rate: 0.84, prefer: ['Ralph', 'Rocko', 'Fred', 'David'] },
  { id: 'jasper', name: 'Jasper', note: 'Man, light and quick', pitch: 1.1, rate: 1.1, prefer: ['Rishi', 'Reed', 'Mark', 'Daniel'] },
];

export function findVoice(id: string | undefined): CharacterVoice | undefined {
  return VOICES.find((v) => v.id === id);
}

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
// Browsers load the list on the first ask, so ask before it is needed.
synth?.getVoices();

export const CAN_SPEAK = !!synth;

/** Prefers voices that run on the device, so chat text is not sent anywhere. */
function pickDeviceVoice(voice: CharacterVoice): SpeechSynthesisVoice | null {
  const english = (synth?.getVoices() ?? []).filter((v) => v.lang.toLowerCase().startsWith('en'));
  const local = english.filter((v) => v.localService);
  const pool = local.length > 0 ? local : english;
  for (const name of voice.prefer) {
    const match = pool.find((v) => v.name.includes(name));
    if (match) return match;
  }
  return pool[0] ?? null;
}

/** What is said aloud: the spoken parts, or the narration when nothing is said. */
function spokenText(text: string): string {
  const parts = parseNarration(text);
  const said = parts.filter((p) => !p.italic).map((p) => p.text).join(' ').trim();
  return said || parts.map((p) => p.text).join(' ');
}

/** Plays one line at a time. `playing` is the key of the line being heard. */
export function useVoice() {
  const [playing, setPlaying] = useState<string | null>(null);

  const stop = useCallback(() => {
    synth?.cancel();
    setPlaying(null);
  }, []);

  const play = useCallback((key: string, voice: CharacterVoice, text: string) => {
    if (!synth) return;
    synth.cancel();
    const line = new SpeechSynthesisUtterance(spokenText(text));
    const deviceVoice = pickDeviceVoice(voice);
    if (deviceVoice) line.voice = deviceVoice;
    line.lang = deviceVoice?.lang ?? 'en-US';
    line.pitch = voice.pitch;
    line.rate = voice.rate;
    const done = () => setPlaying((now) => (now === key ? null : now));
    line.onend = done;
    line.onerror = done;
    setPlaying(key);
    synth.speak(line);
  }, []);

  useEffect(() => stop, [stop]);

  return { playing, play, stop };
}
