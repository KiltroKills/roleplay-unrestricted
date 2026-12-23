import type { CSSProperties } from 'react';
import type { ChatBit, HideableMenuItem, LookPart, MenuPart, TabId, Theme } from '../types';
import { DEFAULT_FONT, FONTS, fontStack, type FontId } from '../data/fonts';
import { contrast, inkOn, mix } from './color';
import { asShown, CHAT_PARTS, cleanLooks, fillCss, isCovered, LOOK_PARTS, lookAttributes, lookVars, menuSurface, pictureTone } from './looks';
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

const CHAT_BITS: ChatBit[] = ['faces', 'edit', 'behavior', 'memories', 'reset'];

export const DEFAULT_MENU_ORDER: HideableMenuItem[] = ['home', 'chat', 'profile', 'shop', 'settings', 'search'];
/** What stands above and below those. */
const MENU_TOP: MenuPart[] = ['logo', 'create', 'customize'];
const MENU_LISTS: MenuPart[] = ['characters', 'chats'];
const MENU_PARTS: MenuPart[] = [...MENU_TOP, ...DEFAULT_MENU_ORDER, ...MENU_LISTS];
/** On phones the bar at the bottom has the other pages, and Create is New chat. */
const DRAWER_PARTS: MenuPart[] = ['search', 'home', 'create', 'customize', ...MENU_LISTS];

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

/** Every part of the menu, from the top. */
export const getMenuParts = (theme: Theme): MenuPart[] => theme.menuOrder ?? MENU_PARTS;
export const getDrawerParts = (theme: Theme): MenuPart[] => theme.drawerOrder ?? DRAWER_PARTS;

const isMenuItem = (id: MenuPart): id is HideableMenuItem => (DEFAULT_MENU_ORDER as MenuPart[]).includes(id);
export const isPage = (id: MenuPart): id is TabId => isMenuItem(id) && id !== 'search';

/** The pages and the search box, without what stands around them. */
export function getMenuOrder(theme: Theme): HideableMenuItem[] {
  return getMenuParts(theme).filter(isMenuItem);
}

/** What is dragged into place in the menu itself. */
export type Arrangement = Pick<Theme, 'menuOrder' | 'drawerOrder' | 'characterOrder' | 'chatOrder'>;

/** Keys that are missing are there as undefined, so that spreading it takes them off. */
export const arrangementOf = ({ menuOrder, drawerOrder, characterOrder, chatOrder }: Theme): Arrangement => ({
  menuOrder,
  drawerOrder,
  characterOrder,
  chatOrder,
});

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

/** Words right on the picture are read against that, and those on the bar of a phone against the page. */
function onPicture(theme: Theme): CSSProperties {
  const { background } = resolveColors(theme);
  const tone = pictureTone(theme.looks?.background, background);
  const ink = textOn(tone ?? background, theme);
  return {
    '--text': ink,
    '--muted': mix(tone ?? background, ink, 0.86),
    // An effect on words without a colour of their own goes along.
    ...(!theme.looks?.text?.fill && { '--text-tone': ink }),
    '--halo': inkOn(ink),
    '--bar-text': textOn(background, theme),
  } as CSSProperties;
}

/**
 * What a part of the app with a background of its own takes from its look: every colour
 * that follows from that background, and whether there is a picture behind it.
 */
export function areaProps(theme: Theme, moves: boolean) {
  const chatPage = chatPageLook(theme);
  return {
    style: { ...themeStyle(theme, moves), ...(isCovered(theme) && onPicture(theme)) },
    // The background all chats have, in place of the app's.
    'data-chat-page': chatPage?.fill && chatPage.fill !== 'none' && isCovered(theme) ? 'cover' : chatPage?.color ? 'plain' : undefined,
    'data-wallpaper': isCovered(theme) ? 'set' : undefined,
  };
}

/** Switches the stylesheet reads where a custom property alone cannot do it. */
export function themeAttributes(theme: Theme): Record<string, string | undefined> {
  return {
    ...lookAttributes(wornLooks(theme)),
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
  menu: ['menuOrder', 'drawerOrder', 'characterOrder', 'chatOrder', 'hiddenMenu'],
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

/** Whether two themes give the app the same look. */
export function isSameTheme(a: Theme, b: Theme): boolean {
  // cleanTheme writes its keys in a fixed order, so the text form can be compared.
  return JSON.stringify(cleanTheme(a)) === JSON.stringify(cleanTheme(b));
}

/** A saved order with every part in it once. Nothing when that is the usual one. */
function cleanParts(raw: unknown, usual: MenuPart[]): MenuPart[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const known = usual.filter((id) => raw.includes(id)).sort((a, b) => raw.indexOf(a) - raw.indexOf(b));
  const missing = usual.filter((id) => !known.includes(id));
  // The first orders had only the pages and the search box in them.
  const isTop = (id: MenuPart) => MENU_TOP.includes(id);
  const order = [...missing.filter(isTop), ...known, ...missing.filter((id) => !isTop(id))];
  return order.some((id, i) => id !== usual[i]) ? order : undefined;
}

/** Customize once kept to itself that it came before Create. */
function withCustomizeMoved(raw: Record<string, unknown>): unknown {
  const own = raw.own as Record<string, { order?: unknown } | undefined> | undefined;
  if (own?.['customize|all|box|normal']?.order !== -1) return raw.menuOrder;
  const rest = Array.isArray(raw.menuOrder) ? raw.menuOrder : DEFAULT_MENU_ORDER;
  return rest.includes('create') ? rest : ['logo', 'customize', 'create', ...rest];
}

/**
 * Drops anything unknown or out of range, and anything equal to the app's own look.
 * `isShared` is for the look of the whole app. Colours follow the background, and pages
 * and chats can have another one, so a picked colour is kept whatever it matches.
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
  // Under a cover the colour is out of sight, so a pick has to match with it and without it.
  const usual = [out, asShown(out)].map(({ background }) => resolveColors({ background }));
  for (const key of BASE_COLORS) {
    if (isShared || (key === 'text' && [out, asShown(out)].some(isTextNeeded))) continue;
    if (key !== 'background' && usual.every((colors) => out[key] === colors[key])) delete out[key];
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

  const menuOrder = cleanParts(withCustomizeMoved(raw), MENU_PARTS);
  if (menuOrder) out.menuOrder = menuOrder;
  const drawerOrder = cleanParts(raw.drawerOrder, DRAWER_PARTS);
  if (drawerOrder) out.drawerOrder = drawerOrder;
  for (const key of ['characterOrder', 'chatOrder'] as const) {
    const ids = raw[key];
    if (Array.isArray(ids) && ids.length > 0) out[key] = [...new Set(ids.filter((id) => typeof id === 'string'))];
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
