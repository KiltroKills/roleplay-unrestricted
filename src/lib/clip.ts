import { joinFrames } from './animated';
import { BACKDROP, paintBackdrop } from './photo';
import { FRAMES_PER_SECOND, movingSide, toBlob, type Clip } from './uploads';

const SECONDS = 6;
const FRAME_RATE = 30;
const MAX_SIDE = 1280;
const TYPES = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];

/** Paints the clip as it is at `at`, from 0 to 1. It ends where it started, so it can play round and round. */
type Paint = (ctx: CanvasRenderingContext2D, at: number) => void;

/** Whether this browser can turn a drawing into a video. */
export const canMakeClips =
  typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';

/* ---------- What is in it ---------- */

/** The photo, with a camera that slowly moves in and out again. */
async function photoScene(src: string): Promise<{ paint: Paint; width: number; height: number }> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const { naturalWidth: width, naturalHeight: height } = img;
  return {
    width,
    height,
    paint(ctx, at) {
      const turn = 2 * Math.PI * at;
      const zoom = 1.09 - 0.07 * Math.cos(turn);
      const x = (width * (1 - zoom)) / 2 + width * 0.022 * Math.sin(turn);
      const y = (height * (1 - zoom)) / 2 + height * 0.014 * Math.sin(turn);
      ctx.drawImage(img, x, y, width * zoom, height * zoom);
    },
  };
}

/* ---------- Recording ---------- */

/**
 * A recording is written while it runs, so it does not say how long it is, and
 * players then show no length. This writes the length into a WebM's header.
 */
async function withLength(recording: Blob, ms: number): Promise<Blob> {
  if (!recording.type.startsWith('video/webm')) return recording;
  const bytes = new Uint8Array(await recording.slice(0, 4096).arrayBuffer());
  const info = bytes.findIndex((b, i) => b === 0x15 && bytes[i + 1] === 0x49 && bytes[i + 2] === 0xa9 && bytes[i + 3] === 0x66);
  if (info < 0) return recording;
  // The size is as many bytes long as its first byte has leading zeros, and one more.
  const sizeAt = info + 4;
  const sizeLength = Math.clz32(bytes[sizeAt]) - 23;
  let size = bytes[sizeAt] & (0xff >> sizeLength);
  for (let i = 1; i < sizeLength; i++) size = size * 256 + bytes[sizeAt + i];
  const start = sizeAt + sizeLength;
  const end = start + size;
  if (end > bytes.length) return recording;
  const body = bytes.slice(start, end);
  const length = new Uint8Array(7);
  length.set([0x44, 0x89, 0x84]);
  new DataView(length.buffer).setFloat32(3, ms);
  for (let i = 0; i + 1 < body.length; i++) if (body[i] === 0x44 && body[i + 1] === 0x89) return recording;
  const newSize = new Uint8Array(8);
  new DataView(newSize.buffer).setUint32(4, size + length.length);
  newSize[0] = 1;
  return new Blob([bytes.slice(0, sizeAt), newSize, body, length, recording.slice(end)], { type: recording.type });
}

/** Films the canvas while `paint` goes through the clip once, in real time. */
function film(canvas: HTMLCanvasElement, paint: (at: number) => void, signal: AbortSignal): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return reject(new Error('no video format'));
    paint(0);
    const stream = canvas.captureStream(FRAME_RATE);
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6_000_000 });
    const parts: Blob[] = [];
    let begun = 0;
    let timer = 0;
    const stop = () => {
      window.clearInterval(timer);
      if (recorder.state !== 'inactive') recorder.stop();
    };
    recorder.ondataavailable = (e) => parts.push(e.data);
    recorder.onerror = () => {
      stop();
      reject(new Error('recording failed'));
    };
    recorder.onstop = () => {
      const ms = performance.now() - begun;
      signal.removeEventListener('abort', stop);
      stream.getTracks().forEach((track) => track.stop());
      const recording = new Blob(parts, { type: type.split(';')[0] });
      if (signal.aborted || recording.size === 0) reject(new Error('no recording'));
      else resolve(withLength(recording, ms));
    };
    signal.addEventListener('abort', stop);
    recorder.onstart = () => {
      begun = performance.now();
      timer = window.setInterval(() => {
        const at = (performance.now() - begun) / (SECONDS * 1000);
        if (at < 1) paint(at);
        else stop();
      }, 1000 / FRAME_RATE);
    };
    recorder.start();
  });
}

/**
 * Makes a short video without a sound: the photo when there is one, else light in
 * the given colours. Takes as long as the clip lasts. Rejects once `signal` says to stop.
 * The moving picture takes a while more, and only a part of the look has a use for it.
 */
export async function makeClip(
  photo: string | undefined,
  colors: string[],
  signal: AbortSignal,
  wantsMoving = true,
): Promise<Clip> {
  const scene = photo
    ? await photoScene(photo)
    : { ...BACKDROP, paint: (ctx: CanvasRenderingContext2D, at: number) => paintBackdrop(ctx, colors, at) };

  const stage = (side: number) => {
    const scale = Math.min(1, side / Math.max(scene.width, scene.height));
    const canvas = document.createElement('canvas');
    // Video formats want even sides.
    canvas.width = Math.max(2, Math.round((scene.width * scale) / 2) * 2);
    canvas.height = Math.max(2, Math.round((scene.height * scale) / 2) * 2);
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('no canvas');
    const paint = (at: number) => {
      ctx.setTransform(canvas.width / scene.width, 0, 0, canvas.height / scene.height, 0, 0);
      scene.paint(ctx, at);
    };
    return { canvas, paint };
  };

  const big = stage(MAX_SIDE);
  const video = await film(big.canvas, big.paint, signal);
  big.paint(0);
  const still = await toBlob(big.canvas, 'image/jpeg', 0.84);
  if (!wantsMoving) return { still, video };

  const small = stage(await movingSide(big.canvas));
  const frames: Blob[] = [];
  for (let i = 0; i < SECONDS * FRAMES_PER_SECOND; i++) {
    small.paint(i / (SECONDS * FRAMES_PER_SECOND));
    frames.push(await toBlob(small.canvas, 'image/webp', 0.74));
  }
  signal.throwIfAborted();
  const moving = await joinFrames(frames, small.canvas.width, small.canvas.height, 1000 / FRAMES_PER_SECOND);
  return { still, video, moving };
}
