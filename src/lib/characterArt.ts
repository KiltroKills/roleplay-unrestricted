import { makeClip } from './clip';
import { readPhoto } from './photo';
import { addCharacterVideo, MAX_VIDEO_MB, type Clip } from './uploads';

/** How a character looks. With a video, the photo is a still from it. */
export interface CharacterArt {
  photo: string;
  videoId?: string;
}

/** A video that is not kept lasts until the page closes. */
export interface ReadArt {
  art: CharacterArt;
  isKept: boolean;
}

async function fromVideo(video: File | Clip): Promise<ReadArt> {
  const { upload, isKept } = await addCharacterVideo(video);
  const still = await (await fetch(upload.still)).blob();
  return { art: { photo: await readPhoto(still), videoId: upload.id }, isKept };
}

/** Reads a photo or a video from the visitor's device, or says what is wrong with it. */
export async function readArt(file: File): Promise<ReadArt | { problem: string }> {
  const isVideo = file.type.startsWith('video/');
  if (isVideo && file.size > MAX_VIDEO_MB * 1024 * 1024) {
    return { problem: `That video is over ${MAX_VIDEO_MB} MB. Try a shorter one.` };
  }
  try {
    return isVideo ? await fromVideo(file) : { art: { photo: await readPhoto(file) }, isKept: true };
  } catch {
    return { problem: `That ${isVideo ? 'video' : 'file'} could not be opened. Try ${isVideo ? 'an MP4' : 'a JPG, PNG or MP4'}.` };
  }
}

/** Makes a video of the photo. Rejects when it cannot, or once `signal` says to stop. */
export const filmPhoto = async (photo: string, signal: AbortSignal) =>
  fromVideo(await makeClip(photo, [], signal, false));
