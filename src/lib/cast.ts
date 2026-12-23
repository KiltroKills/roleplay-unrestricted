import type { AppState, Character, ChatThread, HomeTile } from '../types';
import { formatTileLabel } from './format';

/** What Edit chat hands over when it is saved. */
export interface ChatEdit {
  name: string;
  characters: Character[];
  /** What was typed under "Describe what you want different". */
  wish: string;
  /** The page its tile is on. Missing for Home. */
  pageId?: string;
}

const firstSentence = (text: string) => text.split(/(?<=[.!?])\s/)[0].trim();

/** The line under a chat's name: a character's own when they are alone, else the scene. */
export function chatTagline(characters: Character[], scene: string): string | undefined {
  const [first] = characters;
  const own = characters.length === 1 ? first.tagline : undefined;
  return own || firstSentence(scene.trim() || first?.tagline || first?.persona || '') || undefined;
}

/** A chat's name without the quotes it is shown in. */
export function plainName(title: string): string {
  return title.replace(/"/g, '').trim();
}

const searchNamesOf = (characters: Character[], label: string) =>
  [...characters.flatMap((c) => [c.name, ...(c.tags ?? [])]), plainName(label)].join(' ');

/** A name made from the cast is made again for the new cast. One that was typed stays. */
const relabel = (label: string, before: string[], after: string[]) =>
  label === formatTileLabel(before) ? formatTileLabel(after) : label;

const portraits = (characters: Character[]) => ({
  photos: characters.map((c) => c.photo),
  isGroup: characters.length > 1,
  groupCount: characters.length > 1 ? characters.length : undefined,
});

const castOf = (ids: string[], known: Character[]) =>
  ids.flatMap((id) => known.find((c) => c.id === id) ?? []);

const allCharacters = (state: AppState) => [...state.characters, ...state.previousUploads];

/** Saves the name, the cast and the wish of a chat, on its tile too. */
export function editChat(state: AppState, chatId: string, edit: ChatEdit): AppState {
  const chat = state.chats.find((c) => c.id === chatId);
  const { characters } = edit;
  if (!chat || characters.length === 0) return state;

  const before = castOf(chat.characterIds, allCharacters(state)).map((c) => c.name);
  const after = characters.map((c) => c.name);
  const ids = characters.map((c) => c.id);
  const isNewCast = ids.join() !== chat.characterIds.join();
  const typed = edit.name.trim();
  const isRenamed = plainName(typed) !== plainName(chat.title);
  const nameFor = (label: string) => {
    if (!isRenamed) return relabel(label, before, after);
    // Without a name a chat goes by its characters again.
    if (!typed) return formatTileLabel(after);
    return typed.startsWith('"') ? typed : `"${typed}"`;
  };

  const scene = edit.wish.trim() || chat.scene;
  const line = (now: string | undefined) => {
    if (edit.wish.trim()) return firstSentence(scene);
    return isNewCast ? chatTagline(characters, scene) : now;
  };

  const editedChat: ChatThread = {
    ...chat,
    title: nameFor(chat.title),
    isNameTitle: chat.isNameTitle || (isRenamed && !typed),
    characterIds: ids,
    avatars: characters.slice(0, 2).map((c) => c.face),
    scene,
    tagline: line(chat.tagline),
  };
  const editTile = (tile: HomeTile): HomeTile => {
    const label = nameFor(tile.label);
    return {
      ...tile,
      label,
      characterIds: ids,
      ...portraits(characters),
      searchNames: searchNamesOf(characters, label),
      tagline: line(tile.tagline),
      pageId: edit.pageId,
    };
  };
  return {
    ...state,
    chats: state.chats.map((c) => (c.id === chatId ? editedChat : c)),
    tiles: state.tiles.map((t) => (t.chatId === chatId ? editTile(t) : t)),
  };
}

/** Saves a character, and shows the change in every chat and tile they are in. */
export function editCharacter(state: AppState, next: Character): AppState {
  const known = allCharacters(state);
  const old = known.find((c) => c.id === next.id);
  if (!old) return state;
  const swap = (list: Character[]) => list.map((c) => (c.id === next.id ? next : c));
  const knownNow = swap(known);
  const line = (now: string | undefined) => (now && now === old.tagline ? next.tagline : now);

  return {
    ...state,
    characters: swap(state.characters),
    previousUploads: swap(state.previousUploads),
    media: state.media.map((m) => (m.characterName === old.name ? { ...m, characterName: next.name } : m)),
    chats: state.chats.map((chat) => {
      if (!chat.characterIds.includes(next.id)) return chat;
      const cast = castOf(chat.characterIds, knownNow);
      const before = castOf(chat.characterIds, known).map((c) => c.name);
      return {
        ...chat,
        title: relabel(chat.title, before, cast.map((c) => c.name)),
        avatars: cast.slice(0, 2).map((c) => c.face),
        tagline: line(chat.tagline),
        preview: chat.preview.startsWith(`${old.name}: `)
          ? next.name + chat.preview.slice(old.name.length)
          : chat.preview,
      };
    }),
    tiles: state.tiles.map((tile) => {
      if (!tile.characterIds.includes(next.id)) return tile;
      const cast = castOf(tile.characterIds, knownNow);
      const before = castOf(tile.characterIds, known).map((c) => c.name);
      const label = relabel(tile.label, before, cast.map((c) => c.name));
      return {
        ...tile,
        label,
        ...portraits(cast),
        searchNames: searchNamesOf(cast, label),
        tagline: line(tile.tagline),
      };
    }),
  };
}
