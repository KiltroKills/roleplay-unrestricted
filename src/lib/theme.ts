import type { CSSProperties } from 'react';
import type { HideableMenuItem, TabId, Theme } from '../types';
import { DEFAULT_FONT, FONTS, fontStack, type FontId } from '../data/fonts';
import { contrast, inkOn, mix } from './color';
import { cleanLooks, fillCss, LOOK_PARTS, lookAttributes, lookVars, menuSurface } from './looks';

export { contrast, inkOn, luminance, mix } from './color';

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

export const DEFAULT_MENU_ORDER: HideableMenuItem[] = ['home', 'chat', 'profile', 'shop', 'settings', 'search'];

/** Names the first version saved, before the fonts had a list of their own. */
const RENAMED_FONTS: Record<string, FontId> = { serif: 'merriweather', mono: 'geist-mono' };

const BLACK = '#000000';
const HEX = /^#[0-9a-f]{6}$/;

/* ---------- Colours in use ---------- */

/** A picked text colour is worn as it is. Without one, words follow the surface they are on. */
export function textOn(surface: string, theme: Theme): string {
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
  const menu = menuSurface(theme.looks?.menu, c.menu) ?? c.menu;
  return [c.background, menu, c.cards].some((surface) => textOn(surface, unpicked) !== c.text);
}

/* ---------- Applying it ---------- */

export function getMenuOrder(theme: Theme): HideableMenuItem[] {
  return theme.menuOrder ?? DEFAULT_MENU_ORDER;
}

const isPage = (id: HideableMenuItem): id is TabId => id !== 'search';

/** The menu's pages, before and after the search box. */
export function getMenuPages(theme: Theme): { above: TabId[]; below: TabId[] } {
  const shown = getMenuOrder(theme).filter((id) => !isMenuItemHidden(theme, id));
  const at = shown.indexOf('search');
  return at < 0
    ? { above: shown.filter(isPage), below: [] }
    : { above: shown.slice(0, at).filter(isPage), below: shown.slice(at).filter(isPage) };
}

/** The pages in the visitor's own order. Nothing until one of them is moved. */
export function getOwnPageOrder(theme: Theme): TabId[] | undefined {
  const usual = DEFAULT_MENU_ORDER.filter(isPage);
  const pages = theme.menuOrder?.filter(isPage);
  return pages?.some((id, i) => id !== usual[i]) ? pages : undefined;
}

export function isMenuItemHidden(theme: Theme, id: TabId | 'search'): boolean {
  return !!theme.hiddenMenu?.includes(id);
}

/**
 * Custom properties for the app shell. Tokens the theme leaves alone are not
 * set. `moves` is false where the visitor wants things to stay still.
 */
export function themeStyle(theme: Theme, moves = true): CSSProperties {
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

  if (theme.looks) {
    const c = resolveColors(theme);
    Object.assign(vars, lookVars(theme.looks, c, moves));
    // Words on the menu follow what the menu is covered with.
    const surface = menuSurface(theme.looks.menu, c.menu);
    if (surface && fillCss(theme.looks.menu?.fill, false)) {
      const onMenu = textOn(surface, theme);
      vars['--menu-text'] = onMenu;
      vars['--menu-muted'] = mix(surface, onMenu, 0.74);
      vars['--sidebar-bg'] = c.menu;
    }
  }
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
    ...lookAttributes(theme.looks),
    'data-wallpaper': theme.backgroundImage || theme.looks?.background?.fill ? 'set' : undefined,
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
  colours: ['background', 'backgroundImage', 'menu', 'cards', 'text', 'buttons', 'looks'],
  layout: ['tileSize', 'tileCorners', 'tileSpacing', 'menuWidth', 'menuSide'],
  text: ['textSize', 'tileNameSize', 'font', 'boldText', 'hideTileNames'],
  menu: ['menuOrder', 'hiddenMenu'],
};

/** How many things differ from the app's own look, in one section or in all. */
export function countChanges(theme: Theme, section?: ThemeSection): number {
  const keys = section ? SECTION_KEYS[section] : Object.values(SECTION_KEYS).flat();
  return keys.reduce((sum, key) => {
    if (key === 'hiddenMenu') return sum + (theme.hiddenMenu?.length ?? 0);
    // A part with its own colour is counted already.
    if (key === 'looks') {
      return (
        sum +
        LOOK_PARTS.filter(
          (part) =>
            theme.looks?.[part] && !theme[part] && !(part === 'background' && theme.backgroundImage),
        ).length
      );
    }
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

/**
 * Drops anything unknown or out of range, and anything equal to the app's own look.
 * `isShared` is for what all pages have in common. Colours follow a page's background
 * and each page has another one, so a picked colour is kept whatever it matches.
 */
export function cleanTheme(input: unknown, isShared = false): Theme {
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
  const looks = cleanLooks(raw.looks);
  if (looks) out.looks = looks;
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
    if (isShared || (key === 'text' && isTextNeeded(out))) continue;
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
    const known = raw.menuOrder.filter((id, i, all): id is HideableMenuItem =>
      DEFAULT_MENU_ORDER.includes(id) && all.indexOf(id) === i,
    );
    const order = [...known, ...DEFAULT_MENU_ORDER.filter((id) => !known.includes(id))];
    if (order.some((id, i) => id !== DEFAULT_MENU_ORDER[i])) out.menuOrder = order;
  }
  if (Array.isArray(raw.hiddenMenu)) {
    const list = raw.hiddenMenu;
    const hidden = DEFAULT_MENU_ORDER.filter((id) => list.includes(id));
    if (hidden.length > 0) out.hiddenMenu = hidden;
  }
  return out;
}
