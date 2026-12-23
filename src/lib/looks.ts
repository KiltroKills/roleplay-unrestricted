import type { Fill, GradientStop, Look, LookPart, Theme } from '../types';
import { FONTS } from '../data/fonts';
import { average, inkOn, luminance, mix } from './color';
import { findUpload, isLost, pictureOf } from './uploads';

/**
 * What each part can wear on top of its colour: a gradient, an image or a
 * video, and the options in its dropdown. PARTS lists every option once; the
 * dropdown is drawn from it and saved looks are checked against it.
 */
export const LOOK_PARTS: LookPart[] = [
  'background',
  'menu',
  'cards',
  'text',
  'names',
  'buttons',
  'theirs',
  'yours',
  'composer',
];

/** The parts of a chat. Each is a box, and they all take the same options. */
export const CHAT_PARTS: LookPart[] = ['theirs', 'yours', 'composer'];

export interface Choice {
  id: string;
  label: string;
  options: { id: string; label: string }[];
  /** What the app does when nothing is picked. */
  start: string;
  when?: (look: Look) => boolean;
}

export interface Level {
  id: string;
  label: string | ((look: Look) => string);
  min: number;
  max: number;
  start: number;
  /** How the value reads beside the slider. */
  show?: (value: number) => string;
  when?: (look: Look) => boolean;
}

const options = (...labels: string[]) => labels.map((label) => ({ id: label.toLowerCase(), label }));
const isVideo = (look: Look) => look.fill?.kind === 'video';
const hasPicture = (look: Look) => !!look.fill && look.fill.kind !== 'gradient';

const SPEED: Level = {
  id: 'speed',
  label: 'Speed',
  min: 25,
  max: 200,
  start: 100,
  show: (v) => `${v / 100}x`,
  when: isVideo,
};

const styleOf = (look: Look) => look.options?.style ?? 'flat';
const typeOf = (look: Look) => look.options?.type ?? 'flat';
const effectOf = (look: Look) => look.options?.effect ?? 'none';
const edgeOf = (look: Look) => look.options?.edge ?? 'none';

const EFFECT: Choice = {
  id: 'effect',
  label: 'Effect',
  options: options('None', 'Shadow', 'Outline', 'Glow', 'Raised', 'Pressed'),
  start: 'none',
};

const STRENGTH: Level = {
  id: 'strength',
  label: (l) => EFFECT.options.find((o) => o.id === effectOf(l))?.label ?? 'Effect',
  min: 5,
  max: 100,
  start: 50,
  when: (l) => effectOf(l) !== 'none',
};

const EDGE: Choice = { id: 'edge', label: 'Edge', options: options('None', 'Line', 'Shadow', 'Glow'), start: 'none' };

/** One corner of a message stays sharp, pointing at who said it. */
const TAIL: Choice = {
  id: 'tail',
  label: 'Pointed corner',
  options: options('Off', 'On'),
  start: 'off',
  when: (l) => !!l.levels?.corners,
};

/** A box in a chat. */
const box = (...more: Choice[]): { choices: Choice[]; levels: Level[] } => ({
  choices: [EDGE, ...more],
  levels: [
    { id: 'corners', label: 'Corners', min: 0, max: 40, start: 0 },
    {
      id: 'weight',
      label: (l) => (edgeOf(l) === 'line' ? 'Edge width' : 'Edge size'),
      min: 1,
      max: 12,
      start: 2,
      when: (l) => edgeOf(l) !== 'none',
    },
    { id: 'clear', label: 'See-through', min: 0, max: 100, start: 0, when: (l) => !hasPicture(l) },
    { id: 'blur', label: 'Blur behind', min: 0, max: 30, start: 0, when: (l) => !hasPicture(l) && !!l.levels?.clear },
    { id: 'dim', label: 'Dim', min: 0, max: 100, start: 0, when: hasPicture },
    SPEED,
  ],
});

export const PARTS: Record<LookPart, { choices: Choice[]; levels: Level[] }> = {
  background: {
    choices: [
      { id: 'fit', label: 'Fit', options: options('Fill', 'Fit', 'Tile'), start: 'fill', when: hasPicture },
    ],
    levels: [
      { id: 'dim', label: 'Dim', min: 0, max: 100, start: 0, when: (l) => !!l.fill },
      { id: 'blur', label: 'Blur', min: 0, max: 40, start: 0, when: (l) => !!l.fill },
      SPEED,
    ],
  },
  menu: {
    choices: [
      { id: 'edge', label: 'Edge', options: options('None', 'Line', 'Shadow', 'Glow'), start: 'line' },
      { id: 'mark', label: 'Open page', options: options('Fill', 'Bar', 'Outline', 'Glow'), start: 'fill' },
    ],
    levels: [
      { id: 'dim', label: 'Dim', min: 0, max: 100, start: 0, when: (l) => !!l.fill },
      { id: 'scale', label: 'Scale', min: 100, max: 300, start: 100, when: (l) => l.fill?.kind === 'image' },
      SPEED,
      { id: 'clear', label: 'See-through', min: 0, max: 90, start: 0 },
    ],
  },
  cards: {
    choices: [
      {
        id: 'style',
        label: 'Style',
        options: options('Flat', 'Outline', 'Raised', 'Glass', 'Frame', 'Print'),
        start: 'flat',
      },
      { id: 'hover', label: 'On hover', options: options('Still', 'Zoom', 'Tilt', 'Glow'), start: 'still' },
    ],
    levels: [
      {
        id: 'frame',
        label: (l) => (styleOf(l) === 'raised' ? 'Height' : styleOf(l) === 'outline' ? 'Width' : 'Frame'),
        min: 2,
        max: 24,
        start: 8,
        when: (l) => ['outline', 'raised', 'frame'].includes(styleOf(l)),
      },
      { id: 'shine', label: 'Shine', min: 0, max: 100, start: 40, when: (l) => styleOf(l) === 'glass' },
      // Off at first, so a frame shows its fill just as it was picked.
      { id: 'gleam', label: 'Shine', min: 0, max: 100, start: 0, when: (l) => styleOf(l) === 'frame' },
      { id: 'grain', label: 'Grain', min: 0, max: 100, start: 0 },
      SPEED,
    ],
  },
  text: {
    choices: [
      EFFECT,
      {
        id: 'on',
        label: 'Use on',
        options: [
          { id: 'all', label: 'All text' },
          { id: 'titles', label: 'Titles' },
        ],
        start: 'all',
        when: (l) => !!l.fill || effectOf(l) !== 'none',
      },
    ],
    levels: [STRENGTH, SPEED],
  },
  names: {
    choices: [
      EFFECT,
      { id: 'weight', label: 'Weight', options: options('Auto', 'Light', 'Medium', 'Bold'), start: 'auto' },
      { id: 'form', label: 'Style', options: options('Normal', 'Italic', 'Capitals'), start: 'normal' },
    ],
    levels: [STRENGTH, { id: 'spacing', label: 'Letter spacing', min: -5, max: 30, start: 0 }, SPEED],
  },
  buttons: {
    choices: [
      {
        id: 'type',
        label: 'Type',
        options: options('Flat', 'Outline', 'Glass', 'Gloss', '3D', 'Neon', 'Pressed', 'Sticker'),
        start: 'flat',
      },
      { id: 'shape', label: 'Shape', options: options('Square', 'Soft', 'Pill'), start: 'square' },
      {
        id: 'press',
        label: 'On press',
        options: options('Fade', 'Sink', 'Shrink', 'Glow', 'Ripple'),
        start: 'fade',
      },
    ],
    levels: [
      { id: 'shine', label: 'Shine', min: 0, max: 100, start: 60, when: (l) => ['glass', 'gloss', '3d'].includes(typeOf(l)) },
      {
        id: 'depth',
        label: (l) =>
          ['outline', 'sticker'].includes(typeOf(l)) ? 'Width' : typeOf(l) === 'neon' ? 'Glow' : 'Depth',
        min: 5,
        max: 100,
        start: 40,
        when: (l) => !['flat', 'glass'].includes(typeOf(l)),
      },
      SPEED,
    ],
  },
  theirs: box(TAIL),
  yours: box(TAIL),
  composer: box(),
};

/* ---------- Reading a look ---------- */

export function optionOf(part: LookPart, look: Look | undefined, id: string): string {
  // A video cannot be tiled, so what was picked for an image fills instead.
  if (part === 'background' && id === 'fit' && look?.fill?.kind === 'video' && look.options?.fit === 'tile') return 'fill';
  return look?.options?.[id] ?? PARTS[part].choices.find((c) => c.id === id)?.start ?? '';
}

export function levelOf(part: LookPart, look: Look | undefined, id: string): number {
  return look?.levels?.[id] ?? PARTS[part].levels.find((l) => l.id === id)?.start ?? 0;
}

export const toneOf = (fill: Fill) => (fill.kind === 'gradient' ? average(fill.stops.map(([c]) => c)) : fill.tone);

export function gradientCss({ stops, angle }: { stops: GradientStop[]; angle: number }): string {
  const sorted = [...stops].sort((a, b) => a[1] - b[1]);
  return `linear-gradient(${angle}deg, ${sorted.map(([c, at]) => `${c} ${at}%`).join(', ')})`;
}

/** A gradient to start from, made of the part's own colour. */
export function firstGradient(color: string): Fill {
  const end = luminance(color) > 0.4 ? mix(color, '#000000', 0.55) : mix(color, '#ffffff', 0.45);
  return { kind: 'gradient', stops: [[color, 0], [end, 100]], angle: 135 };
}

/** The fill as a CSS image. Null when its upload is no longer on this device. */
export function fillCss(fill: Fill | undefined, moves: boolean, speed = 100): string | null {
  if (!fill) return null;
  if (fill.kind === 'gradient') return gradientCss(fill);
  const upload = findUpload(fill);
  return upload ? `url("${pictureOf(upload, moves, speed / 100)}")` : null;
}

/** The menu's colour with its cover laid over it, for picking a text colour. */
export function menuSurface(look: Look | undefined, color: string): string | null {
  if (!look?.fill) return null;
  return mix(toneOf(look.fill), color, levelOf('menu', look, 'dim') / 100);
}

/** Whether a gradient, image or video is over the colour of a part, which is then out of sight. */
export const isCovered = ({ backgroundImage, looks }: Theme, part: LookPart = 'background'): boolean => {
  const fill = looks?.[part]?.fill;
  return (part === 'background' && !!backgroundImage) || (!!fill && !isLost(fill));
};

/**
 * The look as it shows. A colour that is covered is only kept to go back to: nothing
 * follows it, and what is around the picture has the colours of the app.
 */
export function asShown(look: Theme, app: Theme = {}): Theme {
  const covered = LOOK_PARTS.filter((part) => isCovered(look, part));
  if (covered.length === 0) return look;
  const shown = { ...look };
  for (const part of covered) shown[part] = undefined;
  if (covered.includes('background') && !isCovered(app)) shown.background = app.background;
  return shown;
}

/** What words right on the picture are read against. Null for one whose colour nobody has measured. */
export function pictureTone(look: Look | undefined, under: string): string | null {
  return look?.fill ? mix(toneOf(look.fill), under, levelOf('background', look, 'dim') / 100) : null;
}

export interface Cover {
  css: string;
  video?: string;
  speed: number;
}

/** A part's fill for a layer of its own, where a real video can play. */
export function coverOf(part: LookPart, look: Look | undefined, moves: boolean): Cover | null {
  const css = fillCss(look?.fill, false);
  if (!css) return null;
  const video = moves && look?.fill?.kind === 'video' ? findUpload(look.fill)?.video : undefined;
  return { css, video, speed: levelOf(part, look, 'speed') / 100 };
}

/* ---------- Wearing it ---------- */

type Looks = NonNullable<Theme['looks']>;

export function lookVars(looks: Looks, colors: Record<LookPart, string>, moves: boolean): Record<string, string> {
  const vars: Record<string, string> = {};
  const paintOf = (part: LookPart) => fillCss(looks[part]?.fill, moves, levelOf(part, looks[part], 'speed'));

  const { cards, text, buttons } = looks;
  if (cards) {
    const paint = paintOf('cards');
    const isPrint = optionOf('cards', cards, 'style') === 'print';
    const tone = paint && cards.fill ? toneOf(cards.fill) : colors.cards;
    const paper = paint ? tone : '#f3f1ec';
    vars['--card-paint'] = paint ?? (isPrint ? 'linear-gradient(#f3f1ec, #f3f1ec)' : 'none');
    vars['--card-edge'] = mix(tone, inkOn(tone), paint ? 0.18 : 0.42);
    vars['--card-ink'] = inkOn(paper);
    vars['--card-frame'] = `${levelOf('cards', cards, 'frame')}px`;
    vars['--card-shine'] = String(levelOf('cards', cards, 'shine') / 100);
    vars['--card-gleam'] = String(levelOf('cards', cards, 'gleam') / 100);
    vars['--card-grain'] = String(levelOf('cards', cards, 'grain') / 100);
  }
  if (text) {
    const paint = paintOf('text');
    if (paint) vars['--text-paint'] = paint;
    const tone = paint && text.fill ? toneOf(text.fill) : colors.text;
    vars['--text-tone'] = luminance(tone) < 0.16 ? mix(tone, '#ffffff', 0.4) : tone;
    vars['--text-strength'] = String(levelOf('text', text, 'strength') / 100);
  }
  if (buttons) {
    const paint = paintOf('buttons');
    const tone = paint && buttons.fill ? toneOf(buttons.fill) : colors.buttons;
    const ink = inkOn(tone);
    vars['--btn-paint'] = paint ?? `linear-gradient(${tone}, ${tone})`;
    vars['--btn-ink'] = ink;
    // Glass with no fill of its own shows the page behind it.
    const pane = `color-mix(in srgb, ${tone} 30%, transparent)`;
    vars['--btn-pane'] = paint ?? `linear-gradient(${pane}, ${pane})`;
    const page = looks.background?.fill && isCovered({ looks }) ? toneOf(looks.background.fill) : colors.background;
    const sheen = 0.06 + (levelOf('buttons', buttons, 'shine') / 100) * 0.23;
    vars['--btn-pane-ink'] = inkOn(mix(paint ? tone : mix(page, tone, 0.3), '#ffffff', sheen));
    vars['--btn-edge'] = mix(tone, '#000000', 0.5);
    let glow = tone;
    for (let i = 0; i < 12 && luminance(glow) < 0.25; i++) glow = mix(glow, '#ffffff', 0.12);
    vars['--btn-glow'] = glow;
    vars['--btn-shine'] = String(levelOf('buttons', buttons, 'shine') / 100);
    vars['--btn-depth'] = String(levelOf('buttons', buttons, 'depth') / 100);
  }
  return vars;
}

/** Switches for the stylesheet. Each is left out while the part is untouched. */
export function lookAttributes(looks: Theme['looks']): Record<string, string | undefined> {
  if (!looks) return {};
  const { menu, cards, text, buttons } = looks;
  const effect = optionOf('text', text, 'effect');
  const isFilled = !!text && !!fillCss(text.fill, false);
  return {
    'data-menu-cover': menu && (fillCss(menu.fill, false) || menu.levels?.clear) ? 'set' : undefined,
    'data-menu-edge': menu && optionOf('menu', menu, 'edge'),
    'data-menu-mark': menu && optionOf('menu', menu, 'mark'),
    'data-card': cards && optionOf('cards', cards, 'style'),
    'data-card-hover': cards && optionOf('cards', cards, 'hover'),
    'data-text-on': isFilled || effect !== 'none' ? optionOf('text', text, 'on') : undefined,
    'data-text-fill': isFilled ? 'set' : undefined,
    'data-text-fx': effect !== 'none' ? effect : undefined,
    'data-btn': buttons && optionOf('buttons', buttons, 'type'),
    'data-btn-shape': buttons && optionOf('buttons', buttons, 'shape'),
    'data-btn-press': buttons && optionOf('buttons', buttons, 'press'),
  };
}

/* ---------- Keeping it valid ---------- */

const HEX = /^#[0-9a-f]{6}$/;
export const MAX_STOPS = 6;

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object';
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const within = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));

export function cleanFill(raw: unknown): Fill | undefined {
  if (!isRecord(raw)) return undefined;
  if (raw.kind === 'gradient') {
    const stops = (Array.isArray(raw.stops) ? raw.stops : [])
      .filter((s): s is GradientStop => Array.isArray(s) && HEX.test(String(s[0])) && isNumber(s[1]))
      .slice(0, MAX_STOPS)
      .map(([color, at]): GradientStop => [color, within(at, 0, 100)]);
    if (stops.length < 2) return undefined;
    return { kind: 'gradient', stops, angle: isNumber(raw.angle) ? within(raw.angle, 0, 360) : 135 };
  }
  if (raw.kind !== 'image' && raw.kind !== 'video') return undefined;
  if (typeof raw.id !== 'string' || !/^[a-z0-9]{1,40}$/.test(raw.id)) return undefined;
  return { kind: raw.kind, id: raw.id, tone: HEX.test(String(raw.tone)) ? String(raw.tone) : '#808080' };
}

/** Drops anything unknown, and anything equal to what the app does already. */
export function cleanLooks(raw: unknown): Theme['looks'] {
  if (!isRecord(raw)) return undefined;
  const looks: Looks = {};
  for (const part of LOOK_PARTS) {
    const from = raw[part];
    if (!isRecord(from)) continue;
    const look: Look = {};
    const fill = cleanFill(from.fill);
    if (fill) look.fill = fill;
    if (HEX.test(String(from.ink))) look.ink = String(from.ink);
    if (HEX.test(String(from.rim))) look.rim = String(from.rim);
    const font = FONTS.find((f) => f.id === from.font);
    if (font) look.font = font.id;
    const picked = isRecord(from.options) ? from.options : {};
    const values = isRecord(from.levels) ? from.levels : {};
    for (const choice of PARTS[part].choices) {
      const id = picked[choice.id];
      if (id === choice.start || !choice.options.some((o) => o.id === id)) continue;
      look.options = { ...look.options, [choice.id]: String(id) };
    }
    for (const level of PARTS[part].levels) {
      const value = values[level.id];
      if (!isNumber(value) || value === level.start) continue;
      look.levels = { ...look.levels, [level.id]: within(value, level.min, level.max) };
    }
    if (Object.keys(look).length > 0) looks[part] = look;
  }
  return Object.keys(looks).length > 0 ? looks : undefined;
}

/**
 * Names used to be where the text's gradient and effect went first. They have a
 * row of their own now, so a look saved before that moves over to it.
 */
export function withNamesApart(raw: unknown): unknown {
  if (!isRecord(raw) || !isRecord(raw.looks) || !isRecord(raw.looks.text) || raw.looks.names) return raw;
  const { text, ...looks } = raw.looks;
  const { fill, options: picked, levels } = text as Look;
  const isWorn = !!fill || (picked?.effect ?? 'none') !== 'none';
  if (!isWorn || (picked?.on ?? 'names') !== 'names') return raw;
  return { ...raw, looks: { ...looks, names: { fill, options: { effect: picked?.effect ?? 'none' }, levels } } };
}

/** The theme with one part's fill taken off. Its options stay. */
export function withoutFill(theme: Theme, part: LookPart): Theme {
  const look = theme.looks?.[part];
  if (!look?.fill) return theme;
  return { ...theme, looks: { ...theme.looks, [part]: { ...look, fill: undefined } } };
}
