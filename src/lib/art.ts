import { makeClip } from './clip';
import { BACKGROUND_SIDE, readPhoto } from './photo';
import { addUpload, addVideoFor, MAX_VIDEO_MB, readVideo, type Clip, type Owner, type Upload } from './uploads';

/** What a file input takes wherever a picture goes. */
export const MEDIA_TYPES = 'image/*,video/*';

export const isVideo = (file: File) => file.type.startsWith('video/');

/** How a character or a chat's background looks. With a video, the photo is a still from it. */
export interface Art {
  photo: string;
  videoId?: string;
}

/** A video that is not kept lasts until the page closes. */
export interface ReadArt {
  art: Art;
  isKept: boolean;
}

/** A photo or video for Generate to go by. */
export interface Reference {
  /** The photo, or a still from the video. */
  src: string;
  video?: File;
}

/** Longest side of the photo. A character's is kept with the saved state, so it is small. */
const SIDE: Record<Owner, number | undefined> = { character: undefined, place: BACKGROUND_SIDE };

async function fromVideo(video: File | Clip, owner: Owner): Promise<ReadArt> {
  const { upload, isKept } = await addVideoFor(owner, video);
  const still = await (await fetch(upload.still)).blob();
  return { art: { photo: await readPhoto(still, SIDE[owner]), videoId: upload.id }, isKept };
}

/** What is wrong with a file before it is opened. */
export const tooBig = (file: File) =>
  isVideo(file) && file.size > MAX_VIDEO_MB * 1024 * 1024
    ? `That video is over ${MAX_VIDEO_MB} MB. Try a shorter one.`
    : undefined;

/** A photo as it is, or a still from a video. Throws when it cannot be opened. */
export const readStill = async (file: File, maxSide?: number) =>
  readPhoto(isVideo(file) ? (await readVideo(file, false)).still : file, maxSide);

const cannotOpen = (file: File) =>
  isVideo(file) ? 'That video could not be opened. Try an MP4.' : 'That file could not be opened. Try a JPG, PNG or MP4.';

/** Keeps a photo or a video for use under Customize, and says it when something is wrong. */
export async function takeUpload(file: File): Promise<{ upload?: Upload; problem?: string }> {
  const problem = tooBig(file);
  if (problem) return { problem };
  try {
    const { upload, isKept } = await addUpload(file);
    return { upload, problem: isKept ? undefined : 'This browser has no room to keep it. It lasts until you close the page.' };
  } catch {
    return { problem: cannotOpen(file) };
  }
}

/** Reads a photo or a video from the visitor's device, or says what is wrong with it. */
export async function readArt(file: File, owner: Owner): Promise<ReadArt | { problem: string }> {
  const problem = tooBig(file);
  if (problem) return { problem };
  try {
    return isVideo(file)
      ? await fromVideo(file, owner)
      : { art: { photo: await readPhoto(file, SIDE[owner]) }, isKept: true };
  } catch {
    return { problem: cannotOpen(file) };
  }
}

/**
 * Makes a video: the reference when that is one, else one of the photo, else light in
 * the given colours. Rejects when it cannot, or once `signal` says to stop.
 */
export const makeArt = async (reference: Reference | undefined, colors: string[], signal: AbortSignal, owner: Owner) =>
  fromVideo(reference?.video ?? (await makeClip(reference?.src, colors, signal, false)), owner);
