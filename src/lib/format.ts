import type { AuthProvider } from '../types';

export const AUTH_PROVIDER_NAMES: Record<AuthProvider, string> = { google: 'Google', apple: 'Apple' };

export interface TextSegment {
  text: string;
  italic: boolean;
}

export function parseNarration(text: string): TextSegment[] {
  return text
    .split(/(\*[^*]+\*)/)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('*') && part.endsWith('*') && part.length > 2
        ? { text: part.slice(1, -1), italic: true }
        : { text: part, italic: false },
    );
}

export function sliceSegments(segments: TextSegment[], count: number): TextSegment[] {
  const out: TextSegment[] = [];
  let left = count;
  for (const seg of segments) {
    if (left <= 0) break;
    const piece = seg.text.slice(0, left);
    left -= piece.length;
    if (piece.length > 0) {
      out.push({ text: piece, italic: seg.italic });
    }
  }
  return out;
}

/** Text of about `max` letters, cut between words. */
export function cutAtWord(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max + 1).replace(/\s+\S*$/, '')}…` : text;
}

/** The line a chat list shows: what was said, or the narration when nothing was. */
export function formatPreview(name: string, text: string): string {
  const said = text.replace(/\*[^*]+\*/g, '').trim() || text.replace(/\*/g, '');
  return `${name}: ${cutAtWord(said.replace(/\s+/g, ' ').trim(), 64)}`;
}

export function splitPreviewSpeaker(preview: string): { speaker: string | null; rest: string } {
  const idx = preview.indexOf(': ');
  if (idx < 0) return { speaker: null, rest: preview };
  return {
    speaker: preview.slice(0, idx + 1),
    rest: preview.slice(idx + 2),
  };
}

/** What a chat with nobody in it is called when no name was typed. */
export const UNNAMED = 'New chat';

export function formatTileLabel(names: string[]): string {
  if (names.length === 0) return UNNAMED;
  const quoted = names.map((n) => `"${n}"`);
  return quoted.length === 2 ? quoted.join(' & ') : quoted.join(', ');
}

/** The same name without the quotes, and with a slash between the characters: Nari / Mia. Only a tile on Home has the quotes. */
export function plainName(title: string): string {
  return title.replace(/"( & |, )"/g, ' / ').replace(/"/g, '').trim();
}

/** On the button that puts those who are picked into a chat: "Add 2 characters to new chat". */
export const addToChat = (count: number, isNewChat: boolean) =>
  `Add ${count > 1 ? `${count} characters` : 'character'} to ${isNewChat ? 'new chat' : 'chat'}`;

/** What a chat with these characters is called when no name is typed. */
export const nameByCast = (cast: { name: string }[]) => plainName(formatTileLabel(cast.map((c) => c.name)));

/** "1 more gem", "12 more gems". */
export function moreGems(count: number): string {
  return `${count.toLocaleString()} more ${count === 1 ? 'gem' : 'gems'}`;
}

/** The name a chat takes from its scene: the first sentence, cut between words when long. */
export function sceneTitle(scene: string): string {
  const first = scene.split(/[.!?]/).map((s) => s.trim()).find(Boolean) ?? '';
  return cutAtWord(first, 28);
}

export function formatComposerPlaceholder(names: string[]): string {
  if (names.length === 0) return 'Message';
  if (names.length === 1) return `Message ${names[0]}`;
  if (names.length === 2) return `Message ${names[0]} and ${names[1]}`;
  return `Message ${names[0]}, ${names[1]} +${names.length - 2}`;
}

export function formatSeconds(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}
