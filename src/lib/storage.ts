import type { AppState, Character } from '../types';
import { createInitialState } from '../data/seed';
import { allCharacters, withCopyNames, withoutLeftOvers, withoutTwins } from './cast';
import { settleChat, withBehavior, withGreetings, withTime } from './chats';
import { cleanFolders } from './folders';
import { formatTileLabel } from './format';
import { withMemories } from './memories';
import { withNamesApart } from './looks';
import { cleanPages } from './pages';
import { withPlaceLooks } from './places';

const STORAGE_KEY = 'any-character-ai-state-v5';

/** Raise this whenever saved state from an older version needs cleaning up on load. */
const SEED_VERSION = 8;
/** From this one on, the built-in characters are gone. */
const NO_BUILT_INS = 4;
/** From this one on, names have a look of their own. */
const NAMES_APART = 5;
/** From this one on, Home is one of the pages. */
const HOME_IS_A_PAGE = 6;
/** From this one on, a chat's backgrounds can be a colour or a gradient too. */
const PLACES_HAVE_LOOKS = 7;
/** From this one on, a page's background is on that page alone, and the app has one too. */
const PAGES_STAND_ALONE = 8;

/** Chats started without a scene used to be saved with this one, about two built-in characters. */
const BUILT_IN_SCENE = 'Summer party at a cliffside villa in Positano.';

/** Marks a place that points into the list of saved photos. */
const PHOTO_REF = '\u0000photo:';

/** One photo is used by its character, chats and tiles, so each is written once. */
function pack(state: AppState): string {
  const photos: string[] = [];
  const places = new Map<string, number>();
  const body = JSON.stringify(state, (_key, value: unknown) => {
    if (typeof value !== 'string' || !value.startsWith('data:')) return value;
    let at = places.get(value);
    if (at === undefined) {
      at = photos.push(value) - 1;
      places.set(value, at);
    }
    return PHOTO_REF + at;
  });
  return `{"photos":${JSON.stringify(photos)},"state":${body}}`;
}

/** Reads what `pack` wrote, and the plain state saved before it. */
function unpack(raw: string): AppState {
  const saved = JSON.parse(raw) as AppState | { photos: string[]; state: AppState };
  if (!('photos' in saved)) return saved;
  const { photos } = saved;
  return JSON.parse(JSON.stringify(saved.state), (_key, value: unknown) =>
    typeof value === 'string' && value.startsWith(PHOTO_REF)
      ? (photos[Number(value.slice(PHOTO_REF.length))] ?? '')
      : value,
  ) as AppState;
}

/** Uploaded photos are saved as data URLs. Built-in characters pointed at bundled files. */
function isUpload(src: string | undefined): boolean {
  return Boolean(src?.startsWith('data:'));
}

/**
 * The app once shipped with its own characters. Takes them out of a returning
 * visitor's saved state, along with their chats, tiles and media. Characters
 * the visitor uploaded stay, and so do gems and settings. A group chat that
 * mixed both kinds carries on with the uploaded ones.
 */
function removeBuiltInCharacters(saved: AppState): AppState {
  if ((saved.seedVersion ?? 1) >= NO_BUILT_INS) return saved;

  const allCharacters = [...(saved.previousUploads ?? []), ...(saved.characters ?? [])];
  const nameById = new Map(allCharacters.map((c) => [c.id, c.name]));
  const own = new Map(allCharacters.filter((c) => isUpload(c.photo)).map((c) => [c.id, c]));

  const castOf = (ids: string[]) =>
    ids.map((id) => own.get(id)).filter((c): c is Character => !!c);
  /** A label made from the old cast's names is made again; one the visitor typed stays. */
  const relabel = (label: string, ids: string[], cast: Character[]) =>
    label === formatTileLabel(ids.map((id) => nameById.get(id) ?? ''))
      ? formatTileLabel(cast.map((c) => c.name))
      : label;

  const chats = saved.chats.flatMap((chat) => {
    const cast = castOf(chat.characterIds);
    if (cast.length === 0) return [];
    const scene = chat.scene.startsWith(BUILT_IN_SCENE) ? '' : chat.scene;
    if (cast.length === chat.characterIds.length) return [{ ...chat, scene }];
    const messages = chat.messages.filter(
      (m) => m.role === 'user' || (m.characterId !== undefined && own.has(m.characterId)),
    );
    const speaker = chat.preview.split(': ')[0];
    return [
      {
        ...chat,
        scene,
        title: relabel(chat.title, chat.characterIds, cast),
        characterIds: cast.map((c) => c.id),
        avatars: cast.slice(0, 2).map((c) => c.face),
        messages,
        preview: cast.some((c) => c.name === speaker) ? chat.preview : 'Pick up where you left off.',
      },
    ];
  });
  const chatIds = new Set(chats.map((c) => c.id));

  const tiles = saved.tiles.flatMap((tile) => {
    const cast = castOf(tile.characterIds);
    if (cast.length === 0 || !chatIds.has(tile.chatId)) return [];
    if (cast.length === tile.characterIds.length) return [tile];
    const label = relabel(tile.label, tile.characterIds, cast);
    return [
      {
        ...tile,
        label,
        characterIds: cast.map((c) => c.id),
        photos: cast.map((c) => c.photo),
        isGroup: cast.length > 1,
        groupCount: cast.length > 1 ? cast.length : undefined,
      },
    ];
  });

  const ownByName = new Map([...own.values()].map((c) => [c.name, c]));
  const media = (saved.media ?? []).flatMap((item) => {
    if (item.kind === 'photo') return isUpload(item.src) ? [item] : [];
    const character = ownByName.get(item.characterName);
    return character ? [{ ...item, thumb: character.photo }] : [];
  });

  return {
    ...saved,
    characters: (saved.characters ?? []).filter((c) => own.has(c.id)),
    previousUploads: (saved.previousUploads ?? []).filter((c) => own.has(c.id)),
    tiles,
    chats,
    media,
    seedVersion: SEED_VERSION,
  };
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
    const parsed = unpack(raw);
    if (!parsed || !Array.isArray(parsed.tiles) || !Array.isArray(parsed.chats)) {
      return createInitialState();
    }
    const version = parsed.seedVersion ?? 1;
    const state = removeBuiltInCharacters(parsed);
    const chats = state.chats
      .map((c) => withMemories(withGreetings(withBehavior(withTime(c, state.characters)))))
      .map((c) => (version < PLACES_HAVE_LOOKS ? withPlaceLooks(c) : c));
    // Cleaned with the pages.
    const theme = version < NAMES_APART ? (withNamesApart(state.theme) as AppState['theme']) : state.theme;
    const whole = cleanFolders(
      cleanPages(
        withCopyNames(withoutLeftOvers({ ...state, personas: state.personas ?? [], chats, theme })),
        { isHomeApart: version < HOME_IS_A_PAGE, isSpread: version >= HOME_IS_A_PAGE && version < PAGES_STAND_ALONE },
      ),
    );
    try {
      return withoutTwins(whole);
    } catch {
      // Better somebody twice than everything gone.
      return whole;
    }
  } catch {
    return createInitialState();
  }
}

/** False when the browser has no room left for it. */
export function saveState(state: AppState): boolean {
  try {
    const clean: AppState = {
      ...state,
      seedVersion: SEED_VERSION,
      chats: state.chats.map((c) => settleChat(c, allCharacters(state))),
    };
    localStorage.setItem(STORAGE_KEY, pack(clean));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
