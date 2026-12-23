import type { ChatPlace, ChatThread, HomePage, Theme } from '../types';
import { fillCss } from './looks';
import { withoutOwn } from './own';
import { wearPage } from './pages';
import { cleanTheme } from './theme';
import { findUpload, removeUpload, uploadById } from './uploads';

/** A background in New chat or Edit chat, before it is saved. */
export interface PlaceDraft extends ChatPlace {
  id: string;
}

/** What the dialog for one of a chat's backgrounds is changing, and what it started from. */
export interface PlaceEdit {
  /** The form it is in, or `chat` for the one an open chat is at. */
  on: 'create' | 'edit' | 'chat';
  /** Its id in the form, or the id of the chat. */
  id: string;
  isNew: boolean;
  /** The whole look with this background in it. Only the background is kept. */
  look: Theme;
  start: Theme;
  /** A file that was dropped on it. */
  file?: File;
}

const draftId = (at: number) => `was-${at}`;

/** A chat's places, for changing them in Edit chat. */
export const draftsOf = (chat: ChatThread): PlaceDraft[] =>
  (chat.places ?? []).map((p, at) => ({ ...p, id: draftId(at) }));

/** The places as a chat keeps them. It stays where it was at, unless that place is gone. */
export function placesOf(drafts: PlaceDraft[], wasAt = 0): Pick<ChatThread, 'places' | 'placeAt'> {
  const at = drafts.findIndex((d) => d.id === draftId(wasAt));
  const places = drafts.map(({ name, color, look, ratio }) => ({ name: name.trim(), color, look, ratio }));
  return { places: places.length > 0 ? places : undefined, placeAt: at > 0 ? at : undefined };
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

/** Where a chat is now. It starts at its first place. */
export function placeOf(chat: ChatThread | null): ChatPlace | undefined {
  const place = chat?.places?.[chat.placeAt ?? 0];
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

async function ratioOf(src: string): Promise<number | undefined> {
  const img = new Image();
  img.src = src;
  await img.decode().catch(() => undefined);
  return img.naturalWidth / img.naturalHeight || undefined;
}

const BLACK = '#000000';

/** The background of a look, as a place keeps it. */
export async function backgroundFrom(look: Theme, page: HomePage): Promise<Omit<ChatPlace, 'name'>> {
  const { background = BLACK, looks } = cleanTheme(look);
  const own = looks?.background;
  const upload = findUpload(own?.fill);
  const isPageColor = background === (page.background.background ?? BLACK);
  return {
    color: own?.fill && isPageColor ? undefined : background,
    look: own,
    ratio: upload && (await ratioOf(upload.still)),
  };
}

/** The chat with another background for the place it is at. */
export const withBackground = (chat: ChatThread, background: Omit<ChatPlace, 'name'>): ChatThread => ({
  ...chat,
  places: chat.places?.map((p, at) => (at === (chat.placeAt ?? 0) ? { ...p, ...background } : p)),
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
