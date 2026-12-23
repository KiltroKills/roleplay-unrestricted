import type { AppState, HomePage, HomeTile, Theme } from '../types';
import { FIRST_PAGE } from '../data/seed';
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

/** What all pages have in common: a look without its background. */
const sharedOf = (look: Theme): Theme =>
  cleanTheme(
    { ...look, background: undefined, backgroundImage: undefined, looks: { ...look.looks, background: undefined } },
    true,
  );

/** The look all pages share, with this page's background. */
export function wearPage(shared: Theme, { background: own }: HomePage): Theme {
  const { background, backgroundImage, looks } = own;
  return cleanTheme({ ...shared, background, backgroundImage, looks: { ...shared.looks, background: looks?.background } });
}

/** Saves a look picked on a page: its background stays there, the rest is for all of them. */
export function saveLook(state: AppState, pageId: string, look: Theme): AppState {
  const page = state.pages.find((p) => p.id === pageId);
  if (!page) return state;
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
    pages: state.pages.map((p) => (p === page ? { ...p, background: backgroundOf(look) } : p)),
  };
}

/* ---------- Pages and what is on them ---------- */

/** Where a page's tiles go when it is removed. Nowhere while it is the only page. */
export function otherPage(pages: HomePage[], pageId: string | null | undefined): HomePage | undefined {
  return pages.find((p) => p.id !== pageId);
}

/** Adds the page, which starts empty, or changes it. */
export function savePage(state: AppState, draft: PageDraft): AppState {
  const { id } = draft;
  const { pages } = state;
  const name = draft.name.trim();
  const background = backgroundOf(draft.look);
  return {
    ...state,
    pages: pages.some((p) => p.id === id)
      ? pages.map((p) => (p.id === id ? { ...p, name, background } : p))
      : [...pages, { id, name, background }],
  };
}

/** Its tiles go to another page, so no chat is lost with it. The last page stays. */
export function removePage(state: AppState, pageId: string): AppState {
  const next = otherPage(state.pages, pageId);
  if (!next) return state;
  return {
    ...state,
    pages: state.pages.filter((p) => p.id !== pageId),
    tiles: state.tiles.map((t) => (t.pageId === pageId ? { ...t, pageId: next.id } : t)),
  };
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
  const pages = isHomeApart || known.length === 0 ? [first, ...known] : known;
  const ids = new Set(pages.map((p) => p.id));
  return {
    ...state,
    theme: state.theme && sharedOf(state.theme),
    pages,
    tiles: state.tiles.map((t) => (ids.has(t.pageId) ? t : { ...t, pageId: pages[0].id })),
  };
}
