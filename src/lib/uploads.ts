import { useSyncExternalStore } from 'react';
import type { Fill } from '../types';
import { changeSpeed, joinFrames } from './animated';
import { BACKGROUND_SIDE, readPhoto, readPixels } from './photo';

/**
 * The images and videos the visitor adds under Customize, the videos of their
 * characters and the backgrounds of their chats. They are far too big for
 * localStorage, so they live in IndexedDB on this device, and the theme, the
 * character or the chat only keeps their ids.
 * Without IndexedDB they last until the page closes.
 */
interface StoredUpload {
  id: string;
  kind: 'image' | 'video';
  /** Average colour, so words on top can be kept readable. */
  tone: string;
  /** The picture, or a frame from the start of the video. */
  still: Blob;
  video?: Blob;
  /** The video's first seconds as a moving picture, for buttons, cards and text. */
  moving?: Blob;
  /** A character's own video, which Customize does not offer. */
  isCharacter?: boolean;
  /** A chat's background, which Customize does not offer either. */
  isPlace?: boolean;
  /** Deleted by the visitor. A saved look can still show it, so it goes once none does. */
  isGone?: boolean;
}

export interface Upload {
  id: string;
  kind: 'image' | 'video';
  tone: string;
  still: string;
  video?: string;
  moving?: string;
  /** Of the file itself, in bytes. */
  size: number;
  isCharacter?: boolean;
  isPlace?: boolean;
  isGone?: boolean;
}

export const MAX_VIDEO_MB = 80;
export const FRAMES_PER_SECOND = 12;
const MOVING_SECONDS = 4;
const MOVING_SIDE = 400;
/** Safari can only write PNG, which is far bigger, so its frames are smaller. */
const MOVING_SIDE_PNG = 240;

/* ---------- Storage ---------- */

const STORE = 'uploads';
let opening: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('any-character-ai-uploads', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return opening;
}

async function inStore<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, mode);
    const request = work(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

/* ---------- What the page shows ---------- */

let uploads: Upload[] = [];
/** The saved ones are in. Until then a file that is not there may still come. */
let isRead = false;
const movingBlobs = new Map<string, Blob>();
/** Moving pictures at another speed, by id and speed. */
const paced = new Map<string, string>();
const listeners = new Set<() => void>();

function publish(next: Upload[]) {
  uploads = next;
  listeners.forEach((listener) => listener());
}

function show({ id, kind, tone, still, video, moving, isCharacter, isPlace, isGone }: StoredUpload): Upload {
  if (moving) movingBlobs.set(id, moving);
  return {
    id,
    kind,
    tone,
    isCharacter,
    still: URL.createObjectURL(still),
    video: video && URL.createObjectURL(video),
    moving: moving && URL.createObjectURL(moving),
    size: (video ?? still).size,
    isPlace,
    isGone,
  };
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** The visitor's uploads, newest first. */
export function useUploads(): Upload[] {
  return useSyncExternalStore(subscribe, () => uploads);
}

/**
 * Reads the saved uploads once, when the app starts. A character's video or a chat's
 * background that is not in use, from a form that was never saved, is deleted after
 * a day: until then the form can still be open in another tab.
 */
export async function loadUploads(usedIds: Set<string>): Promise<void> {
  const saved: StoredUpload[] = await inStore('readonly', (store) => store.getAll()).catch(() => []);
  const known = new Set(uploads.map((u) => u.id));
  const isLeftOver = (u: StoredUpload) =>
    !!(u.isCharacter || u.isPlace) && !usedIds.has(u.id) && Date.now() - madeAt(u.id) > 24 * 60 * 60 * 1000;
  for (const { id } of saved.filter(isLeftOver)) {
    void inStore('readwrite', (store) => store.delete(id)).catch(() => undefined);
  }
  const added = saved
    .filter((u) => !known.has(u.id) && !isLeftOver(u))
    .sort((a, b) => b.id.localeCompare(a.id));
  isRead = true;
  publish([...uploads, ...added.map(show)]);
}

export const uploadById = (id: string): Upload | undefined => uploads.find((u) => u.id === id);

export function findUpload(fill: Fill | undefined): Upload | undefined {
  return fill && fill.kind !== 'gradient' ? uploadById(fill.id) : undefined;
}

/** Whether this fill's file is gone from this device for good. */
export const isLost = (fill: Fill): boolean => isRead && fill.kind !== 'gradient' && !findUpload(fill);

/** Whether a picker still has this fill's file to go back to. */
export const isListed = (fill: Fill | undefined): boolean => {
  const upload = findUpload(fill);
  return !!upload && !upload.isGone;
};

/** What a picker offers: everything of its kind, and a deleted one only while it is the one being worn. */
export const offered = (from: Upload[], kind: Upload['kind'], fill: Fill | undefined, isPlace = false) =>
  from.filter((u) => u.kind === kind && isFor(u, isPlace) && (!u.isGone || u === findUpload(fill)));

/** The backgrounds of chats are only offered to chats, and the videos of characters nowhere. */
const isFor = (upload: Upload, isPlace: boolean) => !upload.isCharacter && (isPlace || !upload.isPlace);

/**
 * The picture for CSS: the moving one while things may move, else the still.
 * Another speed takes a moment to write, and the page updates when it is there.
 */
export function pictureOf(upload: Upload, moves: boolean, speed = 1): string {
  if (!moves || !upload.moving) return upload.still;
  if (speed === 1) return upload.moving;
  const key = `${upload.id}@${speed}`;
  const ready = paced.get(key);
  if (ready !== undefined) return ready || upload.moving;
  paced.set(key, '');
  const blob = movingBlobs.get(upload.id);
  if (blob) {
    void changeSpeed(blob, speed).then((next) => {
      paced.set(key, URL.createObjectURL(next));
      publish([...uploads]);
    });
  }
  return upload.moving;
}

/* ---------- Adding and removing ---------- */

async function toneOf(src: string): Promise<string> {
  const data = await readPixels(src, 16);
  const sums = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sums[c] += data[i + c];
  return '#' + sums.map((s) => Math.round(s / (data.length / 4)).toString(16).padStart(2, '0')).join('');
}

export const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no picture'))), type, quality),
  );

/** Longest side of a moving picture's frames, in the format this browser can write. */
export async function movingSide(sample: HTMLCanvasElement): Promise<number> {
  return (await toBlob(sample, 'image/webp')).type === 'image/webp' ? MOVING_SIDE : MOVING_SIDE_PNG;
}

function drawFrame(video: HTMLVideoElement, side: number): HTMLCanvasElement {
  const scale = Math.min(1, side / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('no canvas');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Waits for a video event, and gives up on a file that never gets there. */
function heard(video: HTMLVideoElement, event: string, ms = 12000): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => done(new Error('too slow')), ms);
    const done = (error?: Error) => {
      window.clearTimeout(timer);
      video.removeEventListener(event, onEvent);
      video.removeEventListener('error', onError);
      if (error) reject(error);
      else resolve();
    };
    const onEvent = () => done();
    const onError = () => done(new Error('unreadable video'));
    video.addEventListener(event, onEvent);
    video.addEventListener('error', onError);
  });
}

/** Many videos fade in, and a black frame shows nothing of what is in them. */
function isBlack(frame: HTMLCanvasElement): boolean {
  const data = frame.getContext('2d')?.getImageData(0, 0, frame.width, frame.height).data ?? [];
  let brightest = 0;
  for (let i = 0; i < data.length; i += 4) brightest = Math.max(brightest, data[i], data[i + 1], data[i + 2]);
  return brightest < 32;
}

export type Clip = Pick<StoredUpload, 'still' | 'video' | 'moving'>;

export async function readVideo(file: File, wantsMoving: boolean): Promise<Clip> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  try {
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    const loaded = heard(video, 'loadeddata');
    video.src = url;
    video.load();
    await loaded;
    if (!video.videoWidth) throw new Error('no picture in that video');
    // A phone draws nothing until the video has played.
    await video.play().catch(() => undefined);
    video.pause();

    const seek = async (time: number) => {
      if (Math.abs(video.currentTime - time) < 0.001) return;
      const there = heard(video, 'seeked');
      video.currentTime = time;
      await there;
    };
    const length = Number.isFinite(video.duration) ? video.duration : 0;
    await seek(0);
    if (isBlack(drawFrame(video, 16))) await seek(Math.min(1.5, length / 2));
    const still = await toBlob(drawFrame(video, 1280), 'image/jpeg', 0.84);
    if (!wantsMoving) return { still, video: file };

    const seconds = Math.min(MOVING_SECONDS, length);
    const count = Math.max(1, Math.floor(seconds * FRAMES_PER_SECOND));
    const frames: Blob[] = [];
    let size = { width: 0, height: 0 };
    const side = await movingSide(drawFrame(video, 16));
    for (let i = 0; i < count; i++) {
      await seek(i / FRAMES_PER_SECOND);
      const frame = drawFrame(video, side);
      size = { width: frame.width, height: frame.height };
      frames.push(await toBlob(frame, 'image/webp', 0.74));
    }
    const moving = count > 1 ? await joinFrames(frames, size.width, size.height, 1000 / FRAMES_PER_SECOND) : undefined;
    return { still, video: file, moving };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

/** Who an upload is for that Customize does not offer. */
export type Owner = 'character' | 'place';

const bytesOf = async (src: string | Blob) =>
  new Uint8Array(await (typeof src === 'string' ? await fetch(src) : new Response(src)).arrayBuffer());

/** The same file, when it was added before. It goes back in the list if it was deleted. */
async function addedBefore(kind: Upload['kind'], file: Blob, owner?: Owner): Promise<Upload | undefined> {
  if (owner === 'character') return undefined;
  const alike = uploads.filter((u) => u.kind === kind && u.size === file.size && isFor(u, owner === 'place'));
  if (alike.length === 0) return undefined;
  const bytes = await bytesOf(file);
  for (const { id, video, still } of alike) {
    const other = await bytesOf(video ?? still);
    if (other.some((byte, i) => byte !== bytes[i])) continue;
    if (uploadById(id)?.isGone) setGone(id, undefined);
    return uploadById(id);
  }
  return undefined;
}

/** Adds a file from the visitor's device, once however often it is added. Throws when it cannot be read. */
export async function addUpload(file: File, owner?: Owner): Promise<{ upload: Upload; isKept: boolean }> {
  const isVideo = file.type.startsWith('video/');
  const kind = isVideo ? 'video' : 'image';
  const still = isVideo ? undefined : await (await fetch(await readPhoto(file, BACKGROUND_SIDE))).blob();
  const same = await addedBefore(kind, still ?? file, owner);
  if (same) return { upload: same, isKept: true };
  return keep(kind, still ? { still } : await readVideo(file, !owner), owner);
}

/** Adds a video that was made here. */
export const addClip = (clip: Clip, owner?: Owner) => keep('video', clip, owner);

/** Adds a photo that was made here, for a chat's background. */
export const addPlacePhoto = async (src: string) =>
  keep('image', { still: await (await fetch(src)).blob() }, 'place');

/** An id starts with the time it was made at, so ids sort by age. */
const TIME_DIGITS = 8;
const newUploadId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const madeAt = (id: string) => parseInt(id.slice(0, TIME_DIGITS), 36);

async function keep(
  kind: Upload['kind'],
  read: Clip,
  owner?: Owner,
): Promise<{ upload: Upload; isKept: boolean }> {
  const url = URL.createObjectURL(read.still);
  const tone = await toneOf(url).finally(() => URL.revokeObjectURL(url));
  const stored: StoredUpload = {
    id: newUploadId(),
    kind,
    tone,
    isCharacter: owner === 'character' || undefined,
    isPlace: owner === 'place' || undefined,
    ...read,
  };
  const isKept = await inStore('readwrite', (store) => store.put(stored)).then(
    () => true,
    () => false,
  );
  const upload = show(stored);
  publish([upload, ...uploads]);
  return { upload, isKept };
}

function forget({ id, still, video, moving }: Upload) {
  for (const url of [still, video, moving]) if (url) URL.revokeObjectURL(url);
  movingBlobs.delete(id);
  for (const [key, url] of paced) {
    if (!key.startsWith(`${id}@`)) continue;
    if (url) URL.revokeObjectURL(url);
    paced.delete(key);
  }
}

function setGone(id: string, isGone: true | undefined) {
  publish(uploads.map((u) => (u.id === id ? { ...u, isGone } : u)));
  void inStore('readwrite', (store) => {
    const read = store.get(id);
    read.onsuccess = () => void (read.result && store.put({ ...read.result, isGone }));
    return read;
  }).catch(() => undefined);
}

/** Deletes one that was picked from: it is in no list any more, and `sweepUploads` does the rest. */
export const dropUpload = (id: string) => setGone(id, true);

/** Forgets the deleted ones that nothing shows any more. */
export function sweepUploads(isUsed: (id: string) => boolean) {
  for (const { id, isGone } of uploads) if (isGone && !isUsed(id)) removeUpload(id);
}

export function removeUpload(id: string) {
  const gone = uploads.find((u) => u.id === id);
  if (!gone) return;
  publish(uploads.filter((u) => u.id !== id));
  forget(gone);
  void inStore('readwrite', (store) => store.delete(id)).catch(() => undefined);
}

export function clearUploads() {
  const gone = uploads;
  publish([]);
  gone.forEach(forget);
  void inStore('readwrite', (store) => store.clear()).catch(() => undefined);
}
