import type { AppState, ChatThread, HomePage, HomeTile, TabId, Theme } from '../types';
import { FIRST_PAGE } from '../data/seed';
import { arrangeSome } from './arrange';
import { asShown } from './looks';
import { withoutPicksFor, type Scope } from './own';
import { cleanTheme, isSameTheme, resolveColors } from './theme';

/** Longest name a page takes. */
export const PAGE_NAME_LIMIT = 24;

/** Something in the main area that can have a background of its own: a page of Home by its id, or a tab. */
export type Spot = string;

const TAB = 'tab:';
/** Home itself only counts while it has no page. */
export const tabSpot = (tab: TabId): Spot => `${TAB}${tab}`;
const tabAt = (spot: Spot): TabId | undefined => (spot.startsWith(TAB) ? (spot.slice(TAB.length) as TabId) : undefined);

/** What a page's dialog is filling in, and what it started from. */
export interface PageDraft {
  /** The page. While only a background is changed it can be a tab too. */
  id: Spot;
  isNew: boolean;
  name: string;
  /** The whole look with this background in it. Only the background is kept. */
  look: Theme;
  /** It has a background of its own, and does not go along with the app's. */
  isOwn: boolean;
  /** Opened by a right click, for the background alone. */
  isBackgroundOnly?: boolean;
  start: { name: string; look: Theme; isOwn: boolean };
}

export function draftPage(page: Omit<PageDraft, 'start'>): PageDraft {
  const { name, look, isOwn } = page;
  return { ...page, start: { name, look, isOwn } };
}

export function isPageChanged({ name, look, isOwn, start }: PageDraft): boolean {
  return name.trim() !== start.name || isOwn !== start.isOwn || !isSameTheme(asShown(look), asShown(start.look));
}

/** The draft with another background, which is its own from then on. */
export const withDraftLook = (draft: PageDraft, update: (now: Theme) => Theme): PageDraft => ({
  ...draft,
  look: update(draft.look),
  isOwn: true,
});

/* ---------- Background ---------- */

export const backgroundOf = ({ background, backgroundImage, looks }: Theme): Theme =>
  cleanTheme({ background, backgroundImage, looks: { background: looks?.background } });

export const isSameBackground = (a: Theme, b: Theme): boolean => isSameTheme(backgroundOf(a), backgroundOf(b));

/** The page with this id, else the first one, else a blank stand-in for when there is none. */
export const pageOf = (pages: HomePage[], pageId: string | undefined): HomePage =>
  pages.find((p) => p.id === pageId) ?? pages[0] ?? { id: '', name: '' };

/** The background of its own that a page or a tab has. */
export function ownBackground({ pages, tabBackgrounds }: Pick<AppState, 'pages' | 'tabBackgrounds'>, spot: Spot): Theme | undefined {
  const tab = tabAt(spot);
  return tab ? tabBackgrounds?.[tab] : pages.find((p) => p.id === spot)?.background;
}

/** Gives a page or a tab a background of its own. Without one it has the app's again. */
export function withOwnBackground(state: AppState, spot: Spot, background: Theme | undefined): AppState {
  const tab = tabAt(spot);
  if (tab) return { ...state, tabBackgrounds: { ...state.tabBackgrounds, [tab]: background } };
  return { ...state, pages: state.pages.map((p) => (p.id === spot ? { ...p, background } : p)) };
}

/** The look of the app with another background, where there is one. What was picked for the rest stays picked. */
export function wearBackground(app: Theme, own: Theme | undefined): Theme {
  if (!own) return app;
  const { background, backgroundImage, looks } = own;
  return cleanTheme({ ...app, background, backgroundImage, looks: { ...app.looks, background: looks?.background } }, true);
}

/**
 * Saves the look of the whole app. A new background is also what the page or tab it was
 * picked on shows from then on. The others keep what they have of their own.
 */
export function saveLook(state: AppState, look: Theme, front?: Spot): AppState {
  const shared = state.theme ?? {};
  const rest: Theme = { ...look };
  // A look leaves out colours that follow from its background, and pages and chats can
  // have another. So what did not change here stays as it was picked.
  const picked = asShown(shared);
  const before = resolveColors(picked);
  const now = resolveColors(asShown(look));
  for (const key of ['menu', 'cards', 'text', 'buttons'] as const) {
    if (now[key] === before[key]) rest[key] = picked[key] ?? look[key];
  }
  const saved = { ...state, theme: cleanTheme(rest, true) };
  return front && !isSameBackground(look, shared) ? withOwnBackground(saved, front, undefined) : saved;
}

/* ---------- Pages and what is on them ---------- */

/** Where a page's tiles go when it is removed. With no other page they wait for the next one. */
export function otherPage(pages: HomePage[], pageId: string | null | undefined): HomePage | undefined {
  return pages.find((p) => p.id !== pageId);
}

/** Changes the page, or adds it. A new one starts empty, unless tiles are waiting for a page. */
export function savePage(state: AppState, draft: PageDraft): AppState {
  const { id } = draft;
  const { pages } = state;
  const name = draft.name.trim();
  const background = draft.isOwn ? backgroundOf(draft.look) : undefined;
  if (draft.isBackgroundOnly) return withOwnBackground(state, id, background);
  return {
    ...state,
    // Home has a page now, which keeps its background.
    tabBackgrounds: { ...state.tabBackgrounds, home: undefined },
    tiles: pages.length > 0 ? state.tiles : state.tiles.map((t) => ({ ...t, pageId: id })),
    folders: pages.length > 0 ? state.folders : state.folders?.map((f) => ({ ...f, pageId: id })),
    pages: pages.some((p) => p.id === id)
      ? pages.map((p) => (p.id === id ? { ...p, name, background } : p))
      : [...pages, { id, name, background }],
  };
}

/** The look in use, without what was picked for these alone. */
export const forgetPicks = ({ theme }: AppState, scopes: Scope[]): Pick<AppState, 'theme'> => ({
  theme: theme && withoutPicksFor(theme, scopes),
});

/** The same for the messages of a chat, and for its tile and its rows in the lists once it is gone itself. */
export const forgetChatPicks = (state: AppState, chat: ChatThread, isGone: boolean) =>
  forgetPicks(
    state,
    [...(isGone ? [chat.id, chat.homeTileId ?? ''] : []), ...chat.messages.map((m) => m.id)].map((id) => `one:${id}` as const),
  );

/** Its tiles go to the page `toId`, or else to the first that is left. Without any they wait for one, so no chat is lost with it. */
export function removePage(state: AppState, pageId: string, toId?: string): AppState {
  const next = state.pages.find((p) => p.id === toId && p.id !== pageId) ?? otherPage(state.pages, pageId);
  return {
    ...state,
    openPageId: next?.id,
    ...forgetPicks(state, [`page:${pageId}`]),
    pages: state.pages.filter((p) => p.id !== pageId),
    tiles: next ? state.tiles.map((t) => (t.pageId === pageId ? { ...t, pageId: next.id } : t)) : state.tiles,
    folders: next ? state.folders?.map((f) => (f.pageId === pageId ? { ...f, pageId: next.id } : f)) : state.folders,
  };
}

/** The page goes, and the chats on it with it. Who is in them stays. */
export function removePageAndChats(state: AppState, pageId: string): AppState {
  const on = new Set(state.tiles.filter((t) => t.pageId === pageId).map((t) => t.chatId));
  const gone = state.chats.filter((c) => on.has(c.id));
  const cleared = gone.reduce((now, chat) => ({ ...now, ...forgetChatPicks(now, chat, true) }), state);
  return removePage(
    {
      ...cleared,
      chats: state.chats.filter((c) => !on.has(c.id)),
      tiles: state.tiles.filter((t) => t.pageId !== pageId),
      folders: state.folders?.filter((f) => f.pageId !== pageId),
    },
    pageId,
  );
}

/** Puts the pages in this order. */
export function arrangePages(pages: HomePage[], order: string[]): HomePage[] {
  return [...pages].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

/** Puts these tiles in this order. They share out the places they had, so other pages stay as they are. */
export const arrangeTiles = (tiles: HomeTile[], order: string[]): HomeTile[] => arrangeSome(tiles, order);

/**
 * Makes saved pages safe to use. A tile whose page is gone shows on the first one.
 * Home was once apart from the pages, with a name of its own: `isHomeApart` puts it
 * among them. Later the background of the open page was behind the whole app, and every
 * page had one: `isSpread` leaves those on their pages, and the rest to the app.
 */
export function cleanPages(saved: AppState, { isHomeApart, isSpread }: { isHomeApart: boolean; isSpread: boolean }): AppState {
  const { home, blankBackground, ...state } = saved as AppState & { home?: { name?: unknown }; blankBackground?: Theme };
  const clean = (background: Theme | undefined): Theme | undefined => {
    if (!background || typeof background !== 'object') return undefined;
    const own = backgroundOf(background);
    // An empty one is black. Before, that was a page nobody had given a background.
    return isSpread && Object.keys(own).length === 0 ? undefined : own;
  };
  const known = (Array.isArray(state.pages) ? state.pages : []).flatMap((p: Partial<HomePage> | null) =>
    typeof p?.id === 'string' && typeof p.name === 'string'
      ? [{ id: p.id, name: p.name, background: clean(p.background) }]
      : [],
  );
  const homeName = typeof home?.name === 'string' ? home.name.slice(0, PAGE_NAME_LIMIT) : '';
  const first: HomePage = { ...FIRST_PAGE, name: homeName || FIRST_PAGE.name };
  const isWithout = Array.isArray(state.pages) && state.pages.length === 0;
  const pages = isHomeApart || (known.length === 0 && !isWithout) ? [first, ...known] : known;
  const ids = new Set(pages.map((p) => p.id));
  const { chat, profile, shop, settings } = state.tabBackgrounds ?? {};
  return {
    ...state,
    theme: state.theme && cleanTheme(state.theme, true),
    pages,
    tabBackgrounds: {
      home: pages.length > 0 ? undefined : clean(state.tabBackgrounds?.home ?? blankBackground),
      chat: clean(chat),
      profile: clean(profile),
      shop: clean(shop),
      settings: clean(settings),
    },
    tiles: state.tiles.map((t) => (ids.has(t.pageId) || pages.length === 0 ? t : { ...t, pageId: pages[0].id })),
  };
}
