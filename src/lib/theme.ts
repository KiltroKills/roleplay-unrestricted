import type { CSSProperties } from 'react';
import type { ChatBit, HideableMenuItem, LookPart, SavedLook, TabId, Theme } from '../types';
import { DEFAULT_FONT, FONTS, fontStack, type FontId } from '../data/fonts';
import { contrast, inkOn, mix } from './color';
import { CHAT_PARTS, cleanLooks, fillCss, LOOK_PARTS, lookAttributes, lookVars, menuSurface } from './looks';
import { chatPageLook, cleanOwn, countOwn } from './own';

export { contrast, inkOn, luminance, mix } from './color';

export type SizeKey =
  | 'tileSize'
  | 'tileCorners'
  | 'tileSpacing'
  | 'menuWidth'
  | 'textSize'
  | 'tileNameSize'
  | 'messageSize'
  | 'messageWidth'
  | 'messageGap'
  | 'faceSize';

/** The colours the rest of the app is worked out from. */
const BASE_COLORS = ['background', 'menu', 'cards', 'text', 'buttons'] as const;

export const SIZE_RANGE: Record<SizeKey, { min: number; max: number }> = {
  tileSize: { min: 80, max: 360 },
  tileCorners: { min: 0, max: 80 },
  tileSpacing: { min: 0, max: 80 },
  menuWidth: { min: 180, max: 300 },
  textSize: { min: 13, max: 21 },
  tileNameSize: { min: 11, max: 32 },
  messageSize: { min: 12, max: 26 },
  messageWidth: { min: 30, max: 100 },
  messageGap: { min: 0, max: 48 },
  faceSize: { min: 16, max: 72 },
};

/** Where the app starts, for the sizes that do not depend on the screen. */
export const START_SIZE = {
  tileCorners: 12,
  textSize: 16,
  messageSize: 16,
  messageWidth: 76,
  messageGap: 12,
  faceSize: 28,
} satisfies Partial<Record<SizeKey, number>>;

const CHAT_BITS: ChatBit[] = ['faces', 'edit'];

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
export function resolveColors(theme: Theme): Record<LookPart, string> {
  const background = theme.background ?? BLACK;
  const ink = inkOn(background);
  const cards = theme.cards ?? (theme.background ? mix(background, ink, 0.1) : '#1a1c20');
  const text = theme.text ?? ink;
  const buttons = theme.buttons ?? ink;
  return {
    background,
    menu: theme.menu ?? (theme.background ? mix(background, ink, 0.045) : '#0b0c0e'),
    cards,
    text,
    buttons,
    names: theme.names ?? text,
    // A chat looks like the rest of the app until its own rows are used.
    theirs: theme.theirs ?? cards,
    yours: theme.yours ?? buttons,
    composer: theme.composer ?? cards,
    chatTop: theme.chatTop ?? background,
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

/** A frame around cards needs the stylesheet's room for one, which plain cards do not have. */
function wornLooks({ looks, own }: Theme): Theme['looks'] {
  const hasFrame = Object.entries(own ?? {}).some(([key, look]) => look.frame && /^(card|character-card)\|/.test(key));
  return hasFrame && !looks?.cards ? { ...looks, cards: {} } : looks;
}

/** The Customize button can be hidden while Settings, where it is too, is in the menu. */
export const isCustomizeKept = (theme: Theme) => isMenuItemHidden(theme, 'settings');

/**
 * Custom properties for the app shell. Tokens the theme leaves alone are not
 * set. `moves` is false where the visitor wants things to stay still.
 */
export function themeStyle(theme: Theme, moves = true): CSSProperties {
  const vars: Record<string, string> = {};

  if (BASE_COLORS.some((k) => theme[k])) {
    const c = resolveColors(theme);
    const onMenu = textOn(c.menu, theme);
    vars['--sidebar-bg'] = c.menu;
    vars['--menu-text'] = onMenu;
    vars['--menu-muted'] = mix(c.menu, onMenu, 0.66);
    // The drawer on phones wears the page's colour until the menu has its own.
    if (theme.menu) vars['--drawer-bg'] = c.menu;
  }

  if (BASE_COLORS.some((k) => k !== 'menu' && theme[k])) {
    const c = resolveColors(theme);
    const onPage = textOn(c.background, theme);
    const onCards = textOn(c.cards, theme);
    vars['--bg'] = c.background;
    vars['--surface'] = c.cards;
    vars['--alert-bg'] = mix(c.cards, onCards, 0.08);
    vars['--text'] = onPage;
    vars['--muted'] = mix(c.background, onPage, 0.66);
    vars['--ring'] = mix(c.background, onPage, 0.7);
    vars['--card-text'] = onCards;
    vars['--card-muted'] = mix(c.cards, onCards, 0.66);
    vars['--accent'] = c.buttons;
    vars['--on-accent'] = inkOn(c.buttons);
    if (inkOn(c.cards) === BLACK) vars['--danger'] = '#b3261e';
  }

  const looks = wornLooks(theme);
  if (looks) {
    const c = resolveColors(theme);
    Object.assign(vars, lookVars(looks, c, moves));
    // Words on the menu follow what the menu is covered with.
    const surface = menuSurface(looks.menu, c.menu);
    if (surface && fillCss(looks.menu?.fill, false)) {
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
  const chatPage = chatPageLook(theme);
  return {
    ...lookAttributes(wornLooks(theme)),
    // A chat's own background, in place of the page's.
    'data-chat-page': chatPage?.fill && chatPage.fill !== 'none' ? 'cover' : chatPage?.color ? 'plain' : undefined,
    'data-wallpaper': theme.backgroundImage || theme.looks?.background?.fill ? 'set' : undefined,
    'data-tile-size': theme.tileSize !== undefined ? 'set' : undefined,
    'data-tile-gap': theme.tileSpacing !== undefined ? 'set' : undefined,
    'data-name-size': theme.tileNameSize !== undefined ? 'set' : undefined,
    'data-tile-names': theme.hideTileNames ? 'off' : undefined,
    'data-menu-side': theme.menuSide,
  };
}

/* ---------- Taking it back ---------- */

export type ThemeSection = 'colours' | 'layout' | 'text' | 'menu' | 'chat';

/** The rows with a dropdown, by the tab they are under. */
export const SECTION_PARTS: Partial<Record<ThemeSection, LookPart[]>> = {
  colours: LOOK_PARTS.filter((part) => !CHAT_PARTS.includes(part)),
  chat: CHAT_PARTS,
};

const SECTION_KEYS: Record<ThemeSection, (keyof Theme)[]> = {
  colours: ['backgroundImage'],
  layout: ['tileSize', 'tileCorners', 'tileSpacing', 'menuWidth', 'menuSide'],
  text: ['textSize', 'tileNameSize', 'font', 'boldText', 'hideTileNames'],
  menu: ['menuOrder', 'hiddenMenu'],
  chat: ['messageSize', 'messageWidth', 'messageGap', 'faceSize', 'faceShape', 'hiddenChat'],
};
const SECTIONS = Object.keys(SECTION_KEYS) as ThemeSection[];

/** How many things differ from the app's own look, in one section or in all. */
export function countChanges(theme: Theme, section?: ThemeSection): number {
  if (!section) return SECTIONS.reduce((sum, s) => sum + countChanges(theme, s), countOwn(theme));
  const parts = (SECTION_PARTS[section] ?? []).filter(
    // The background's picture is counted by itself.
    (part) => theme[part] || (theme.looks?.[part] && !(part === 'background' && theme.backgroundImage)),
  );
  return SECTION_KEYS[section].reduce((sum, key) => {
    if (key === 'hiddenMenu' || key === 'hiddenChat') return sum + (theme[key]?.length ?? 0);
    return sum + (theme[key] !== undefined ? 1 : 0);
  }, parts.length);
}

/** The theme with one section back to the app's own look. */
export function withoutSection(theme: Theme, section: ThemeSection): Theme {
  const next = { ...theme, looks: { ...theme.looks } };
  for (const key of SECTION_KEYS[section]) delete next[key];
  for (const part of SECTION_PARTS[section] ?? []) {
    delete next[part];
    delete next.looks[part];
  }
  return next;
}

/* ---------- Keeping it valid ---------- */

/** The looks the visitor kept, without any that cannot be read. */
export function cleanSavedLooks(raw: unknown): SavedLook[] {
  return (Array.isArray(raw) ? raw : []).flatMap((l: Partial<SavedLook> | null) =>
    typeof l?.id === 'string' && typeof l.name === 'string' ? [{ id: l.id, name: l.name, look: cleanTheme(l.look) }] : [],
  );
}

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

  for (const key of LOOK_PARTS) {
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
  for (const key of BASE_COLORS) {
    if (isShared || (key === 'text' && isTextNeeded(out))) continue;
    if (key !== 'background' && out[key] === resolveColors({ background: out.background })[key]) {
      delete out[key];
    }
  }
  for (const key of Object.keys(START_SIZE) as (keyof typeof START_SIZE)[]) {
    if (out[key] === START_SIZE[key]) delete out[key];
  }
  if (raw.faceShape === 'soft' || raw.faceShape === 'square') out.faceShape = raw.faceShape;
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
  if (Array.isArray(raw.hiddenChat)) {
    const list = raw.hiddenChat;
    const hidden = CHAT_BITS.filter((bit) => list.includes(bit));
    if (hidden.length > 0) out.hiddenChat = hidden;
  }
  const own = cleanOwn(raw.own);
  if (own) out.own = own;
  return out;
}
