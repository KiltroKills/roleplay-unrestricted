import type { Theme } from '../types';
import { contrast, inkOn, luminance, mix } from './theme';

/** Side of the square a picture is shrunk to before its colours are counted. */
const SAMPLE = 64;
const THUMB = 96;

export interface PictureStyle {
  /** Small preview for the describe box. */
  thumb: string;
  /** The colours it gives the app. The rest follow the background. */
  colors: Partial<Theme>;
}

interface Swatch {
  r: number;
  g: number;
  b: number;
  count: number;
}

const toHex = (s: Swatch) =>
  '#' + [s.r, s.g, s.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/** Groups the pixels into the picture's main colours, the largest first. */
function mainColors(pixels: Uint8ClampedArray): Swatch[] {
  const bins = new Map<number, Swatch>();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const id = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bin = bins.get(id) ?? { r: 0, g: 0, b: 0, count: 0 };
    bin.r += r;
    bin.g += g;
    bin.b += b;
    bin.count++;
    bins.set(id, bin);
  }
  const groups: Swatch[] = [];
  const sorted = [...bins.values()].sort((a, b) => b.count - a.count);
  for (const bin of sorted) {
    const c = { r: bin.r / bin.count, g: bin.g / bin.count, b: bin.b / bin.count };
    const near = groups.find((g) => Math.hypot(g.r - c.r, g.g - c.g, g.b - c.b) < 44);
    if (!near) {
      groups.push({ ...c, count: bin.count });
      continue;
    }
    const total = near.count + bin.count;
    near.r = (near.r * near.count + c.r * bin.count) / total;
    near.g = (near.g * near.count + c.g * bin.count) / total;
    near.b = (near.b * near.count + c.b * bin.count) / total;
    near.count = total;
  }
  return groups.sort((a, b) => b.count - a.count);
}

/**
 * The main colour becomes the background, deepened or lightened until text
 * sits well on it. The most vivid one becomes the buttons.
 */
export function colorsFromPixels(pixels: Uint8ClampedArray): Partial<Theme> | null {
  const groups = mainColors(pixels);
  if (groups.length === 0) return null;
  const total = groups.reduce((sum, g) => sum + g.count, 0);
  const brightness =
    groups.reduce((sum, g) => sum + (0.3 * g.r + 0.59 * g.g + 0.11 * g.b) * g.count, 0) /
    total /
    255;

  let background = toHex(groups[0]);
  if (brightness > 0.6) {
    while (luminance(background) < 0.72) background = mix(background, '#ffffff', 0.12);
  } else {
    while (luminance(background) > 0.03) background = mix(background, '#000000', 0.12);
  }

  const vividness = (g: Swatch) => (Math.max(g.r, g.g, g.b) - Math.min(g.r, g.g, g.b)) / 255;
  const vivid = groups
    .filter((g) => vividness(g) > 0.22 && g.count / total > 0.004)
    .sort(
      (a, b) =>
        vividness(b) * (b.count / total) ** 0.25 - vividness(a) * (a.count / total) ** 0.25,
    )[0];
  let buttons = vivid && toHex(vivid);
  while (buttons && contrast(buttons, background) < 3) buttons = mix(buttons, inkOn(background), 0.1);

  return { background, menu: undefined, cards: undefined, text: undefined, buttons };
}

/** Reads a picture's colours in the page. The file is not sent anywhere. */
export async function readPictureStyle(file: File): Promise<PictureStyle> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) throw new Error('unreadable image');

    const draw = (side: number, crop: boolean) => {
      const canvas = document.createElement('canvas');
      canvas.width = side;
      canvas.height = side;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no canvas');
      const cut = Math.min(w, h);
      if (crop) ctx.drawImage(img, (w - cut) / 2, (h - cut) / 2, cut, cut, 0, 0, side, side);
      else ctx.drawImage(img, 0, 0, side, side);
      return { canvas, ctx };
    };

    const colors = colorsFromPixels(draw(SAMPLE, false).ctx.getImageData(0, 0, SAMPLE, SAMPLE).data);
    if (!colors) throw new Error('empty image');
    return { thumb: draw(THUMB, true).canvas.toDataURL(), colors };
  } finally {
    URL.revokeObjectURL(url);
  }
}
