import { useSyncExternalStore } from 'react';
import type { Fill } from '../types';
import { changeSpeed, joinFrames } from './animated';
import { BACKGROUND_SIDE, readPhoto, readPixels } from './photo';

/**
 * The images and videos the visitor adds under Customize. They are far too big
 * for localStorage, so they live in IndexedDB on this device and the theme
 * only keeps their ids. Without IndexedDB they last until the page closes.
 */
interface StoredUpload {
  id: string;
  kind: 'image' | 'video';
  /** Average colour, so words on top can be kept readable. */
  tone: string;
  /** The picture, or the video's first frame. */
  still: Blob;
  video?: Blob;
  /** The video's first seconds as a moving picture, for buttons, cards and text. */
  moving?: Blob;
  /** A chat's background, which is not offered under Customize. */
  isPlace?: boolean;
}

export interface Upload {
  id: string;
  kind: 'image' | 'video';
  tone: string;
  still: string;
  video?: string;
  moving?: string;
  isPlace?: boolean;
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
const movingBlobs = new Map<string, Blob>();
/** Moving pictures at another speed, by id and speed. */
const paced = new Map<string, string>();
const listeners = new Set<() => void>();

function publish(next: Upload[]) {
  uploads = next;
  listeners.forEach((listener) => listener());
}

function show({ id, kind, tone, still, video, moving, isPlace }: StoredUpload): Upload {
  if (moving) movingBlobs.set(id, moving);
  return {
    id,
    kind,
    tone,
    still: URL.createObjectURL(still),
    video: video && URL.createObjectURL(video),
    moving: moving && URL.createObjectURL(moving),
    isPlace,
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

/** Reads the saved uploads once, when the app starts. */
export async function loadUploads(): Promise<void> {
  const saved: StoredUpload[] = await inStore('readonly', (store) => store.getAll()).catch(() => []);
  const known = new Set(uploads.map((u) => u.id));
  const added = saved.filter((u) => !known.has(u.id)).sort((a, b) => b.id.localeCompare(a.id));
  if (added.length > 0) publish([...uploads, ...added.map(show)]);
}

export function findUpload(fill: Fill | undefined): Upload | undefined {
  return fill && fill.kind !== 'gradient' ? uploads.find((u) => u.id === fill.id) : undefined;
}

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

export type Clip = Pick<StoredUpload, 'still' | 'video' | 'moving'>;

async function readVideo(file: File): Promise<Clip> {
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
    await seek(0);
    const still = await toBlob(drawFrame(video, 1280), 'image/jpeg', 0.84);

    const seconds = Math.min(MOVING_SECONDS, Number.isFinite(video.duration) ? video.duration : 0);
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

/** Adds a file from the visitor's device. Throws when it cannot be read. */
export async function addUpload(file: File): Promise<{ upload: Upload; isKept: boolean }> {
  return file.type.startsWith('video/')
    ? keep('video', await readVideo(file))
    : keep('image', { still: await (await fetch(await readPhoto(file, BACKGROUND_SIDE))).blob() });
}

/** Adds a video that was made here. */
export const addClip = (clip: Clip) => keep('video', clip);

/** Adds the picture of a chat's background. */
export const addPlacePicture = async (src: string) =>
  keep('image', { still: await (await fetch(src)).blob() }, true);

async function keep(
  kind: Upload['kind'],
  read: Clip,
  isPlace?: boolean,
): Promise<{ upload: Upload; isKept: boolean }> {
  const url = URL.createObjectURL(read.still);
  const tone = await toneOf(url).finally(() => URL.revokeObjectURL(url));
  // The time comes first, so ids sort by age.
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const stored: StoredUpload = { id, kind, tone, ...read, isPlace };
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
