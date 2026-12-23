import type { AppState, HomePage, HomeTile, Theme } from '../types';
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
  tileIds: string[];
  start: { name: string; look: Theme; tileIds: string[] };
}

export function draftPage(page: Pick<PageDraft, 'id' | 'isNew' | 'name' | 'look' | 'tileIds'>): PageDraft {
  const { name, look, tileIds } = page;
  return { ...page, start: { name, look, tileIds } };
}

export function isPageChanged({ name, look, tileIds, start }: PageDraft): boolean {
  return (
    name.trim() !== start.name ||
    [...tileIds].sort().join() !== [...start.tileIds].sort().join() ||
    !isSameTheme(look, start.look)
  );
}

/* ---------- Background ---------- */

const backgroundOf = ({ background, backgroundImage, looks }: Theme): Theme =>
  cleanTheme({ background, backgroundImage, looks: { background: looks?.background } });

/** A page's own background, or nothing while it is the same as the app's. */
function ownBackground(look: Theme, app: Theme): Theme | undefined {
  const own = backgroundOf(look);
  return isSameTheme(own, backgroundOf(app)) ? undefined : own;
}

/** The app's look with the page's background in place of its own. */
export function wearPage(app: Theme, page: HomePage | undefined): Theme {
  if (!page?.background) return app;
  const { background, backgroundImage, looks } = page.background;
  return { ...app, background, backgroundImage, looks: { ...app.looks, background: looks?.background } };
}

/** Saves a look picked on a page: its background stays there, the rest is for the whole app. */
export function saveLook(state: AppState, pageId: string | undefined, look: Theme): AppState {
  const page = state.pages?.find((p) => p.id === pageId);
  if (!page) return { ...state, theme: look };
  const app = state.theme ?? {};
  const worn = wearPage(app, page);
  const rest: Theme = {
    ...look,
    background: app.background,
    backgroundImage: app.backgroundImage,
    looks: { ...look.looks, background: app.looks?.background },
  };
  // A look leaves out colours that follow from its background. The app's background
  // is another one, so what did not change here keeps the app's own pick.
  const before = resolveColors(worn);
  const now = resolveColors(look);
  for (const key of ['menu', 'cards', 'text', 'buttons'] as const) {
    if (now[key] === before[key]) rest[key] = app[key];
  }
  const isRepainted = !isSameTheme(backgroundOf(look), backgroundOf(worn));
  return {
    ...state,
    theme: cleanTheme(rest),
    pages: isRepainted
      ? state.pages?.map((p) => (p === page ? { ...p, background: ownBackground(look, app) } : p))
      : state.pages,
  };
}

/* ---------- Pages and what is on them ---------- */

/** Adds the page, or changes it. Tiles taken off it go back to Home. */
export function savePage(state: AppState, draft: PageDraft): AppState {
  const page: HomePage = {
    id: draft.id,
    name: draft.name.trim(),
    background: ownBackground(draft.look, state.theme ?? {}),
  };
  const pages = state.pages ?? [];
  return {
    ...state,
    pages: pages.some((p) => p.id === page.id) ? pages.map((p) => (p.id === page.id ? page : p)) : [...pages, page],
    tiles: state.tiles.map((t) => {
      if (draft.tileIds.includes(t.id)) return { ...t, pageId: page.id };
      return t.pageId === page.id ? { ...t, pageId: undefined } : t;
    }),
  };
}

/** Its tiles go to Home, so no chat is lost with a page. */
export function removePage(state: AppState, pageId: string): AppState {
  return {
    ...state,
    pages: state.pages?.filter((p) => p.id !== pageId),
    tiles: state.tiles.map((t) => (t.pageId === pageId ? { ...t, pageId: undefined } : t)),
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

/** Makes saved pages safe to use. A tile whose page is gone shows on Home. */
export function cleanPages(state: AppState): AppState {
  const pages = (Array.isArray(state.pages) ? state.pages : []).flatMap((p: Partial<HomePage> | null) =>
    typeof p?.id === 'string' && typeof p.name === 'string'
      ? [{ id: p.id, name: p.name, background: p.background && cleanTheme(p.background) }]
      : [],
  );
  const ids = new Set(pages.map((p) => p.id));
  return {
    ...state,
    pages,
    tiles: state.tiles.map((t) => (t.pageId && !ids.has(t.pageId) ? { ...t, pageId: undefined } : t)),
  };
}
