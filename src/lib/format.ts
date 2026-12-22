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

/** The line a chat list shows: what was said, or the narration when nothing was. */
export function formatPreview(name: string, text: string): string {
  const said = text.replace(/\*[^*]+\*/g, '').trim() || text.replace(/\*/g, '');
  return `${name}: ${said.replace(/\s+/g, ' ').trim().slice(0, 64)}`;
}

export function splitPreviewSpeaker(preview: string): { speaker: string | null; rest: string } {
  const idx = preview.indexOf(': ');
  if (idx < 0) return { speaker: null, rest: preview };
  return {
    speaker: preview.slice(0, idx + 1),
    rest: preview.slice(idx + 2),
  };
}

export function formatTileLabel(names: string[]): string {
  const quoted = names.map((n) => `"${n}"`);
  return quoted.length === 2 ? quoted.join(' & ') : quoted.join(', ');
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
