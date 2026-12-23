import type { CSSProperties } from 'react';
import type { HideableMenuItem, TabId, Theme } from '../types';
import { DEFAULT_FONT, FONTS, fontStack, type FontId } from '../data/fonts';

export type ColorKey = 'background' | 'menu' | 'cards' | 'text' | 'buttons';
export type SizeKey =
  | 'tileSize'
  | 'tileCorners'
  | 'tileSpacing'
  | 'menuWidth'
  | 'textSize'
  | 'tileNameSize';

export const COLOR_KEYS: ColorKey[] = ['background', 'menu', 'cards', 'text', 'buttons'];

export const SIZE_RANGE: Record<SizeKey, { min: number; max: number }> = {
  tileSize: { min: 80, max: 360 },
  tileCorners: { min: 0, max: 80 },
  tileSpacing: { min: 0, max: 80 },
  menuWidth: { min: 180, max: 300 },
  textSize: { min: 13, max: 21 },
  tileNameSize: { min: 11, max: 32 },
};

export const DEFAULT_MENU_ORDER: TabId[] = ['home', 'chat', 'profile', 'shop', 'settings'];
export const HIDEABLE: HideableMenuItem[] = [...DEFAULT_MENU_ORDER, 'search'];

/** Names the first version saved, before the fonts had a list of their own. */
const RENAMED_FONTS: Record<string, FontId> = { serif: 'merriweather', mono: 'geist-mono' };

const WHITE = '#ffffff';
const BLACK = '#000000';
const HEX = /^#[0-9a-f]{6}$/;

/* ---------- Colour maths ---------- */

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

/** A picked text colour is worn as it is. Without one, words follow the surface they are on. */
function textOn(surface: string, theme: Theme): string {
  if (theme.text) return theme.text;
  const { text } = resolveColors(theme);
  return contrast(text, surface) >= 3 ? text : inkOn(surface);
}

/** Every colour in use, with the ones the visitor left alone following the background. */
export function resolveColors(theme: Theme): Record<ColorKey, string> {
  const background = theme.background ?? BLACK;
  const ink = inkOn(background);
  return {
    background,
    menu: theme.menu ?? (theme.background ? mix(background, ink, 0.045) : '#0b0c0e'),
    cards: theme.cards ?? (theme.background ? mix(background, ink, 0.1) : '#1a1c20'),
    text: theme.text ?? ink,
    buttons: theme.buttons ?? ink,
  };
}

/** Whether words would turn another colour somewhere if the picked one were dropped. */
function isTextNeeded(theme: Theme): boolean {
  const c = resolveColors(theme);
  const unpicked = { ...theme, text: undefined };
  return [c.background, c.menu, c.cards].some((surface) => textOn(surface, unpicked) !== c.text);
}

/* ---------- Applying it ---------- */

export function getMenuOrder(theme: Theme): TabId[] {
  return theme.menuOrder ?? DEFAULT_MENU_ORDER;
}

export function isMenuItemHidden(theme: Theme, id: TabId | 'search'): boolean {
  return !!theme.hiddenMenu?.includes(id);
}

/** Custom properties for the app shell. Tokens the theme leaves alone are not set. */
export function themeStyle(theme: Theme): CSSProperties {
  const vars: Record<string, string> = {};

  if (COLOR_KEYS.some((k) => theme[k])) {
    const c = resolveColors(theme);
    const onPage = textOn(c.background, theme);
    const onMenu = textOn(c.menu, theme);
    const onCards = textOn(c.cards, theme);
    vars['--bg'] = c.background;
    vars['--sidebar-bg'] = c.menu;
    vars['--surface'] = c.cards;
    vars['--alert-bg'] = mix(c.cards, onCards, 0.08);
    vars['--text'] = onPage;
    vars['--muted'] = mix(c.background, onPage, 0.66);
    vars['--ring'] = mix(c.background, onPage, 0.7);
    vars['--menu-text'] = onMenu;
    vars['--menu-muted'] = mix(c.menu, onMenu, 0.66);
    vars['--card-text'] = onCards;
    vars['--card-muted'] = mix(c.cards, onCards, 0.66);
    vars['--accent'] = c.buttons;
    vars['--on-accent'] = inkOn(c.buttons);
    if (inkOn(c.cards) === BLACK) vars['--danger'] = '#b3261e';
  }

  if (theme.backgroundImage) vars['--wallpaper'] = `url("${theme.backgroundImage}")`;
  if (theme.tileSize !== undefined) vars['--tile-size'] = `${theme.tileSize}px`;
  if (theme.tileCorners !== undefined) vars['--r-tile'] = `${theme.tileCorners}px`;
  if (theme.tileSpacing !== undefined) vars['--tile-gap'] = `${theme.tileSpacing}px`;
  if (theme.menuWidth !== undefined) {
    vars['--sidebar-w'] = `${theme.menuWidth}px`;
    vars['--drawer-w'] = `${theme.menuWidth}px`;
  }
  if (theme.textSize !== undefined) vars['--text-scale'] = String(theme.textSize / 16);
  if (theme.tileNameSize !== undefined) vars['--tile-name'] = `${theme.tileNameSize}px`;
  if (theme.font) {
    vars['--font'] = fontStack(theme.font);
    vars['--name-font'] = fontStack(theme.font);
  }
  if (theme.boldText) vars['--text-weight'] = '600';
  return vars as CSSProperties;
}

/** Switches the stylesheet reads where a custom property alone cannot do it. */
export function themeAttributes(theme: Theme): Record<string, string | undefined> {
  return {
    'data-wallpaper': theme.backgroundImage ? 'set' : undefined,
    'data-tile-size': theme.tileSize !== undefined ? 'set' : undefined,
    'data-tile-gap': theme.tileSpacing !== undefined ? 'set' : undefined,
    'data-name-size': theme.tileNameSize !== undefined ? 'set' : undefined,
    'data-tile-names': theme.hideTileNames ? 'off' : undefined,
    'data-menu-side': theme.menuSide,
  };
}

/* ---------- Taking it back ---------- */

export type ThemeSection = 'colours' | 'layout' | 'text' | 'menu';

const SECTION_KEYS: Record<ThemeSection, (keyof Theme)[]> = {
  colours: ['background', 'backgroundImage', 'menu', 'cards', 'text', 'buttons'],
  layout: ['tileSize', 'tileCorners', 'tileSpacing', 'menuWidth', 'menuSide'],
  text: ['textSize', 'tileNameSize', 'font', 'boldText', 'hideTileNames'],
  menu: ['menuOrder', 'hiddenMenu'],
};

/** How many things differ from the app's own look, in one section or in all. */
export function countChanges(theme: Theme, section?: ThemeSection): number {
  const keys = section ? SECTION_KEYS[section] : Object.values(SECTION_KEYS).flat();
  return keys.reduce((sum, key) => {
    if (key === 'hiddenMenu') return sum + (theme.hiddenMenu?.length ?? 0);
    return sum + (theme[key] !== undefined ? 1 : 0);
  }, 0);
}

/** The theme with one section back to the app's own look. */
export function withoutSection(theme: Theme, section: ThemeSection): Theme {
  const next = { ...theme };
  for (const key of SECTION_KEYS[section]) delete next[key];
  return next;
}

/* ---------- Keeping it valid ---------- */

/** Whether two themes give the app the same look. */
export function isSameTheme(a: Theme, b: Theme): boolean {
  // cleanTheme writes its keys in a fixed order, so the text form can be compared.
  return JSON.stringify(cleanTheme(a)) === JSON.stringify(cleanTheme(b));
}

/** Drops anything unknown or out of range, and anything equal to the app's own look. */
export function cleanTheme(input: unknown): Theme {
  if (!input || typeof input !== 'object') return {};
  const raw = input as Record<string, unknown>;
  const out: Theme = {};

  for (const key of COLOR_KEYS) {
    const value = raw[key];
    if (typeof value === 'string' && HEX.test(value.toLowerCase())) out[key] = value.toLowerCase();
  }
  const image = raw.backgroundImage;
  // It goes into a stylesheet, so nothing that could end the url() early.
  if (typeof image === 'string' && image.startsWith('data:image/jpeg;base64,') && !/["\\\n]/.test(image)) {
    out.backgroundImage = image;
  }
  for (const key of Object.keys(SIZE_RANGE) as SizeKey[]) {
    const value = raw[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      const { min, max } = SIZE_RANGE[key];
      out[key] = Math.min(max, Math.max(min, Math.round(value)));
    }
  }
  // Picking what the app already does is not a change.
  if (out.background === BLACK) delete out.background;
  for (const key of COLOR_KEYS) {
    if (key === 'text' && isTextNeeded(out)) continue;
    if (key !== 'background' && out[key] === resolveColors({ background: out.background })[key]) {
      delete out[key];
    }
  }
  if (out.tileCorners === 12) delete out.tileCorners;
  if (out.textSize === 16) delete out.textSize;
  if (raw.menuSide === 'right') out.menuSide = 'right';
  const fontId = RENAMED_FONTS[String(raw.font)] ?? raw.font;
  const font = FONTS.find((f) => f.id === fontId);
  if (font && font.id !== DEFAULT_FONT) out.font = font.id;
  if (raw.boldText === true) out.boldText = true;
  if (raw.hideTileNames === true) out.hideTileNames = true;

  if (Array.isArray(raw.menuOrder)) {
    const known = raw.menuOrder.filter((id, i, all): id is TabId =>
      DEFAULT_MENU_ORDER.includes(id) && all.indexOf(id) === i,
    );
    const order = [...known, ...DEFAULT_MENU_ORDER.filter((id) => !known.includes(id))];
    if (order.some((id, i) => id !== DEFAULT_MENU_ORDER[i])) out.menuOrder = order;
  }
  if (Array.isArray(raw.hiddenMenu)) {
    const list = raw.hiddenMenu;
    const hidden = HIDEABLE.filter((id) => list.includes(id));
    if (hidden.length > 0) out.hiddenMenu = hidden;
  }
  return out;
}
