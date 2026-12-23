import type { AppState, Character, ChatMessage, ChatThread } from '../types';
import { allCharacters, castOf, chatTagline, copyName, openerOf, withOpening } from './cast';
import { settleChat } from './chats';
import { formatPreview } from './format';
import { memoriesWith, rememberAgain } from './memories';
import { forgetPicks } from './pages';
import { placeNamedIn } from './places';

/** What the lists say about a chat: its last message. */
function previewOf(messages: ChatMessage[], characters: Character[]): string {
  const last = messages.at(-1);
  if (!last) return 'No messages yet.';
  if (last.role === 'user') return last.text ?? '';
  const name = characters.find((c) => c.id === last.characterId)?.name ?? 'Character';
  return last.media ? `${name}: Sent a ${last.media.kind}` : formatPreview(name, last.pending ?? last.text ?? '');
}

const withChat = (state: AppState, chatId: string, change: (chat: ChatThread) => ChatThread): AppState => ({
  ...state,
  chats: state.chats.map((c) => (c.id === chatId ? change(c) : c)),
});

/** A chat that has only these of its messages left. */
const withOnly = (chat: ChatThread, messages: ChatMessage[], characters: Character[]): ChatThread => ({
  ...chat,
  messages,
  memories: memoriesWith(chat.memories, messages),
  preview: previewOf(messages, characters),
});

/** Which background the visitor's messages went to, by the names of the places in them. */
const placeAfter = ({ places }: ChatThread, messages: ChatMessage[]) =>
  messages.reduce<number | undefined>(
    (at, m) => (m.role === 'user' ? placeNamedIn(m.text ?? '', places) : undefined) ?? at,
    undefined,
  );

/** A chat as it was right after one of its messages, at the background it had then. */
function upTo(chat: ChatThread, messageId: string, characters: Character[]): ChatThread {
  const end = chat.messages.findIndex((m) => m.id === messageId) + 1;
  if (end === 0 || end === chat.messages.length) return chat;
  const kept = chat.messages.slice(0, end);
  const hasMoved = placeAfter(chat, chat.messages.slice(end)) !== undefined;
  return { ...withOnly(chat, kept, characters), placeAt: hasMoved ? placeAfter(chat, kept) : chat.placeAt };
}

/** Leaves messages out of a chat, along with what was picked under Customize for those alone. */
function takeOut(state: AppState, chatId: string, change: (chat: ChatThread) => ChatThread): AppState {
  const before = state.chats.find((c) => c.id === chatId);
  if (!before) return state;
  const after = change(before);
  const left = new Set(after.messages.map((m) => m.id));
  const gone = before.messages.filter((m) => !left.has(m.id));
  return { ...withChat(state, chatId, () => after), ...forgetPicks(state, gone.map((m) => `one:${m.id}` as const)) };
}

/** Takes everything out that came after a message. */
export const rewindChat = (state: AppState, chatId: string, messageId: string): AppState =>
  takeOut(state, chatId, (chat) => upTo(chat, messageId, allCharacters(state)));

export const removeMessage = (state: AppState, chatId: string, messageId: string): AppState =>
  takeOut(state, chatId, (chat) =>
    withOnly(chat, chat.messages.filter((m) => m.id !== messageId), allCharacters(state)),
  );

/** A chat's greetings once the one it opened with reads like this. Another line it opened with is none of them. */
const greetingsWith = ({ greetings }: ChatThread, was: string | undefined, text: string): string[] =>
  greetings ? [...new Set(greetings.map((g) => (g === was ? text : g)))] : [text];

/** Another text for a message, and for the scene above it where it is the first one. */
export function editMessage(
  state: AppState,
  chatId: string,
  messageId: string,
  typed: string,
  scene?: string,
): AppState {
  const chat = state.chats.find((c) => c.id === chatId);
  const before = chat?.messages.find((m) => m.id === messageId);
  const text = typed.trim();
  if (!chat || !before || !text) return state;
  const characters = allCharacters(state);

  // The first line is one of the greetings too, which Edit chat shows and a reset goes through.
  const isGreeting = chat.greetings?.length !== 0 && openerOf(chat)?.id === messageId;
  const after = { ...before, text };
  const changed = isGreeting
    ? { ...withOpening(chat, text, characters), greetings: greetingsWith(chat, before.text, text) }
    : { ...chat, messages: chat.messages.map((m) => (m.id === messageId ? after : m)) };

  const nextScene = scene?.trim() ?? chat.scene;
  const cast = castOf(chat.characterIds, characters);
  // A line that was made from the scene is made again. One that was typed stays.
  const isMade = !chat.isTaglineSet && chat.tagline === chatTagline(cast, chat.scene);
  const tagline = isMade ? chatTagline(cast, nextScene) : chat.tagline;
  const next: ChatThread = {
    ...changed,
    scene: nextScene,
    tagline,
    memories: before.role === 'user' ? rememberAgain(chat.memories, before, after) : chat.memories,
    preview: chat.messages.at(-1)?.id === messageId ? previewOf(changed.messages, characters) : chat.preview,
  };
  return {
    ...withChat(state, chatId, () => next),
    tiles: state.tiles.map((t) => (t.chatId === chatId ? { ...t, tagline: isMade ? tagline : t.tagline } : t)),
  };
}

export const copiedChatId = (stamp: number) => `chat-dup-${stamp}`;

/** Puts a copy of a chat right after it on Home: all of it, or up to one of its messages. */
export function copyChat(state: AppState, chatId: string, stamp: number, lastMessageId?: string): AppState {
  const source = state.chats.find((c) => c.id === chatId);
  if (!source) return state;
  const { chats, tiles } = state;
  const characters = allCharacters(state);
  const id = copiedChatId(stamp);
  const tileId = tiles.some((t) => t.chatId === chatId) ? `tl-dup-${stamp}` : undefined;
  const taken = [...chats.map((c) => c.title), ...tiles.map((t) => t.label)];

  const settled = settleChat(lastMessageId ? upTo(source, lastMessageId, characters) : source, characters);
  const idOf = new Map(settled.messages.map((m, at) => [m.id, `${id}-m${at}`]));
  const copy: ChatThread = {
    ...settled,
    id,
    title: copyName(source.title, taken),
    homeTileId: tileId,
    updatedAt: stamp,
    unread: undefined,
    messages: settled.messages.map((m) => ({ ...m, id: idOf.get(m.id)! })),
    memories: memoriesWith(settled.memories, settled.messages)?.map((m) => ({
      ...m,
      messageId: m.messageId && idOf.get(m.messageId),
    })),
  };
  return {
    ...state,
    chats: [copy, ...chats],
    tiles: tiles.flatMap((t) =>
      tileId && t.chatId === chatId
        ? [t, { ...t, id: tileId, chatId: id, label: copyName(t.label, taken), pinned: false }]
        : [t],
    ),
  };
}
