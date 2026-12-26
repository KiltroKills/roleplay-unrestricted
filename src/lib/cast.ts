import type { AppState, Character, ChatThread, HomeTile } from '../types';
import { formatPreview, formatTileLabel, plainName } from './format';
import { filled, type GreetingDraft } from './greetings';
import { forgetPicks } from './pages';
import { placesFor, type PlaceDraft } from './places';

/** What Edit chat hands over when it is saved. */
export interface ChatEdit {
  name: string;
  characters: Character[];
  /** Missing while its box was left alone. Empty for a chat without one. */
  tagline?: string;
  /** The same for the greetings. */
  greetings?: GreetingDraft[];
  /** The page its tile is on. */
  pageId: string;
  places: PlaceDraft[];
}

/** Stands in for a description that was left empty. */
export const plainPersona = (name: string) => `Expressive, distinct character named ${name}.`;

const firstSentence = (text: string) => text.split(/(?<=[.!?])\s/)[0].trim();

/** The line under a chat's name: a character's own when they are alone, else the scene. */
export function chatTagline(characters: Character[], scene: string): string | undefined {
  const [first] = characters;
  const own = characters.length === 1 ? first.tagline : undefined;
  return own || firstSentence(scene.trim() || first?.tagline || first?.persona || '') || undefined;
}

/** The line a chat has with these characters when none is typed: one that was set stays, another is made again for a new cast. */
export function keptTagline(chat: ChatThread, characters: Character[]): string | undefined {
  const isSameCast = characters.map((c) => c.id).join() === chat.characterIds.join();
  return chat.isTaglineSet || isSameCast ? chat.tagline : chatTagline(characters, chat.scene);
}

/** What a character said first, unless the visitor did. */
export const openerOf = ({ messages: [first] }: ChatThread) => (first?.role === 'character' && !first.media ? first : undefined);

/** What a chat opened with. In one without greetings, whoever comes first there was not greeting. */
function greetingOf(chat: ChatThread): string {
  if (chat.greetings?.length === 0) return '';
  const opener = openerOf(chat);
  return (opener?.pending ?? opener?.text) || chat.greetings?.[0] || '';
}

/** A chat's greetings, for changing them. Without any there is an empty box. */
export function greetingDraftsOf(chat: ChatThread): GreetingDraft[] {
  const opener = greetingOf(chat);
  const texts = chat.greetings?.length ? chat.greetings : [opener];
  return texts.map((text, at) => ({ id: `was-${at}`, text, isOpener: text === opener, wasFirst: at === 0 }));
}

/**
 * What a chat opens with once its greetings were changed: the same one, however it reads
 * now, or the first when that is gone. While nobody has written in it, it opens with the
 * first as soon as another one was put there.
 */
function openingOf(chat: ChatThread, greetings: GreetingDraft[]): string {
  const isNew = !chat.messages.some((m) => m.role === 'user');
  const isMoved = greetings.findIndex((g) => g.wasFirst) > 0;
  const opener = isNew && isMoved ? undefined : greetings.find((g) => g.isOpener);
  return (opener ?? greetings[0])?.text ?? '';
}

/** A chat that opens with this instead, or with nothing. The rest of what was said stays. */
export function withOpening(chat: ChatThread, text: string, characters: Character[]): ChatThread {
  const opener = chat.greetings?.length === 0 ? undefined : openerOf(chat);
  if (text === greetingOf(chat).trim() && (opener || !text)) return chat;
  const characterId = opener?.characterId ?? characters[0]?.id;
  // One that is still being typed out goes on under its old id, which then is on nothing.
  const id = opener && !opener.typing && !opener.streaming ? opener.id : `${chat.id}-g${Date.now()}`;
  const rest = opener ? chat.messages.slice(1) : chat.messages;
  // With nobody in the chat it waits for the first character.
  const messages = text && characterId ? [{ id, role: 'character' as const, characterId, text }, ...rest] : rest;
  const speaker = characters.find((c) => c.id === characterId)?.name ?? 'Character';
  const isLast = rest.length === 0 && messages.length !== 0;
  const preview = isLast ? formatPreview(speaker, text) : messages.length === 0 ? 'No messages yet.' : chat.preview;
  return { ...chat, messages, preview };
}

/** What a chat is called where it is open, edited or asked about: the name on its tile, without the quotes. */
export function chatName(chat: ChatThread, tiles: HomeTile[]): string {
  return plainName(tiles.find((t) => t.id === chat.homeTileId)?.label ?? chat.title);
}

/** A name that was typed, in the quotes it is shown in. */
export const typedName = (name: string) => (name.startsWith('"') ? name : `"${name}"`);

/** The name for a copy of a chat, numbered when there is a copy already. */
export function copyName(name: string, taken: string[]): string {
  const base = plainName(name).replace(/ \(Copy( \d+)?\)$/, '');
  for (let n = 1; ; n++) {
    const copy = `${base} (Copy${n > 1 ? ` ${n}` : ''})`;
    const shown = name.startsWith('"') ? `"${copy}"` : copy;
    if (!taken.includes(shown)) return shown;
  }
}

/** Copies were once named with their characters joined as they are on a tile: "Nari & Mia (Copy)". */
export function withCopyNames(state: AppState): AppState {
  const known = allCharacters(state);
  const renamed = (name: string, ids: string[]) => {
    const names = castOf(ids, known).map((c) => c.name);
    const [, was, copy] = name.match(/^"(.+)( \(Copy(?: \d+)?\))"$/) ?? [];
    const isMade = names.length > 1 && was === names.join(names.length === 2 ? ' & ' : ', ');
    return isMade ? `"${names.join(' / ')}${copy}"` : name;
  };
  return {
    ...state,
    chats: state.chats.map((c) => ({ ...c, title: renamed(c.title, c.characterIds) })),
    tiles: state.tiles.map((t) => ({ ...t, label: renamed(t.label, t.characterIds) })),
  };
}

/** A name made from the cast is made again for the new cast. One that was typed stays, and so does any when nobody is left. */
const relabel = (label: string, before: string[], after: string[]) =>
  after.length > 0 && label === formatTileLabel(before) ? formatTileLabel(after) : label;

const portraits = (characters: Character[]) => ({
  photos: characters.map((c) => c.photo),
  isGroup: characters.length > 1,
  groupCount: characters.length > 1 ? characters.length : undefined,
});

export const castOf = (ids: string[], known: Character[]) =>
  ids.flatMap((id) => known.find((c) => c.id === id) ?? []);

/** Everyone there is, the removed ones that a chat still has too. */
export const allCharacters = ({ characters, previousUploads }: Pick<AppState, 'characters' | 'previousUploads'>) => [
  ...characters,
  ...previousUploads,
];

/** All that makes someone who they are: everything but the id, and whether they stand in front. */
const SELF = ['name', 'photo', 'videoId', 'isOutline', 'persona', 'tagline', 'greetings', 'aiGreeting', 'voiceId', 'tags'] as const;
/** Whether these two are the same character, made twice. */
export const isTwin = (a: Character, b: Character) =>
  SELF.every((key) => a[key] === b[key] || JSON.stringify(a[key]) === JSON.stringify(b[key]));

/** The one of these characters that this one is already, with whatever was changed about them since. */
export const sameAs = (one: Character, known: Character[]) => known.find((c) => c.name === one.name && c.photo === one.photo);

/**
 * Every character once. Rolls and Generate characters used to add the same one again each time. The chats of a copy go
 * on with the one that stays, and somebody who was changed is no copy any more.
 */
export function withoutTwins(state: AppState): AppState {
  const kept: Character[] = [];
  const nowId = new Map<string, string>();
  for (const one of state.characters ?? []) {
    const twin = kept.find((other) => isTwin(one, other));
    if (twin) nowId.set(one.id, twin.id);
    else kept.push(one);
  }
  if (nowId.size === 0) return state;

  const idOf = (id: string) => nowId.get(id) ?? id;
  const once = (ids: string[]) => [...new Set(ids.map(idOf))];
  const by = <T extends { characterId?: string }>(one: T): T =>
    one.characterId && nowId.has(one.characterId) ? { ...one, characterId: idOf(one.characterId) } : one;
  const pinned = new Set(state.characters.filter((c) => c.pinned).map((c) => idOf(c.id)));
  const known = [...state.characters, ...(state.previousUploads ?? [])];
  const namesOf = (ids: string[]) => castOf(ids, known).map((c) => c.name);
  const cleared = { ...state, ...forgetPicks(state, [...nowId.keys()].map((id) => `one:${id}` as const)) };
  const { theme } = cleared;
  return {
    ...cleared,
    theme: theme?.characterOrder ? { ...theme, characterOrder: once(theme.characterOrder) } : theme,
    characters: kept.map((c) => (pinned.has(c.id) ? { ...c, pinned: true } : c)),
    previousUploads: (state.previousUploads ?? []).filter((c) => !nowId.has(c.id)),
    media: (state.media ?? []).map(by),
    chats: state.chats.map((chat) => {
      if (![...chat.characterIds, ...chat.messages.map((m) => m.characterId ?? '')].some((id) => nowId.has(id))) return chat;
      const characterIds = once(chat.characterIds);
      const messages = chat.messages.map(by);
      if (characterIds.length === chat.characterIds.length) return { ...chat, characterIds, messages };
      // Both of them were in it.
      return {
        ...chat,
        characterIds,
        messages,
        title: relabel(chat.title, namesOf(chat.characterIds), namesOf(characterIds)),
        avatars: castOf(characterIds, known).slice(0, 2).map((c) => c.face),
      };
    }),
    tiles: state.tiles.map((tile) => {
      if (!tile.characterIds.some((id) => nowId.has(id))) return tile;
      const characterIds = once(tile.characterIds);
      if (characterIds.length === tile.characterIds.length) return { ...tile, characterIds };
      const isMore = characterIds.length > 1;
      return {
        ...tile,
        characterIds,
        photos: castOf(characterIds, known).map((c) => c.photo),
        label: relabel(tile.label, namesOf(tile.characterIds), namesOf(characterIds)),
        isGroup: isMore,
        groupCount: isMore ? characterIds.length : undefined,
      };
    }),
  };
}

/** Without the removed characters that no chat has any more. */
export function withoutLeftOvers(state: AppState): AppState {
  const needed = new Set([
    ...state.characters.map((c) => c.id),
    ...state.chats.flatMap((c) => [...c.characterIds, ...c.messages.flatMap((m) => m.characterId ?? [])]),
  ]);
  return { ...state, previousUploads: state.previousUploads.filter((c) => needed.has(c.id)) };
}

/** Takes a character out of the visitor's own. The chats with them go on, so what those need is kept as long as they are there. */
export function removeCharacter(state: AppState, id: string): AppState {
  const others = (list: Character[]) => list.filter((c) => c.id !== id);
  return withoutLeftOvers({
    ...state,
    ...forgetPicks(state, [`one:${id}`]),
    characters: others(state.characters),
    previousUploads: [...others(state.previousUploads), ...state.characters.filter((c) => c.id === id)],
  });
}

/** Saves the name, the tagline, the greetings, the cast and the backgrounds of a chat, on its tile too. */
export function editChat(state: AppState, chatId: string, edit: ChatEdit): AppState {
  const chat = state.chats.find((c) => c.id === chatId);
  const { characters } = edit;
  if (!chat) return state;

  const before = castOf(chat.characterIds, allCharacters(state)).map((c) => c.name);
  const after = characters.map((c) => c.name);
  const ids = characters.map((c) => c.id);
  const typed = edit.name.trim();
  const isRenamed = plainName(typed) !== chatName(chat, state.tiles);
  const nameFor = (label: string) => {
    if (!isRenamed) return relabel(label, before, after);
    // Without a name a chat goes by its characters again.
    if (!typed || typed === plainName(formatTileLabel(after))) return formatTileLabel(after);
    return typedName(typed);
  };

  const isTaglineSet = edit.tagline !== undefined ? true : chat.isTaglineSet;
  const tagline = edit.tagline === undefined ? keptTagline(chat, characters) : edit.tagline.trim() || undefined;

  const greetings = edit.greetings && filled(edit.greetings);
  // One that was typed while nobody was there to say it is said now.
  const opening = greetings ? openingOf(chat, greetings) : openerOf(chat) ? undefined : chat.greetings?.[0];
  const editedChat: ChatThread = {
    ...(opening === undefined ? chat : withOpening(chat, opening, characters)),
    greetings: greetings ? greetings.map((g) => g.text) : chat.greetings,
    title: nameFor(chat.title),
    isNameTitle: chat.isNameTitle || isRenamed,
    characterIds: ids,
    avatars: characters.slice(0, 2).map((c) => c.face),
    tagline,
    isTaglineSet,
    ...placesFor(chat, edit.places),
  };
  const editTile = (tile: HomeTile): HomeTile => {
    const label = nameFor(tile.label);
    return {
      ...tile,
      label,
      characterIds: ids,
      ...portraits(characters),
      tagline,
      pageId: edit.pageId,
      // Its folder stays on the page it was on.
      folderId: edit.pageId === tile.pageId ? tile.folderId : undefined,
    };
  };
  // An emptied greeting takes the first message along, and what was picked for that one alone.
  const gone = chat.messages.filter((m) => !editedChat.messages.some((left) => left.id === m.id));
  return {
    ...state,
    ...forgetPicks(state, gone.map((m) => `one:${m.id}` as const)),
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
  // The name as it stands in what they wrote and sent.
  const inText = (text: string | undefined) =>
    text?.split(`*${old.name} `).join(`*${next.name} `);
  const inPreview = (preview: string) => {
    if (!preview.startsWith(`${old.name}: `)) return preview;
    const line = preview.slice(old.name.length + 2);
    // The narration itself, which starts with the name, when nothing was said.
    const isNarration = line.startsWith(`${old.name} `);
    return `${next.name}: ${isNarration ? next.name + line.slice(old.name.length) : line}`;
  };
  const inCaption = (alt: string) =>
    alt.endsWith(` from ${old.name}`) ? alt.slice(0, -old.name.length) + next.name : alt;
  /** A chat's line made from its cast is made again; one from the scene stays, and so does one that was typed. */
  const taglines = new Map(
    state.chats.map((chat) => {
      const was = chatTagline(castOf(chat.characterIds, known), chat.scene);
      const isMade = !chat.isTaglineSet && chat.tagline === was;
      return [chat.id, isMade ? chatTagline(castOf(chat.characterIds, knownNow), chat.scene) : chat.tagline];
    }),
  );

  return {
    ...state,
    characters: swap(state.characters),
    previousUploads: swap(state.previousUploads),
    media: state.media.map((m) =>
      m.characterName === old.name ? { ...m, characterName: next.name, alt: inCaption(m.alt) } : m,
    ),
    chats: state.chats.map((chat) => {
      if (!chat.characterIds.includes(next.id)) return chat;
      const cast = castOf(chat.characterIds, knownNow);
      const before = castOf(chat.characterIds, known).map((c) => c.name);
      return {
        ...chat,
        title: relabel(chat.title, before, cast.map((c) => c.name)),
        avatars: cast.slice(0, 2).map((c) => c.face),
        tagline: taglines.get(chat.id),
        greetings: chat.greetings?.map((g) => inText(g) ?? g),
        messages: chat.messages.map((m) =>
          m.characterId === next.id
            ? {
                ...m,
                text: inText(m.text),
                pending: inText(m.pending),
                media: m.media && { ...m.media, alt: inCaption(m.media.alt) },
              }
            : m,
        ),
        preview: inPreview(chat.preview),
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
        tagline: taglines.has(tile.chatId) ? taglines.get(tile.chatId) : tile.tagline,
      };
    }),
  };
}
