import type { Character, ChatThread } from '../types';

/** By name or tag. `q` is trimmed and in lower case. */
export function characterMatches(char: Character, q: string): boolean {
  return [char.name, ...(char.tags ?? [])].some((text) => text.toLowerCase().includes(q));
}

/** By title, last line, or anyone in the chat. */
export function chatMatches(chat: ChatThread, characters: Character[], q: string): boolean {
  return (
    chat.title.toLowerCase().includes(q) ||
    chat.preview.toLowerCase().includes(q) ||
    characters.some((c) => chat.characterIds.includes(c.id) && characterMatches(c, q))
  );
}
