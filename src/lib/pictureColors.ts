import type { Theme } from '../types';
import { contrast, inkOn, luminance, mix } from './theme';

interface Shade {
  hex: string;
  /** Part of the picture it covers, 0 to 1. */
  share: number;
  /** 0 for grey, 1 for the purest colour. */
  strength: number;
  light: number;
}

/** Groups near-identical pixels, each group worn as its average colour. */
function findShades(data: Uint8ClampedArray): Shade[] {
  const groups = new Map<number, [count: number, r: number, g: number, b: number]>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const group = groups.get(key) ?? [0, 0, 0, 0];
    groups.set(key, [group[0] + 1, group[1] + r, group[2] + g, group[3] + b]);
  }
  const pixels = data.length / 4;
  return [...groups.values()].map(([count, ...sums]) => {
    const parts = sums.map((v) => Math.round(v / count));
    const hex = '#' + parts.map((v) => v.toString(16).padStart(2, '0')).join('');
    return {
      hex,
      share: count / pixels,
      strength: (Math.max(...parts) - Math.min(...parts)) / 255,
      light: luminance(hex),
    };
  });
}

/** Moves `hex` toward `end` in small steps until `done` says it is far enough. */
function shiftUntil(hex: string, end: string, done: (color: string) => boolean): string {
  for (let amount = 0; amount < 1; amount += 0.05) {
    const color = mix(hex, end, amount);
    if (done(color)) return color;
  }
  return end;
}

/**
 * The look of a picture, or of several read as one: its main shade goes behind
 * everything and its strongest colour on the buttons. Both shift until words
 * stay readable.
 * Menu, cards and text follow the background.
 */
export function colorsFromPixels(data: Uint8ClampedArray): Partial<Theme> {
  const shades = findShades(data);
  const isLight = shades.reduce((sum, s) => sum + s.light * s.share, 0) >= 0.4;
  const main = shades
    .filter((s) => s.light >= 0.4 === isLight)
    .reduce((a, b) => (b.share > a.share ? b : a));
  const background = isLight
    ? shiftUntil(main.hex, '#ffffff', (c) => luminance(c) >= 0.7)
    : shiftUntil(main.hex, '#000000', (c) => luminance(c) <= 0.03);

  const weight = (s: Shade) => s.strength * Math.sqrt(s.share);
  const vivid = shades
    .filter((s) => s.strength >= 0.2 && s.share >= 0.002)
    .sort((a, b) => weight(b) - weight(a))[0];
  const buttons =
    vivid && shiftUntil(vivid.hex, inkOn(background), (c) => contrast(c, background) >= 3);

  return { background, menu: undefined, cards: undefined, text: undefined, buttons };
}
