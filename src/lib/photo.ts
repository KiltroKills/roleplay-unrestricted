import type { SilhouetteId } from '../types';

/** Longest side kept from a character's photo, so it fits in saved state. */
const MAX_SIDE = 1024;
/** The same for a background, which fills the whole window. */
export const BACKGROUND_SIDE = 1920;

/** Reads a picture file as a JPEG data URL, scaled down when it is large. */
export async function readPhoto(file: File, maxSide = MAX_SIDE): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx || canvas.width === 0) throw new Error('unreadable image');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', maxSide > MAX_SIDE ? 0.78 : 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The colours of a picture as RGBA bytes, shrunk to a small square. */
export async function readPixels(src: string, side = 64): Promise<Uint8ClampedArray> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('unreadable image');
  ctx.drawImage(img, 0, 0, side, side);
  return ctx.getImageData(0, 0, side, side).data;
}

/** Draws one of the app's silhouettes as a 3:4 portrait. Null when it cannot. */
export function drawPortrait(id: SilhouetteId): string | null {
  const outline = document.querySelector(`#sil-${id} path`)?.getAttribute('d');
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (!outline || !ctx) return null;
  ctx.fillStyle = '#2c2e32';
  ctx.fillRect(0, 0, 600, 800);
  // The silhouettes are drawn in a 256 box and stand on its bottom edge.
  const scale = 660 / 256;
  ctx.setTransform(scale, 0, 0, scale, (600 - 660) / 2, 800 - 660 + 30);
  ctx.fillStyle = '#6a6c72';
  ctx.fill(new Path2D(outline));
  return canvas.toDataURL('image/jpeg', 0.86);
}

export const BACKDROP = { width: 1600, height: 1000 };

/**
 * Paints soft light in the given colours, the first two from top to bottom.
 * The lights wander as `at` goes from 0 to 1, and end where they started.
 */
export function paintBackdrop(ctx: CanvasRenderingContext2D, colors: string[], at = 0) {
  const [top = '#000000', bottom = top, ...lights] = colors;
  const sky = ctx.createLinearGradient(0, 0, 0, 1000);
  sky.addColorStop(0, top);
  sky.addColorStop(1, bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1600, 1000);
  const spots = [
    [1180, 760, 760],
    [320, 300, 620],
    [820, 120, 520],
  ];
  spots.forEach(([startX, startY, radius], i) => {
    const turn = 2 * Math.PI * at;
    const x = startX + 260 * (Math.sin(turn + i * 2) - Math.sin(i * 2));
    const y = startY + 170 * (Math.cos(turn + i * 2) - Math.cos(i * 2));
    const light = lights[i % Math.max(1, lights.length)] ?? bottom;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, `${light}${i === 0 ? 'b3' : '66'}`);
    glow.addColorStop(1, `${light}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1600, 1000);
  });
}

/** The same as a picture. */
export function drawBackdrop(colors: string[]): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = BACKDROP.width;
  canvas.height = BACKDROP.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  paintBackdrop(ctx, colors);
  return canvas.toDataURL('image/jpeg', 0.86);
}
