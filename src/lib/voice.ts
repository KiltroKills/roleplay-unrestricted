import { useCallback, useEffect, useRef, useState } from 'react';
import type { Character } from '../types';
import { plainPersona } from './cast';
import { parseNarration } from './format';
import { CAN_SPEAK, speak, type Listener } from './speech';
import { VOICES, type CharacterVoice } from '../data/voices';

export { CAN_SPEAK, VOICES, type CharacterVoice };

export const CAN_PREVIEW = typeof Audio !== 'undefined';

export function findVoice(id: string | undefined): CharacterVoice | undefined {
  return VOICES.find((v) => v.id === id);
}

/** What the form says about a character, for `suggestVoice`. */
export const aboutOf = (char: { name: string; tagline: string; description: string; tags: string[] }) =>
  [char.name, char.tagline, char.description, ...char.tags].join(' ').trim();

const SHE = /\b(?:she|her|hers|herself|woman|girl|lady|female|queen|princess|goddess|wife|girlfriend|mother|mom|sister|daughter|witch|miss|mrs|ms)\b/gi;
const HE = /\b(?:he|him|his|himself|man|boy|guy|gentleman|male|king|prince|god|husband|boyfriend|father|dad|brother|son|wizard|mr)\b/gi;

/**
 * The voice to offer first for what is known of a character: a woman's or a man's
 * where the words about them say so, and random within that. The same details keep the
 * same pick, and other details get another one. Leaves out the fantasy voices, which
 * suit few characters.
 */
export function suggestVoice(about: string): CharacterVoice {
  let hash = 2166136261;
  for (const letter of about) hash = Math.imul(hash ^ letter.codePointAt(0)!, 16777619);
  // The last bits alone barely change from one letter to the next.
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  const isHer = (about.match(SHE)?.length ?? 0) - (about.match(HE)?.length ?? 0);
  const other = isHer > 0 ? 'men' : isHer < 0 ? 'women' : undefined;
  const fitting = VOICES.filter((v) => v.group !== 'fantasy' && v.group !== other);
  return fitting[((hash ^ (hash >>> 13)) >>> 0) % fitting.length];
}

/** Who a character sounds like: the voice picked for them, else the one their form suggests. */
export function voiceOf({ voiceId, name, tagline = '', persona, tags = [] }: Character): CharacterVoice {
  const description = persona === plainPersona(name) ? '' : persona;
  return findVoice(voiceId) ?? suggestVoice(aboutOf({ name, tagline, description, tags }));
}

/** What is said aloud: the spoken parts, or the narration when nothing is said. */
function spokenText(text: string): string {
  const parts = parseNarration(text);
  const said = parts.filter((p) => !p.italic).map((p) => p.text).join(' ').trim();
  return said || parts.map((p) => p.text).join(' ').trim();
}

/** Plays the recorded sample of a voice, so choosing one downloads next to nothing. */
function playSample(voice: CharacterVoice, { onSound, onEnd }: Listener): () => void {
  const audio = new Audio(`${import.meta.env.BASE_URL}assets/voices/${voice.id}.mp3`);
  audio.onplaying = onSound;
  audio.onended = onEnd;
  audio.onerror = onEnd;
  audio.play().catch(onEnd);
  return () => audio.pause();
}

/** Ends whatever is heard, anywhere in the app. */
let silence: (() => void) | undefined;

interface Line {
  key: string;
  isLoading: boolean;
  /** How far the one-time download is, while the line waits for it. */
  download?: { percent: number; megabytes: number };
}

/** Plays one line at a time. `heard` is the key of the line that is on. */
export function useVoice() {
  const [line, setLine] = useState<Line | null>(null);
  const endRef = useRef<(() => void) | undefined>(undefined);

  const start = useCallback((key: string, begin: (listener: Listener) => () => void) => {
    silence?.();
    let isOver = false;
    let cancel: (() => void) | undefined;
    const update = (patch: Partial<Line>) => {
      if (!isOver) setLine((now) => now && { ...now, ...patch });
    };
    const end = () => {
      if (isOver) return;
      isOver = true;
      if (silence === end) silence = undefined;
      cancel?.();
      setLine(null);
    };
    silence = end;
    endRef.current = end;
    setLine({ key, isLoading: true });
    cancel = begin({
      onDownload: (loaded, total) =>
        update({
          download: { percent: Math.floor((loaded / total) * 100), megabytes: Math.round(total / 1e6) },
        }),
      onSound: () => update({ isLoading: false, download: undefined }),
      onEnd: end,
    });
  }, []);

  const preview = useCallback(
    (voice: CharacterVoice) => start(voice.id, (listener) => playSample(voice, listener)),
    [start],
  );
  const say = useCallback(
    (key: string, voice: CharacterVoice, text: string) =>
      start(key, (listener) => speak(voice, spokenText(text), listener)),
    [start],
  );
  const stop = useCallback(() => endRef.current?.(), []);

  useEffect(() => stop, [stop]);

  return {
    heard: line?.key ?? null,
    isLoading: line?.isLoading ?? false,
    download: line?.download,
    preview,
    say,
    stop,
  };
}
