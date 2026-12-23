import type { Character, ChatMessage, ChatThread } from '../types';
import { formatPreview, formatTileLabel, sceneTitle } from './format';
import { isSameDay } from './time';

/**
 * A chat with nothing left in progress, to save or copy: a reply still being
 * typed is there in full, and a photo or video still being made is locked,
 * since nothing has been paid for it yet.
 */
export function settleChat(chat: ChatThread, characters: Character[]): ChatThread {
  let { preview } = chat;
  const messages = chat.messages.flatMap((m): ChatMessage[] => {
    if (m.media?.status === 'generating') return [{ ...m, media: { ...m.media, status: 'locked' } }];
    if (!m.typing && !m.streaming) return [m];
    const text = m.pending ?? m.text;
    if (!text) return [];
    const name = characters.find((c) => c.id === m.characterId)?.name ?? 'Character';
    if (m === chat.messages.at(-1)) preview = formatPreview(name, text);
    return [{ id: m.id, role: m.role, characterId: m.characterId, text }];
  });
  return { ...chat, messages, preview };
}

/** Chats were once saved without a time. Their ids, and their messages' ids, hold it. */
export function withTime(chat: ChatThread, characters: Character[]): ChatThread {
  if (chat.updatedAt !== undefined) return chat;
  const stamps = [chat, ...chat.messages].flatMap(({ id }) => id.match(/\d{13}/g) ?? []);
  // They were also named by the first 28 letters of the scene, mid-word or not.
  const wasCut = !chat.isNameTitle && chat.title === chat.scene.trim().split(/[.!?]/)[0].slice(0, 28);
  const names = chat.characterIds.map((id) => characters.find((c) => c.id === id)?.name ?? 'Character');
  return {
    ...chat,
    updatedAt: Math.max(0, ...stamps.map(Number)),
    title: wasCut ? sceneTitle(chat.scene) || formatTileLabel(names) : chat.title,
  };
}

/** What was typed in Edit chat once took the place of the scene, which was then kept as the intro. */
export function withBehavior({ intro, ...chat }: ChatThread & { intro?: string }): ChatThread {
  return intro === undefined ? chat : { ...chat, scene: intro, behavior: chat.scene };
}

/** A chat once had one greeting at most. */
export function withGreetings({ greeting, ...chat }: ChatThread & { greeting?: string }): ChatThread {
  return greeting === undefined ? chat : { ...chat, greetings: greeting ? [greeting] : [] };
}

/** Today's chats and the ones before, each in the order they came in. */
export function splitByDay(chats: ChatThread[], now: number): { today: ChatThread[]; earlier: ChatThread[] } {
  const isToday = (chat: ChatThread) => isSameDay(chat.updatedAt, now);
  return { today: chats.filter(isToday), earlier: chats.filter((chat) => !isToday(chat)) };
}
