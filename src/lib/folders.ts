import type { AppState, HomeTile, TileFolder } from '../types';
import { pinnedFirst } from './arrange';
import { plainName } from './format';
import { arrangeTiles, forgetPicks } from './pages';

/** A folder as it is shown: what it is called, and what is in it, in the order of the page. */
export interface FilledFolder extends TileFolder {
  title: string;
  tiles: HomeTile[];
}

/** What takes one place on Home: a chat, or a folder of them. */
export type HomeCard = { id: string; pinned?: boolean } & ({ tile: HomeTile; folder?: undefined } | { folder: FilledFolder; tile?: undefined });

export const cardOf = (tile: HomeTile): HomeCard => ({ id: tile.id, pinned: tile.pinned, tile });

/** What a folder is called while no name is typed for it. */
export function namesOf(tiles: HomeTile[]): string {
  const [first, second, ...rest] = tiles.map((t) => plainName(t.label));
  if (first === undefined) return 'New folder';
  if (second === undefined) return first;
  return rest.length > 0 ? `${first}, ${second} +${rest.length}` : `${first} & ${second}`;
}

export const chatsIn = ({ tiles }: { tiles: unknown[] }) => `${tiles.length} ${tiles.length === 1 ? 'chat' : 'chats'}`;

const isIn = (tile: HomeTile, folder: TileFolder) => tile.folderId === folder.id && tile.pageId === folder.pageId;

/** The folders of all pages that somebody is in. */
export const filledFolders = (tiles: HomeTile[], folders: TileFolder[] = []): FilledFolder[] =>
  folders.flatMap((folder) => {
    const within = tiles.filter((t) => isIn(t, folder));
    return within.length > 0 ? [{ ...folder, title: folder.name ?? namesOf(within), tiles: within }] : [];
  });

/** Those of one page. */
export const foldersOn = (pageId: string, tiles: HomeTile[], folders: TileFolder[] = []): FilledFolder[] =>
  filledFolders(tiles, folders.filter((f) => f.pageId === pageId));

/** Everyone in a folder, each of them once, however many of its chats they are in. */
export function facesIn({ tiles }: Pick<FilledFolder, 'tiles'>): { id: string; photo: string }[] {
  const faces = pinnedFirst(tiles).flatMap((t) => t.photos.map((photo, i) => ({ id: t.characterIds[i] ?? `${t.id}-${i}`, photo })));
  return [...new Map(faces.map((face) => [face.id, face])).values()];
}

/** The cards of a page, pinned ones first. */
export function cardsOn(pageId: string, tiles: HomeTile[], folders?: TileFolder[]): HomeCard[] {
  const filled = foldersOn(pageId, tiles, folders);
  const cards = tiles.flatMap((tile): HomeCard[] => {
    if (tile.pageId !== pageId) return [];
    const folder = filled.find((f) => isIn(tile, f));
    if (!folder) return [cardOf(tile)];
    return folder.tiles[0] === tile ? [{ id: folder.id, pinned: folder.pinned, folder }] : [];
  });
  return pinnedFirst(cards);
}

/* ---------- Changing them ---------- */

const withFolders = (state: AppState, tiles: HomeTile[], folders: TileFolder[]): AppState => ({
  ...state,
  tiles,
  folders: folders.filter((f) => tiles.some((t) => isIn(t, f))),
});

const put = (tile: HomeTile, folderId: string | undefined): HomeTile => (tile.folderId === folderId ? tile : { ...tile, folderId });

/** Stands these next to each other, in this order, where `anchorId` is. So a folder stays where it is, whoever comes or goes. */
function gather(tiles: HomeTile[], ids: string[], anchorId: string | undefined): HomeTile[] {
  const at = tiles.findIndex((t) => t.id === anchorId);
  const block = ids.flatMap((id) => tiles.find((t) => t.id === id) ?? []);
  if (at < 0 || block.length === 0) return tiles;
  const isOther = (t: HomeTile) => !block.includes(t);
  return [...tiles.slice(0, at).filter(isOther), ...block, ...tiles.slice(at).filter(isOther)];
}

/** Puts cards in this order. A folder takes all that is in it along. */
export const arrangeCards = (state: AppState, order: string[]): AppState => ({
  ...state,
  tiles: arrangeTiles(
    state.tiles,
    order.flatMap((id) => {
      const folder = state.folders?.find((f) => f.id === id);
      return folder ? state.tiles.filter((t) => isIn(t, folder)).map((t) => t.id) : [id];
    }),
  ),
});

/** Changes the folder, or adds it, where the first of these is. These and no others are in it from then on. */
export function saveFolder(state: AppState, { id, name, pageId }: Pick<TileFolder, 'id' | 'name' | 'pageId'>, tileIds: string[]): AppState {
  const { folders = [] } = state;
  const within = state.tiles.filter((t) => tileIds.includes(t.id));
  const old = folders.find((f) => f.id === id);
  const were = old ? state.tiles.filter((t) => isIn(t, old)).map((t) => t.id) : [];
  // Whoever is new comes after those that were in it, and who is out of it right after the folder.
  const order = [
    ...were.filter((tileId) => tileIds.includes(tileId)),
    ...within.map((t) => t.id).filter((tileId) => !were.includes(tileId)),
    ...were.filter((tileId) => !tileIds.includes(tileId)),
  ];
  // One made of pinned cards alone is in front as they were.
  const folder: TileFolder = { ...(old ?? { pinned: within.every((t) => t.pinned) || undefined }), id, name, pageId };
  return withFolders(
    state,
    gather(state.tiles, order, were[0] ?? tileIds[0]).map((t) => (tileIds.includes(t.id) ? put(t, id) : t.folderId === id ? put(t, undefined) : t)),
    old ? folders.map((f) => (f.id === id ? folder : f)) : [...folders, folder],
  );
}

/** Puts chats into a folder of their page, after those that are in it, or in front of them. */
export function putInFolder(state: AppState, tileIds: string[], folderId: string, isFirst = false): AppState {
  const { tiles, folders = [] } = state;
  const folder = folders.find((f) => f.id === folderId);
  if (!folder) return state;
  const within = tiles.filter((t) => isIn(t, folder) && !tileIds.includes(t.id)).map((t) => t.id);
  const placed = gather(tiles, isFirst ? [...tileIds, ...within] : [...within, ...tileIds], within[0]);
  return withFolders(state, placed.map((t) => (tileIds.includes(t.id) ? put(t, folderId) : t)), folders);
}

/** Takes a chat out of its folder. It stands right after it then. */
export function takeOut(state: AppState, tileId: string): AppState {
  const { tiles, folders = [] } = state;
  const folder = folders.find((f) => tiles.some((t) => t.id === tileId && isIn(t, f)));
  if (!folder) return state;
  const within = tiles.filter((t) => isIn(t, folder)).map((t) => t.id);
  const placed = gather(tiles, [...within.filter((id) => id !== tileId), tileId], within[0]);
  return withFolders(state, placed.map((t) => (t.id === tileId ? put(t, undefined) : t)), folders);
}

/** Takes a folder apart. What was in it stays on the page. */
export function removeFolder(state: AppState, id: string): AppState {
  const { tiles, folders = [] } = state;
  return {
    ...withFolders(state, tiles.map((t) => (t.folderId === id ? put(t, undefined) : t)), folders.filter((f) => f.id !== id)),
    ...forgetPicks(state, [`one:${id}`]),
  };
}

/** Moves a chat, or a folder with all that is in it, to a page. A chat that was in a folder is out of it then, on the same page too. */
export function moveCard(state: AppState, id: string, pageId: string): AppState {
  const { tiles, folders = [] } = state;
  const folder = folders.find((f) => f.id === id);
  if (tiles.some((t) => t.id === id && t.pageId === pageId)) return takeOut(state, id);
  if (!folder) return withFolders(state, tiles.map((t) => (t.id === id ? { ...put(t, undefined), pageId } : t)), folders);
  return withFolders(
    state,
    tiles.map((t) => (isIn(t, folder) ? { ...t, pageId } : t)),
    folders.map((f) => (f === folder ? { ...f, pageId } : f)),
  );
}

/** Pins a card in front of the others, or lets it go again. */
export const togglePinned = (state: AppState, id: string): AppState => ({
  ...state,
  tiles: state.tiles.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t)),
  folders: state.folders?.map((f) => (f.id === id ? { ...f, pinned: !f.pinned || undefined } : f)),
});

/** Makes saved folders safe to use, once the pages are. */
export function cleanFolders(state: AppState): AppState {
  const { tiles, pages } = state;
  const known = (Array.isArray(state.folders) ? state.folders : []).flatMap((f: Partial<TileFolder> | null): TileFolder[] => {
    if (typeof f?.id !== 'string' || typeof f.pageId !== 'string') return [];
    const pageId = pages.length === 0 || pages.some((p) => p.id === f.pageId) ? f.pageId : pages[0].id;
    return [{ id: f.id, name: (typeof f.name === 'string' && f.name.trim()) || undefined, pageId, pinned: f.pinned ? true : undefined }];
  });
  return withFolders(
    state,
    tiles.map((t) => (t.folderId === undefined || known.some((f) => isIn(t, f)) ? t : put(t, undefined))),
    known,
  );
}
