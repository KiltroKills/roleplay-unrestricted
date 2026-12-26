import type { Character, ChatThread, HomeTile, TileFolder } from '../types';
import { pinnedFirst } from './arrange';
import { filledFolders, type FilledFolder } from './folders';
import { chatMatches } from './search';

/** A chat as a list shows it, with its tile on Home, which has its pin and its folder. */
export interface ChatLine {
  id: string;
  pinned?: boolean;
  chat: ChatThread;
  tile?: HomeTile;
  folder?: undefined;
}

/** What takes one place in a list of chats: a chat, or a folder of them. */
export type ChatRow = ChatLine | { id: string; pinned?: boolean; folder: FilledFolder; lines: ChatLine[]; chat?: undefined };

/** What the icons in a row do. A chat's folder and pin are those of its tile. */
export interface ChatRowActions {
  onFolder: (tileId: string) => void;
  onEditChat: (chatId: string) => void;
  /** Of a tile or a folder. */
  onTogglePin: (id: string) => void;
  onRemoveChat: (chatId: string) => void;
  onEditFolder: (folderId: string) => void;
  onRemoveFolder: (folderId: string) => void;
}

/** Pinned ones first, and otherwise as the chats come. A folder of any page stands where the first of its chats does. */
export function chatRows(chats: ChatThread[], tiles: HomeTile[], folders?: TileFolder[]): ChatRow[] {
  const tileOf = new Map(tiles.map((t) => [t.chatId, t]));
  const folderOf = new Map(filledFolders(tiles, folders).flatMap((f) => f.tiles.map((t) => [t.id, f] as const)));
  const lines = chats.map((chat): ChatLine => {
    const tile = tileOf.get(chat.id);
    return { id: chat.id, pinned: tile?.pinned, chat, tile };
  });
  const within = new Map<string, ChatLine[]>();
  const rows = lines.flatMap((line): ChatRow[] => {
    const folder = line.tile && folderOf.get(line.tile.id);
    if (!folder) return [line];
    const known = within.get(folder.id);
    if (known) {
      known.push(line);
      return [];
    }
    within.set(folder.id, [line]);
    return [{ id: folder.id, pinned: folder.pinned, folder, lines: [] }];
  });
  return pinnedFirst(rows.map((row) => (row.folder ? { ...row, lines: pinnedFirst(within.get(row.id) ?? []) } : row)));
}

/** The chats of these rows, in the order of their ids. A folder takes all that is in it along. */
export function chatIdsOf(rows: ChatRow[], order: string[]): string[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return order.flatMap((id) => {
    const row = byId.get(id);
    return row?.folder ? row.lines.map((line) => line.id) : [id];
  });
}

/** By what a chat list finds, or by the name of the folder it is in. `q` is trimmed and in lower case. */
export function findChats(chats: ChatThread[], characters: Character[], tiles: HomeTile[], folders: TileFolder[] | undefined, q: string): ChatThread[] {
  const named = new Set((folders ?? []).filter((f) => f.name?.toLowerCase().includes(q)).map((f) => f.id));
  const inNamed = new Set(tiles.filter((t) => t.folderId && named.has(t.folderId)).map((t) => t.chatId));
  return chats.filter((c) => inNamed.has(c.id) || chatMatches(c, characters, q));
}
