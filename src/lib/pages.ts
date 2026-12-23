import type { AppState, ChatThread, HomePage, HomeTile, Theme } from '../types';
import { FIRST_PAGE } from '../data/seed';
import { chatPageLook, withoutPicksFor, type Scope } from './own';
import { cleanTheme, isSameTheme, resolveColors } from './theme';

/** Longest name a page takes. */
export const PAGE_NAME_LIMIT = 24;

/** What the page dialog is filling in, and what it started from. */
export interface PageDraft {
  id: string;
  isNew: boolean;
  name: string;
  /** The whole look with this page's background in it. Only the background is kept. */
  look: Theme;
  start: { name: string; look: Theme };
}

export function draftPage(page: Omit<PageDraft, 'start'>): PageDraft {
  const { name, look } = page;
  return { ...page, start: { name, look } };
}

export function isPageChanged({ name, look, start }: PageDraft): boolean {
  return name.trim() !== start.name || !isSameTheme(look, start.look);
}

/* ---------- Background ---------- */

const backgroundOf = ({ background, backgroundImage, looks }: Theme): Theme =>
  cleanTheme({ background, backgroundImage, looks: { background: looks?.background } });

/** Whether a page has the same background, and the chats on it. */
export const isSameBackground = (a: Theme, b: Theme): boolean =>
  isSameTheme(backgroundOf(a), backgroundOf(b)) && JSON.stringify(chatPageLook(a)) === JSON.stringify(chatPageLook(b));

/** What all pages have in common: a look without its background. */
const sharedOf = (look: Theme): Theme =>
  cleanTheme(
    { ...look, background: undefined, backgroundImage: undefined, looks: { ...look.looks, background: undefined } },
    true,
  );

/** The page with this id, else the first one, else a blank stand-in for when there is none. */
export function pageOf(
  { pages, blankBackground }: Pick<AppState, 'pages' | 'blankBackground'>,
  pageId: string | undefined,
): HomePage {
  return pages.find((p) => p.id === pageId) ?? pages[0] ?? { id: '', name: '', background: blankBackground ?? {} };
}

/** The look all pages share, with this page's background. */
export function wearPage(shared: Theme, { background: own }: Pick<HomePage, 'background'>): Theme {
  const { background, backgroundImage, looks } = own;
  return cleanTheme({ ...shared, background, backgroundImage, looks: { ...shared.looks, background: looks?.background } });
}

/** Saves a look picked on a page: its background stays there, the rest is for all of them. */
export function saveLook(state: AppState, pageId: string, look: Theme): AppState {
  const page = pageOf(state, pageId);
  if (page.id !== pageId) return state;
  const shared = state.theme ?? {};
  const rest: Theme = { ...look };
  // A look leaves out colours that follow from its background, which another page does
  // not have. So what did not change here stays as it was picked.
  const before = resolveColors(wearPage(shared, page));
  const now = resolveColors(look);
  for (const key of ['menu', 'cards', 'text', 'buttons'] as const) {
    if (now[key] === before[key]) rest[key] = shared[key];
  }
  return {
    ...state,
    theme: sharedOf(rest),
    ...(state.pages.length > 0
      ? { pages: state.pages.map((p) => (p === page ? { ...p, background: backgroundOf(look) } : p)) }
      : { blankBackground: backgroundOf(look) }),
  };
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
  const background = backgroundOf(draft.look);
  return {
    ...state,
    blankBackground: undefined,
    tiles: pages.length > 0 ? state.tiles : state.tiles.map((t) => ({ ...t, pageId: id })),
    pages: pages.some((p) => p.id === id)
      ? pages.map((p) => (p.id === id ? { ...p, name, background } : p))
      : [...pages, { id, name, background }],
  };
}

/** The look in use and the ones that were kept, without what was picked for these alone. */
export const forgetPicks = ({ theme, savedLooks }: AppState, scopes: Scope[]): Pick<AppState, 'theme' | 'savedLooks'> => ({
  theme: theme && withoutPicksFor(theme, scopes),
  savedLooks: savedLooks?.map((l) => ({ ...l, look: withoutPicksFor(l.look, scopes) })),
});

/** The same for the messages of a chat, and for its tile and its rows in the lists once it is gone itself. */
export const forgetChatPicks = (state: AppState, chat: ChatThread, isGone: boolean) =>
  forgetPicks(
    state,
    [...(isGone ? [chat.id, chat.homeTileId ?? ''] : []), ...chat.messages.map((m) => m.id)].map((id) => `one:${id}` as const),
  );

/** Its tiles go to another page, or wait for one, so no chat is lost with it. */
export function removePage(state: AppState, pageId: string): AppState {
  const next = otherPage(state.pages, pageId);
  return {
    ...state,
    openPageId: next?.id,
    ...forgetPicks(state, [`page:${pageId}`]),
    pages: state.pages.filter((p) => p.id !== pageId),
    tiles: next ? state.tiles.map((t) => (t.pageId === pageId ? { ...t, pageId: next.id } : t)) : state.tiles,
  };
}

/** Puts the pages in this order. */
export function arrangePages(pages: HomePage[], order: string[]): HomePage[] {
  return [...pages].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

/** Puts these tiles in this order. They share out the places they had, so other pages stay as they are. */
export function arrangeTiles(tiles: HomeTile[], order: string[]): HomeTile[] {
  const byId = new Map(tiles.map((t) => [t.id, t]));
  const next = order.flatMap((id) => byId.get(id) ?? []);
  const moving = new Set(next.map((t) => t.id));
  let at = 0;
  return tiles.map((t) => (moving.has(t.id) ? next[at++] : t));
}

/**
 * Makes saved pages safe to use. A tile whose page is gone shows on the first one.
 * Home was once apart from the pages: it had a name of its own, and wore the
 * background of the whole app. `isHomeApart` puts it among them.
 */
export function cleanPages(saved: AppState, isHomeApart: boolean): AppState {
  const { home, ...state } = saved as AppState & { home?: { name?: unknown } };
  const appBackground = backgroundOf(state.theme ?? {});
  const known = (Array.isArray(state.pages) ? state.pages : []).flatMap((p: Partial<HomePage> | null) =>
    typeof p?.id === 'string' && typeof p.name === 'string'
      ? [{ id: p.id, name: p.name, background: p.background ? cleanTheme(p.background) : appBackground }]
      : [],
  );
  const homeName = typeof home?.name === 'string' ? home.name.slice(0, PAGE_NAME_LIMIT) : '';
  const first: HomePage = { ...FIRST_PAGE, name: homeName || FIRST_PAGE.name, background: appBackground };
  const isWithout = Array.isArray(state.pages) && state.pages.length === 0;
  const pages = isHomeApart || (known.length === 0 && !isWithout) ? [first, ...known] : known;
  const ids = new Set(pages.map((p) => p.id));
  return {
    ...state,
    theme: state.theme && sharedOf(state.theme),
    pages,
    blankBackground: state.blankBackground && backgroundOf(state.blankBackground),
    tiles: state.tiles.map((t) => (ids.has(t.pageId) || pages.length === 0 ? t : { ...t, pageId: pages[0].id })),
  };
}
