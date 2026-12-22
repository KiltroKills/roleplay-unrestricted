import type { AppState } from '../types';
import { createInitialState } from '../data/seed';

const STORAGE_KEY = 'any-character-ai-state-v5';

/** Raise this when presets are added, and list their tile prefix below. */
const SEED_VERSION = 2;
const ADDED_TILE_PREFIX = 'tl-web-';

/**
 * Gives a returning visitor the presets added since their last visit, each at
 * its place in the preset order. Their own chats, edits and deletions stay.
 */
function addNewPresets(saved: AppState): AppState {
  if ((saved.seedVersion ?? 1) >= SEED_VERSION) return saved;
  const fresh = createInitialState();
  const tiles = [...saved.tiles];
  const chatIds = new Set(saved.chats.map((c) => c.id));
  const chats = [...saved.chats];
  let last = -1;
  for (const tile of fresh.tiles) {
    const at = tiles.findIndex((t) => t.id === tile.id);
    if (at >= 0) {
      last = at;
      continue;
    }
    if (!tile.id.startsWith(ADDED_TILE_PREFIX)) continue;
    last += 1;
    tiles.splice(last, 0, tile);
    const chat = fresh.chats.find((c) => c.id === tile.chatId);
    if (chat && !chatIds.has(chat.id)) chats.push(chat);
  }
  return { ...saved, tiles, chats, seedVersion: SEED_VERSION };
}

/** The New chat picker has no delete, so a preset missing from a save is always a new one. */
function addNewPickerPresets(saved: AppState): AppState {
  const uploads = saved.previousUploads ?? [];
  const have = new Set(uploads.map((c) => c.id));
  const added = createInitialState().previousUploads.filter((c) => !have.has(c.id));
  return added.length > 0 ? { ...saved, previousUploads: [...uploads, ...added] } : saved;
}

export function loadState(): AppState {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('reset')) {
      localStorage.removeItem(STORAGE_KEY);
      return createInitialState();
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.tiles) || !Array.isArray(parsed.chats)) {
      return createInitialState();
    }
    return addNewPickerPresets(addNewPresets(parsed));
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    // Strip transient typing/streaming flags before persisting
    const clean: AppState = {
      ...state,
      seedVersion: SEED_VERSION,
      chats: state.chats.map((c) => ({
        ...c,
        messages: c.messages
          .filter((m) => !m.typing)
          .map((m) => ({
            ...m,
            streaming: false,
            media:
              m.media && m.media.status === 'generating'
                ? { ...m.media, status: 'done' }
                : m.media,
          })),
      })),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors (e.g. large user-uploaded data URLs)
  }
}

export function clearSavedState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
