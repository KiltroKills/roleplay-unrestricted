import type { ChatPlace, ChatThread, Theme } from '../types';
import type { ReadArt } from './art';
import { withoutOwn } from './own';
import { addPlacePicture, removeUpload, uploadById } from './uploads';

/** A background in New chat or Edit chat, before it is saved. */
export interface PlaceDraft extends ChatPlace {
  id: string;
}

/** Stores a photo for a place on this device, where a video already is. One that no chat gets is deleted after a day. */
export async function keepPicture({
  art: { photo, videoId },
  isKept: isVideoKept,
}: ReadArt): Promise<{ picture: ChatPlace['picture']; isKept: boolean }> {
  const img = new Image();
  img.src = photo;
  await img.decode();
  const video = videoId ? uploadById(videoId) : undefined;
  const { upload, isKept } = video ? { upload: video, isKept: isVideoKept } : await addPlacePicture(photo);
  return { picture: { id: upload.id, tone: upload.tone, ratio: img.naturalWidth / img.naturalHeight }, isKept };
}

const draftId = (at: number) => `was-${at}`;

/** A chat's places, for changing them in Edit chat. */
export const draftsOf = (chat: ChatThread): PlaceDraft[] =>
  (chat.places ?? []).map((p, at) => ({ ...p, id: draftId(at) }));

/** The places as a chat keeps them. It stays where it was at, unless that place is gone. */
export function placesOf(drafts: PlaceDraft[], wasAt = 0): Pick<ChatThread, 'places' | 'placeAt'> {
  const at = drafts.findIndex((d) => d.id === draftId(wasAt));
  return {
    places: drafts.length > 0 ? drafts.map(({ name, picture }) => ({ name: name.trim(), picture })) : undefined,
    placeAt: at > 0 ? at : undefined,
  };
}

/** Forgets these places' pictures, except the ones a chat still uses. A copy of a chat shares them. */
export function forgetPictures(places: ChatPlace[] | undefined, chats: ChatThread[]) {
  const used = new Set(chats.flatMap((c) => c.places ?? []).map((p) => p.picture.id));
  for (const { picture } of places ?? []) if (!used.has(picture.id)) removeUpload(picture.id);
}

/** Where a chat is now. It starts at its first place. */
export function placeOf(chat: ChatThread | null): ChatPlace | undefined {
  const place = chat?.places?.[chat.placeAt ?? 0];
  return place && uploadById(place.picture.id) ? place : undefined;
}

/** The look with this place as the background, in full. */
export function wearPlace(look: Theme, { picture: { id, tone } }: ChatPlace): Theme {
  const kind = uploadById(id)?.kind ?? 'image';
  return {
    // The background all chats have gives way to the one this chat has.
    ...withoutOwn(look, 'chat-page'),
    backgroundImage: undefined,
    looks: { ...look.looks, background: { fill: { kind, id, tone } } },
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
