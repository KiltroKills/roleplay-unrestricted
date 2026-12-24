import type { Character, ChatThread, HomeTile, MediaItem } from '../types';
import { plainName } from './format';

/** By name or tag. `q` is trimmed and in lower case. */
export function characterMatches(char: Character, q: string): boolean {
  return [char.name, ...(char.tags ?? [])].some((text) => text.toLowerCase().includes(q));
}

/**
 * A voice or a font. It has the name, or each typed word starts one of the words
 * about it, so "man" does not find every woman.
 */
export function nameMatches(name: string, about: string, q: string): boolean {
  const words = `${name} ${about}`.toLowerCase().split(/[\s,]+/);
  return name.toLowerCase().includes(q) || q.split(/\s+/).every((typed) => words.some((word) => word.startsWith(typed)));
}

/** By whether it is a photo or a video, and who it is from. */
export function mediaMatches(item: MediaItem, characters: Character[], q: string): boolean {
  return (
    nameMatches(item.alt, item.characterName, q) ||
    characters.some((c) => c.name === item.characterName && characterMatches(c, q))
  );
}

/** By name as the lists show it, description, last line, or anyone in the chat. */
export function chatMatches(chat: ChatThread, characters: Character[], q: string): boolean {
  return (
    plainName(chat.title).toLowerCase().includes(q) ||
    !!chat.tagline?.toLowerCase().includes(q) ||
    chat.preview.toLowerCase().includes(q) ||
    characters.some((c) => chat.characterIds.includes(c.id) && characterMatches(c, q))
  );
}

/** Home finds the same chats as the chat lists, and what the tile itself says. */
export function tileMatches(
  tile: HomeTile,
  chats: ChatThread[],
  characters: Character[],
  q: string,
): boolean {
  const chat = chats.find((c) => c.id === tile.chatId);
  return tile.label.toLowerCase().includes(q) || (!!chat && chatMatches(chat, characters, q));
}
