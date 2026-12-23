const WHITE = '#ffffff';
const BLACK = '#000000';

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `amount` of `over` laid on `base`, 0 to 1. */
export function mix(base: string, over: string, amount: number): string {
  const a = rgb(base);
  const b = rgb(over);
  return (
    '#' +
    a
      .map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Black or white, whichever reads better on `hex`. */
export function inkOn(hex: string): string {
  return contrast(WHITE, hex) >= contrast(BLACK, hex) ? WHITE : BLACK;
}

/** The colours stirred together in equal parts. */
export function average(colors: string[]): string {
  return colors.reduce((sum, color, i) => mix(sum, color, 1 / (i + 1)));
}
