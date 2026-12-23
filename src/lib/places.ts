import type { ChatPlace, ChatThread, Theme } from '../types';
import { addPlacePicture, removeUpload, uploadById } from './uploads';

/** A background in the New chat window. A picture is stored once the chat is made, a video at once. */
export interface PlaceDraft {
  id: string;
  name: string;
  /** The picture, or a still from the video. */
  src: string;
  videoId?: string;
  /** Width over height, so the picture is shown in its own shape. */
  ratio: number;
}

export async function ratioOf(src: string): Promise<number> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img.naturalWidth / img.naturalHeight;
}

/** Stores the pictures of a new chat on this device. */
export async function keepPlaces(drafts: PlaceDraft[]): Promise<{ places: ChatPlace[]; isKept: boolean }> {
  const kept = await Promise.all(
    drafts.map(async ({ src, videoId }) => {
      const video = videoId && uploadById(videoId);
      return video ? { upload: video, isKept: true } : addPlacePicture(src);
    }),
  );
  return {
    places: kept.map(({ upload: { id, tone } }, i) => ({ name: drafts[i].name.trim(), picture: { id, tone } })),
    isKept: kept.every((k) => k.isKept),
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
export function wearPlace(look: Theme, { picture }: ChatPlace): Theme {
  const kind = uploadById(picture.id)?.kind ?? 'image';
  return {
    ...look,
    backgroundImage: undefined,
    looks: { ...look.looks, background: { fill: { kind, ...picture } } },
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
