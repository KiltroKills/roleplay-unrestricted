import type { SilhouetteId } from '../types';

/** Longest side kept from a reference photo, so it fits in saved state. */
const MAX_SIDE = 1024;

/** Reads a picture file as a JPEG data URL, scaled down when it is large. */
export async function readPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx || canvas.width === 0) throw new Error('unreadable image');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.86);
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
