import type { AppState } from '../types';
import { ALL_PRESET_CHARACTERS, createInitialState } from '../data/seed';

const STORAGE_KEY = 'any-character-ai-state-v5';

/** Raise this whenever the preset roster changes so returning visitors get the refreshed grid. */
const SEED_VERSION = 3;

const REMOVED_TILE_IDS = new Set([
  'tl-Yuna',
  'tl-Hana',
  'tl-Emma',
  'tl-Marcus',
  'tl-Amara',
  'tl-Priya',
  'tl-Ivy',
  'tl-Omar',
  'tl-Ren',
  'tl-Theo',
  'tl-Maddie',
  'tl-Lyra',
  'tl-g6',
  'tl-g7',
]);

const REMOVED_CHAT_IDS = new Set([
  'chat-yuna',
  'chat-hana',
  'chat-emma',
  'chat-marcus',
  'chat-amara',
  'chat-priya',
  'chat-ivy',
  'chat-omar',
  'chat-ren',
  'chat-theo',
  'chat-maddie',
  'chat-lyra',
  'chat-emma-marcus',
  'chat-coast-trip',
]);

const REMOVED_ASSET_RE = new RegExp('(?:^|/)assets/tiles/(?:web/|(?:yuna|hana|emma|marcus|amara|priya|ivy|omar|ren|theo|maddie|lyra)\\.jpg$)', 'i');

function isRetiredAsset(src: string | undefined): boolean {
  return Boolean(src && REMOVED_ASSET_RE.test(src));
}

function isRemovedTile(tileId: string): boolean {
  return tileId.startsWith('tl-web-') || REMOVED_TILE_IDS.has(tileId);
}

/**
 * Migrates returning visitors onto the refreshed preset roster: removes retired
 * preset tiles/chats (and any custom entries referencing deleted tile assets),
 * inserts newly added presets in order, and preserves valid user-created chats,
 * characters, pins, gems and settings.
 */
function syncPresets(saved: AppState): AppState {
  if ((saved.seedVersion ?? 1) >= SEED_VERSION) return saved;
  const fresh = createInitialState();
  const freshTileIds = new Set(fresh.tiles.map((t) => t.id));
  const freshChatById = new Map(fresh.chats.map((c) => [c.id, c]));

  const removedWebChatIds = new Set(
    saved.tiles.filter((t) => t.id.startsWith('tl-web-')).map((t) => t.chatId),
  );

  // Preserve valid custom tiles and pin/label state from kept preset tiles
  const savedTileById = new Map(saved.tiles.map((t) => [t.id, t]));
  const customTiles = saved.tiles.filter(
    (t) =>
      !freshTileIds.has(t.id) &&
      !isRemovedTile(t.id) &&
      !t.photos.some((p) => isRetiredAsset(p)),
  );

  // Rebuild tiles: user's custom tiles first, then fresh preset tiles (preserving any pin/rename)
  const mergedPresetTiles = fresh.tiles.map((t) => {
    const prev = savedTileById.get(t.id);
    if (!prev) return t;
    return { ...t, pinned: prev.pinned, label: prev.label };
  });
  const tiles = [...customTiles, ...mergedPresetTiles];

  // Keep valid user-created and active chats while stripping retired preset or broken-asset chats
  const keptChats = saved.chats.filter(
    (c) =>
      !REMOVED_CHAT_IDS.has(c.id) &&
      !removedWebChatIds.has(c.id) &&
      !(c.homeTileId && isRemovedTile(c.homeTileId)) &&
      !c.avatars.some((a) => isRetiredAsset(a)),
  );
  const keptChatIds = new Set(keptChats.map((c) => c.id));
  const addedChats = fresh.chats.filter((c) => !keptChatIds.has(c.id));
  const chats = [
    ...keptChats.map((c) => {
      const updated = freshChatById.get(c.id);
      return updated && c.section === 'tile-only' ? { ...updated } : c;
    }),
    ...addedChats,
  ];

  // Prune any retired-asset entries from characters and previousUploads
  const characters = (saved.characters ?? []).filter(
    (c) => !isRetiredAsset(c.photo) && !isRetiredAsset(c.face),
  );
  const customUploads = (saved.previousUploads ?? []).filter(
    (c) =>
      c.isUserCreated &&
      !ALL_PRESET_CHARACTERS[c.id] &&
      !isRetiredAsset(c.photo) &&
      !isRetiredAsset(c.face),
  );
  const previousUploads = [...customUploads, ...fresh.previousUploads];

  return {
    ...saved,
    characters: characters.length > 0 ? characters : fresh.characters,
    tiles,
    chats,
    previousUploads,
    seedVersion: SEED_VERSION,
  };
}

/** Keeps the New chat picker in sync with current presets while preserving valid user-created uploads. */
function syncPickerPresets(saved: AppState): AppState {
  const uploads = saved.previousUploads ?? [];
  const validExisting = uploads.filter(
    (c) =>
      (c.isUserCreated || Boolean(ALL_PRESET_CHARACTERS[c.id])) &&
      !isRetiredAsset(c.photo) &&
      !isRetiredAsset(c.face),
  );
  const have = new Set(validExisting.map((c) => c.id));
  const added = createInitialState().previousUploads.filter((c) => !have.has(c.id));
  if (validExisting.length === uploads.length && added.length === 0) return saved;
  return { ...saved, previousUploads: [...validExisting, ...added] };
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
    return syncPickerPresets(syncPresets(parsed));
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
