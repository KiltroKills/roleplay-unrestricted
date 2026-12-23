import type { ChatPlace, ChatThread, HomePage, Theme } from '../types';
import { fillCss } from './looks';
import { chatPageLook, withoutOwn } from './own';
import { wearPage } from './pages';
import { cleanTheme, isSameTheme } from './theme';
import { findUpload, removeUpload, uploadById } from './uploads';

/** A background in New chat or Edit chat, before it is saved. */
export interface PlaceDraft extends ChatPlace {
  id: string;
}

/** What the dialog for one background in New chat or Edit chat is changing, and what it started from. */
export interface PlaceEdit {
  /** The form it is in. */
  on: 'create' | 'edit';
  id: string;
  isNew: boolean;
  /** The whole look with this background in it. Only the background is kept. */
  look: Theme;
  start: Theme;
  /** A file that was dropped on it. */
  file?: File;
}

/** What the dialog for all the backgrounds of an open chat is changing, and what it started from. */
export interface PlacesEdit {
  chatId: string;
  places: PlaceDraft[];
  start: PlaceDraft[];
  /** The one that shows in the chat and has its options open. Missing when none is left. */
  at?: string;
  startAt: string;
  /** Someone has written in the chat, so it does not go along when the star moves. */
  hasBegun: boolean;
  /** A file that was dropped on that one. */
  file?: File;
}

/** Which of these a chat starts with: the one with the star, else the first. */
export const startOf = (places: ChatPlace[] = []): number => Math.max(0, places.findIndex((p) => p.isStart));

/** The star goes to the place with this id. */
export const withStart = (places: PlaceDraft[], id: string): PlaceDraft[] =>
  places.map((p) => ({ ...p, isStart: p.id === id || undefined }));

const hasBegun = (chat: ChatThread): boolean => chat.messages.some((m) => m.role === 'user');

const draftId = (at: number) => `was-${at}`;

/** The id of the place a chat is at, among its drafts. */
const draftIdAt = (chat: ChatThread): string => draftId(chat.placeAt ?? startOf(chat.places));

/** A chat's places, for changing them. */
export const draftsOf = (chat: ChatThread): PlaceDraft[] =>
  (chat.places ?? []).map((p, at) => ({ ...p, id: draftId(at) }));

/** The places as a chat keeps them. It is at the one with this id, or at its start when that is gone. */
export function placesOf(drafts: PlaceDraft[], atId?: string): Pick<ChatThread, 'places' | 'placeAt'> {
  const at = drafts.findIndex((d) => d.id === atId);
  const places = drafts.map(({ name, color, look, ratio, isStart }) => ({ name: name.trim(), color, look, ratio, isStart }));
  return {
    places: places.length > 0 ? places : undefined,
    placeAt: at < 0 || at === startOf(drafts) ? undefined : at,
  };
}

/**
 * The same for a chat that had others. It stays where it is, but one that nobody
 * has written in yet is still at its start, and that is where the star is now.
 */
export function placesFor(chat: ChatThread, drafts: PlaceDraft[]): Pick<ChatThread, 'places' | 'placeAt'> {
  const starred = drafts.find((d) => d.isStart)?.id;
  const goesAlong = !hasBegun(chat) && !!starred && starred !== draftId(startOf(chat.places));
  return placesOf(drafts, goesAlong ? starred : draftIdAt(chat));
}

/**
 * Opens the backgrounds of a chat at the one that shows. A chat without any opens with
 * what it shows instead, which becomes its own once something about it is changed.
 */
export function editPlacesOf(chat: ChatThread, shown: Theme, page: HomePage): PlacesEdit {
  const places = chat.places ? draftsOf(chat) : [withBackground({ id: draftId(0), name: '' }, shown, page)];
  const at = draftIdAt(chat);
  return { chatId: chat.id, places, start: places, at, startAt: at, hasBegun: hasBegun(chat) };
}

/** The same dialog with other places. When the open one was removed, the one that took its spot opens. */
export function withPlaces(edit: PlacesEdit, places: PlaceDraft[]): PlacesEdit {
  const starred = places.find((p) => p.isStart)?.id;
  if (!edit.hasBegun && starred && starred !== edit.places[startOf(edit.places)]?.id) {
    return { ...edit, places, at: starred, file: undefined };
  }
  if (places.some((p) => p.id === edit.at)) return { ...edit, places };
  const was = edit.places.findIndex((p) => p.id === edit.at);
  return { ...edit, places, at: (places[was] ?? places.at(-1))?.id, file: undefined };
}

/** The id of the image or video a place has. */
export function fileOf({ look }: ChatPlace): string | undefined {
  return look?.fill && look.fill.kind !== 'gradient' ? look.fill.id : undefined;
}

/** Forgets the files of these places, except the ones a chat still uses. A copy of a chat shares them. */
export function forgetFiles(places: ChatPlace[] | undefined, chats: ChatThread[]) {
  const used = new Set(chats.flatMap((c) => c.places ?? []).map(fileOf));
  for (const id of (places ?? []).map(fileOf)) {
    // One that was picked from the uploads of Customize stays there.
    if (id && !used.has(id) && uploadById(id)?.isPlace) removeUpload(id);
  }
}

/** Where a chat is now. */
export function placeOf(chat: ChatThread | null): ChatPlace | undefined {
  const place = chat?.places?.[chat.placeAt ?? startOf(chat.places)];
  const fill = place?.look?.fill;
  return fill && !fillCss(fill, false) ? undefined : place;
}

/** The look all pages share, with this place as the background, in full. The page is the one the chat is on. */
export function wearPlace(shared: Theme, { color, look }: ChatPlace, page: HomePage): Theme {
  const upload = findUpload(look?.fill);
  // A place from when it was only a picture does not say whether that is a video.
  const own = upload ? { ...look, fill: { kind: upload.kind, id: upload.id, tone: upload.tone } } : look;
  // The background all chats have gives way to the one this chat has.
  return wearPage(withoutOwn(shared, 'chat-page'), {
    background: { background: color ?? page.background.background, looks: { background: own } },
  });
}

/** The look as a chat without backgrounds of its own shows it: with the background all chats have, if there is one. */
export function shownInChat(worn: Theme): Theme {
  const { color, fill, dim, blur, speed } = chatPageLook(worn) ?? {};
  if (!color && !fill) return worn;
  const own = fill && fill !== 'none' ? { fill, levels: { dim, blur, speed } } : undefined;
  return cleanTheme({
    ...worn,
    background: color ?? worn.background,
    backgroundImage: undefined,
    looks: { ...worn.looks, background: own },
  });
}

async function ratioOf(src: string): Promise<number | undefined> {
  const img = new Image();
  img.src = src;
  await img.decode().catch(() => undefined);
  return img.naturalWidth / img.naturalHeight || undefined;
}

const BLACK = '#000000';

/** The place with the background of this look. The shape of a new picture still has to be read. */
export function withBackground<T extends ChatPlace>(place: T, look: Theme, page: HomePage): T {
  const { background = BLACK, looks } = cleanTheme(look);
  const own = looks?.background;
  const isPageColor = background === (page.background.background ?? BLACK);
  const next = { ...place, color: own?.fill && isPageColor ? undefined : background, look: own };
  return fileOf(next) === fileOf(place) ? next : { ...next, ratio: undefined };
}

/** The place with the shape of its picture. */
export async function withShape<T extends ChatPlace>(place: T): Promise<T> {
  const upload = place.ratio ? undefined : findUpload(place.look?.fill);
  return upload ? { ...place, ratio: await ratioOf(upload.still) } : place;
}

/** Whether these are the same backgrounds, with the same names, order and start. */
export const isSamePlaces = (a: PlaceDraft[], b: PlaceDraft[], page: HomePage): boolean =>
  a.length === b.length &&
  startOf(a) === startOf(b) &&
  a.every((p, i) => {
    const q = b[i];
    return p === q || (p.id === q.id && p.name.trim() === q.name.trim() && isSameTheme(wearPlace({}, p, page), wearPlace({}, q, page)));
  });

/** A place was once only a picture. */
export function withPlaceLooks(chat: ChatThread): ChatThread {
  const saved = chat.places as { name: string; picture: { id: string; tone: string; ratio?: number } }[] | undefined;
  return {
    ...chat,
    places: saved?.map(({ name, picture: { id, tone, ratio } }) => ({
      name,
      look: { fill: { kind: 'image', id, tone } },
      ratio,
    })),
  };
}

/** Only the words, with a space on both sides of each. "Mila's" and "Milas" are the same. */
const wordsOf = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/['’‘]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()} `;

/** The place a message names, the last one when it names several. Undefined when it names none. */
export function placeNamedIn(message: string, places: ChatPlace[] = []): number | undefined {
  const said = wordsOf(message);
  const named = places.flatMap(({ name }, at) => {
    const wanted = wordsOf(name).replace(/^ the /, ' ');
    const start = wanted.trim() ? said.lastIndexOf(wanted) : -1;
    return start < 0 ? [] : [{ at, end: start + wanted.length, length: wanted.length }];
  });
  // "Rooftop bar" also ends in "bar": the longer name is the one that was meant.
  return named.sort((a, b) => b.end - a.end || b.length - a.length)[0]?.at;
}
