import type { OwnLook } from '../types';

/** How a piece looks on the page now, for the controls nobody has touched yet. */
export interface Live {
  color: string;
  background: string;
  /** How much of what is behind it shows through, in percent. */
  clear: number;
  /** Has no colour or picture of its own: what is behind it shows. */
  isBare: boolean;
  edge: NonNullable<OwnLook['edge']>;
  edgeColor: string;
  corner: number;
  height: number;
  width: number;
  side: number;
  size: number;
  weight: number;
  isItalic: boolean;
  line: number;
}

export const NOT_LIVE: Live = {
  color: '#ffffff',
  background: '#1a1c20',
  clear: 0,
  isBare: true,
  edge: 'none',
  edgeColor: '#ffffff',
  corner: 0,
  height: 40,
  width: 0,
  side: 0,
  size: 16,
  weight: 400,
  isItalic: false,
  line: 2,
};

/** The numbers of a colour as the browser reports it: red, green, blue, and how solid it is. */
const numbersOf = (css: string) => css.match(/-?[\d.]+(e-?\d+)?/g)?.map(Number);

/** Its code. Nothing for a colour that is not there. */
function toHex(css: string): string | null {
  const numbers = numbersOf(css);
  if (!numbers || numbers.length < 3 || numbers[3] === 0) return null;
  const scale = css.startsWith('color(') ? 255 : 1;
  const channel = (n: number) => Math.min(255, Math.max(0, Math.round(n * scale))).toString(16).padStart(2, '0');
  return '#' + numbers.slice(0, 3).map(channel).join('');
}

const number = (css: string, otherwise: number) => {
  const n = parseFloat(css);
  return Number.isFinite(n) ? Math.round(n) : otherwise;
};

export function readLive(element: Element | null, pseudo?: string): Live {
  if (!element) return NOT_LIVE;
  const css = getComputedStyle(element, pseudo);
  const background = toHex(css.backgroundColor);
  const shadow = css.boxShadow.match(/^(\w+\([^)]*\)).*\binset\b/);
  const hasBorder = parseFloat(css.borderTopWidth) > 0;
  return {
    color: toHex(css.color) ?? NOT_LIVE.color,
    background: background ?? NOT_LIVE.background,
    clear: Math.round((1 - (numbersOf(css.backgroundColor)?.[3] ?? 1)) * 100),
    isBare: !background && css.backgroundImage === 'none',
    edge: shadow || hasBorder ? 'line' : 'none',
    edgeColor: toHex(shadow?.[1] ?? (hasBorder ? css.borderTopColor : '')) ?? NOT_LIVE.edgeColor,
    corner: number(css.borderTopLeftRadius, 0),
    height: number(css.height, NOT_LIVE.height),
    width: number(css.width, 0),
    side: number(css.paddingLeft, 0),
    size: number(css.fontSize, NOT_LIVE.size),
    weight: number(css.fontWeight, NOT_LIVE.weight),
    isItalic: css.fontStyle === 'italic',
    line: number(css.strokeWidth, NOT_LIVE.line),
  };
}
