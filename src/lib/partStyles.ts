import type { ChatBit, LookPart, Theme } from '../types';
import { fontStack } from '../data/fonts';
import { inkOn, luminance, mix } from './color';
import { CHAT_PARTS, fillCss, gradientCss, levelOf, optionOf, toneOf } from './looks';
import { resolveColors, textOn } from './theme';

/**
 * The stylesheet for the names and for the parts of a chat. A part only gets a
 * rule once it is touched, and the rule names that part's own elements, so
 * nothing else can change with it.
 */

type Style = Record<string, string>;

/** The elements a part paints and nothing else does. */
const WHERE = {
  names: '.tile-name, .ch-name, .pf-cell .nm, .dr-row .nm, .dr-chat .tt, .cl-tt, .m .who, .char-card .nm, .pick-tile .nm, .qs-card .nm',
  theirs: '.m:not(.me) .bubble, .m:not(.me) .media',
  yours: '.m.me .bubble',
  composer: '.cbox',
} as const satisfies Partial<Record<LookPart, string>>;

/** `#_` is on no element. It lifts the rule above the app's own styles for the same box. */
const rule = (where: string, style: Style, state = '') =>
  Object.keys(style).length === 0
    ? ''
    : `.app-shell :is(${where}, #_):not(.default-look, .default-look *)${state}{${Object.entries(style)
        .map(([name, value]) => `${name}:${value}`)
        .join(';')}}\n`;

const fade = (color: string, clear: number) =>
  clear > 0 ? `color-mix(in srgb, ${color} ${Math.round((1 - clear) * 100)}%, transparent)` : color;

/** Light enough to be seen shining on a dark page. */
const lit = (color: string) => (luminance(color) < 0.16 ? mix(color, '#ffffff', 0.4) : color);

/** The colours words and lines take on a surface. */
const inkStyle = (surface: string, ink: string): Style => ({
  color: ink,
  '--text': ink,
  '--muted': mix(surface, ink, 0.66),
  '--fill': fade(ink, 0.92),
  '--fill-hover': fade(ink, 0.87),
  '--line': fade(ink, 0.9),
});

/* ---------- The boxes of a chat ---------- */

function boxStyle(theme: Theme, part: LookPart, moves: boolean): Style {
  const look = theme.looks?.[part];
  const colors = resolveColors(theme);
  const color = colors[part];
  const level = (id: string) => levelOf(part, look, id);
  const fill = look?.fill;
  const paint = fillCss(fill, moves, level('speed'));
  const hasPicture = !!paint && fill?.kind !== 'gradient';
  const clear = hasPicture ? 0 : level('clear') / 100;
  const style: Style = {};

  let surface = color;
  if (paint && fill) {
    if (fill.kind === 'gradient') {
      surface = toneOf(fill);
      style.background = gradientCss({ ...fill, stops: fill.stops.map(([c, at]) => [fade(c, clear), at]) });
    } else {
      const dim = level('dim') / 100;
      const veil = fade(color, 1 - dim);
      surface = mix(toneOf(fill), color, dim);
      style.background = `linear-gradient(${veil}, ${veil}), ${paint} center / cover no-repeat, ${color}`;
    }
  } else if (theme[part] || clear > 0) {
    style.background = fade(color, clear);
  }
  if (clear > 0) {
    surface = mix(surface, colors.background, clear);
    if (level('blur') > 0) style['backdrop-filter'] = `blur(${level('blur')}px)`;
  }

  // A picked text colour goes everywhere, except where a box was given a colour of its own.
  const ink = look?.ink ?? (theme[part] || paint ? inkOn(surface) : textOn(surface, theme));
  if (style.background || look?.ink) Object.assign(style, inkStyle(surface, ink));

  const edge = optionOf(part, look, 'edge');
  if (edge !== 'none') {
    const size = level('weight');
    const rim = look?.rim ?? (edge === 'glow' ? lit(surface) : ink);
    if (edge === 'line') style['box-shadow'] = `inset 0 0 0 ${size}px ${rim}`;
    if (edge === 'shadow') style['box-shadow'] = `0 ${size}px ${size * 3}px rgb(0 0 0 / 0.6)`;
    if (edge === 'glow') style['box-shadow'] = `0 0 ${size * 4}px ${rim}`;
    style['border-color'] = 'transparent';
  }
  if (look?.levels?.corners !== undefined) {
    style['border-radius'] = `${level('corners')}px`;
    if (optionOf(part, look, 'tail') === 'on') {
      style[part === 'yours' ? 'border-bottom-right-radius' : 'border-top-left-radius'] = '2px';
    }
  }
  return style;
}

/* ---------- Names ---------- */

/** Words without a colour of their own have the one of wherever they are, and so does their outline. */
export function effectStyle(effect: string, strength: number, tone: string, hasOwnColor: boolean): Style {
  const dark = mix(tone, '#000000', 0.55);
  switch (effect) {
    case 'shadow':
      return { filter: `drop-shadow(${5 * strength}px ${5 * strength}px 0 rgb(0 0 0 / 0.8))` };
    case 'glow':
      return { filter: `drop-shadow(0 0 ${3 + 14 * strength}px ${tone})` };
    case 'raised':
      return {
        filter: `drop-shadow(0 ${1 + 2 * strength}px 0 ${dark}) drop-shadow(0 ${4 * strength}px 3px rgb(0 0 0 / 0.6))`,
      };
    case 'pressed':
      return {
        filter: `drop-shadow(0 ${-2 * strength}px 0 rgb(0 0 0 / 0.85)) drop-shadow(0 ${2 * strength}px 0 rgb(255 255 255 / 0.45))`,
      };
    case 'outline':
      return {
        '-webkit-text-fill-color': 'transparent',
        '-webkit-text-stroke': `${0.015 + 0.05 * strength}em ${hasOwnColor ? tone : 'currentColor'}`,
        'text-shadow': 'none',
      };
    default:
      return {};
  }
}

const WEIGHTS: Record<string, string> = { light: '300', medium: '500', bold: '700' };

/** How names are written. Also draws their sample under Customize. */
export function namesStyle(theme: Theme, moves: boolean): Style {
  const look = theme.looks?.names;
  const fill = look?.fill;
  const paint = fillCss(fill, moves, levelOf('names', look, 'speed'));
  const effect = optionOf('names', look, 'effect');
  const color = resolveColors(theme).names;
  const style: Style = {};

  if (paint) {
    Object.assign(style, {
      background: `${paint} center / cover`,
      'background-clip': 'text',
      '-webkit-text-fill-color': 'transparent',
      'text-shadow': 'none',
    });
  } else if (theme.names) {
    // The text's own gradient and effect reach the names too, so they are taken off here.
    Object.assign(style, { color, '-webkit-text-fill-color': color, '-webkit-text-stroke': '0', filter: 'none' });
  }
  const tone = lit(paint && fill ? toneOf(fill) : color);
  Object.assign(style, effectStyle(effect, levelOf('names', look, 'strength') / 100, tone, !!paint || !!theme.names));
  // The paint and the effect end where the words do.
  if (paint || effect !== 'none') Object.assign(style, { width: 'fit-content', 'max-width': '100%' });

  if (look?.font) style['font-family'] = fontStack(look.font);
  const weight = WEIGHTS[optionOf('names', look, 'weight')];
  if (weight) style['font-weight'] = weight;
  const form = optionOf('names', look, 'form');
  if (form === 'italic') style['font-style'] = 'italic';
  if (form === 'capitals') style['text-transform'] = 'uppercase';
  const spacing = levelOf('names', look, 'spacing');
  if (spacing !== 0) style['letter-spacing'] = `${spacing / 100}em`;
  return style;
}

/** Names that lie over a photo bring a shade of their own, which stays behind painted words. */
const OVER_PHOTO = '.pf-cell .nm, .char-card .nm, .pick-tile .nm, .qs-card .nm';
const SHADE = 'linear-gradient(rgb(0 0 0 / 0), var(--name-shade, rgb(0 0 0 / 0.7)))';

function namesRules(theme: Theme, moves: boolean): string {
  const style = namesStyle(theme, moves);
  let css = rule(WHERE.names, style);
  if (style['background-clip']) {
    const paint = fillCss(theme.looks?.names?.fill, moves, levelOf('names', theme.looks?.names, 'speed'));
    // The second one only counts for more than the rule above it.
    css += rule(`${OVER_PHOTO}, #_ #_`, {
      'background-image': `${paint}, ${SHADE}`,
      'background-clip': 'text, border-box',
      width: 'auto',
    });
  } else if (theme.names && theme.looks?.text?.fill) {
    css += rule(WHERE.names, { background: 'none' }) + rule(`${OVER_PHOTO}, #_ #_`, { background: SHADE });
  }
  return css;
}

/* ---------- The theme ---------- */

/** What lies on a picked menu takes a shade of it, unless the cards have a colour for it. */
function menuRules(theme: Theme): string {
  if (!theme.menu || theme.cards) return '';
  const { menu } = resolveColors(theme);
  const surface = mix(menu, inkOn(menu), 0.12);
  const ink = textOn(surface, theme);
  return (
    rule('.sidebar', { '--surface': surface }) +
    rule('.sidebar :is(.dr-search, .dr-row.on, .dr-chat.active)', { '--text': ink, '--muted': mix(surface, ink, 0.66) })
  );
}

const CHAT_BIT_WHERE: Record<ChatBit, string> = {
  faces: '.m .av',
  edit: '.ch-act-btn:not(.ch-behavior, .ch-memories, .ch-reset)',
  behavior: '.ch-behavior',
  memories: '.ch-memories',
  reset: '.ch-reset',
};

function chatSizes({ messageSize, messageWidth, messageGap, faceSize, faceShape, hiddenChat }: Theme): string {
  let css = '';
  if (messageSize !== undefined) css += rule('.bubble', { 'font-size': `${messageSize}px`, 'line-height': '1.48' });
  if (messageWidth !== undefined) css += rule('.m .col', { 'max-width': `${messageWidth}%` });
  if (messageGap !== undefined) css += rule('.m + .m', { 'margin-top': `${messageGap}px` });
  if (faceSize !== undefined) css += rule('.m .av', { width: `${faceSize}px`, height: `${faceSize}px` });
  if (faceShape) css += rule('.m .av', { 'border-radius': faceShape === 'soft' ? '25%' : '0' });
  for (const bit of hiddenChat ?? []) css += rule(CHAT_BIT_WHERE[bit], { display: 'none' });
  return css;
}

/** `chat` is the look in the open chat, whose boxes stand on its own background. */
export function themeCss(theme: Theme, moves: boolean, chat: Theme): string {
  let css = menuRules(theme) + chatSizes(theme);
  if (theme.names || theme.looks?.names) css += namesRules(theme, moves);
  for (const part of CHAT_PARTS) {
    if (!theme[part] && !theme.looks?.[part]) continue;
    const where = WHERE[part as keyof typeof WHERE];
    const style = boxStyle(chat, part, moves);
    css += rule(where, style);
    // An edge takes the place of the line that shows where the cursor is.
    if (part === 'composer' && style['box-shadow']) {
      css += rule(where, { outline: '2px solid var(--text)', 'outline-offset': '1px' }, ':focus-within');
    }
  }
  return css;
}
