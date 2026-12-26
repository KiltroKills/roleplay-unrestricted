import type { Fill, OwnLook, Theme } from '../types';
import { FONTS } from '../data/fonts';
import { cleanFill } from './looks';
import { BUTTONS, insideOf, partById, PARTS, SWAP_ICONS, type Part, type Piece, type PieceKind } from './parts';

/**
 * The looks that parts have by themselves. Each is kept under a key that says
 * which part, how far it goes, which piece, and when: `create|all|words|hover`.
 */
export type PartState = 'normal' | 'open' | 'hover' | 'pressed';
/** All of a part, others like it by their place in its `likes`, all on one page of Home, or a single one by its id. */
export type Scope = 'all' | `like${number}` | `page:${string}` | `one:${string}`;

export interface OwnPlace {
  part: string;
  scope: Scope;
  piece: string;
  state: PartState;
}

export const ownKey = ({ part, scope, piece, state }: OwnPlace) => [part, scope, piece, state].join('|');

export function readOwnKey(key: string): (OwnPlace & { at: Part; inside: Piece }) | null {
  const [id, scope, pieceId, state, ...more] = key.split('|');
  const at = partById(id);
  const inside = at?.pieces.find((p) => p.id === pieceId);
  if (!at || !inside || more.length > 0) return null;
  const isScope =
    scope === 'all' ||
    (/^one:[\w-]{1,80}$/.test(scope) && !!at.one) ||
    (/^page:[\w-]{1,80}$/.test(scope) && !!at.isOnPages) ||
    (/^like\d$/.test(scope) && !!at.likes?.[Number(scope[4])]);
  const isState =
    state === 'normal' || (state === 'open' && !!at.open) || (['hover', 'pressed'].includes(state) && !!at.isPressed);
  if (!isScope || !isState) return null;
  return { part: id, scope: scope as Scope, piece: pieceId, state: state as PartState, at, inside };
}

/**
 * Whether it can be taken off the page. Never what holds the way back to it, and
 * never a whole group of parts, since the ones that have to stay can be among them.
 */
export const canHide = (part: Part, piece: Piece, scope: Scope): boolean =>
  !scope.startsWith('like') &&
  !piece.stays &&
  !piece.inside.includes('::') &&
  // The menu says which of its rows show.
  !(piece === part.pieces[0] && (part.stays || part.id === 'rows'));

/** Whether it takes a height of its own. Cards stand in even rows, so a single one does not. */
export const canBeTall = (part: Part, scope: Scope): boolean => !(part.isOnPages && scope.startsWith('one:'));

/* ---------- What each kind takes ---------- */

type NumberOption = {
  [K in keyof OwnLook]-?: NonNullable<OwnLook[K]> extends number ? K : never;
}[keyof OwnLook];

export const OWN_RANGE: Record<NumberOption, { min: number; max: number; start: number }> = {
  clear: { min: 0, max: 100, start: 0 },
  blur: { min: 0, max: 30, start: 0 },
  dim: { min: 0, max: 100, start: 0 },
  zoom: { min: 100, max: 400, start: 100 },
  up: { min: 0, max: 100, start: 50 },
  speed: { min: 25, max: 200, start: 100 },
  edgeWidth: { min: 1, max: 12, start: 2 },
  height: { min: 16, max: 160, start: 40 },
  side: { min: 0, max: 48, start: 0 },
  around: { min: 0, max: 40, start: 0 },
  frame: { min: 0, max: 24, start: 0 },
  tall: { min: 70, max: 200, start: 134 },
  size: { min: 8, max: 96, start: 16 },
  weight: { min: 300, max: 800, start: 400 },
  spacing: { min: -5, max: 30, start: 0 },
  strength: { min: 5, max: 100, start: 50 },
  line: { min: 1, max: 4, start: 2 },
  shine: { min: 0, max: 20, start: 0 },
  ring: { min: 0, max: 8, start: 0 },
  light: { min: 20, max: 180, start: 100 },
  contrast: { min: 40, max: 200, start: 100 },
  vivid: { min: 0, max: 250, start: 100 },
  warm: { min: 0, max: 100, start: 0 },
};
export const MAX_CORNER = 60;
export const SAYS_LIMIT = 60;

const CHOICES: { [K in keyof OwnLook]?: readonly NonNullable<OwnLook[K]>[] } = {
  edge: ['none', 'line', 'dashes', 'shadow', 'glow'],
  align: ['left', 'middle', 'right'],
  move: ['fade', 'slide', 'pop', 'pulse'],
  form: ['normal', 'italic', 'capitals'],
  effect: ['shadow', 'outline', 'glow', 'raised', 'pressed'],
  shape: ['round', 'soft', 'square'],
  hide: [true],
};

const FILL = ['fill', 'color', 'clear', 'blur', 'dim', 'zoom', 'up', 'speed'] as const;
/** Every option of a kind, in the order they are kept in. */
const TAKES: Record<PieceKind, readonly (keyof OwnLook)[]> = {
  box: [...FILL, 'edge', 'edgeWidth', 'edgeColor', 'corners', 'height', 'side', 'around', 'frame', 'tall', 'align', 'move', 'hide'],
  words: ['says', 'fill', 'color', 'zoom', 'up', 'speed', 'font', 'size', 'weight', 'spacing', 'form', 'effect', 'strength', 'hide'],
  icon: ['icon', 'color', 'size', 'line', 'shine', 'hide'],
  picture: ['shape', 'size', 'ring', 'ringColor', 'light', 'contrast', 'vivid', 'warm', 'blur', 'zoom', 'up', 'hide'],
};

/* ---------- Keeping it valid ---------- */

const HEX = /^#[0-9a-f]{6}$/;
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object';
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const within = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));

function cleanOption(key: keyof OwnLook, value: unknown): unknown {
  if (value === undefined || value === null) return undefined;
  if (key === 'fill') return value === 'none' ? value : cleanFill(value);
  if (key === 'says') {
    // Nothing typed is not the same as left alone, so an empty one is dropped.
    return typeof value === 'string' && value.trim() ? value.slice(0, SAYS_LIMIT) : undefined;
  }
  if (key === 'icon') return SWAP_ICONS.includes(String(value)) ? value : undefined;
  if (key === 'font') return FONTS.find((f) => f.id === value)?.id;
  if (key === 'color' || key === 'edgeColor' || key === 'ringColor') return HEX.test(String(value)) ? value : undefined;
  if (key === 'corners') {
    const corner = (n: number) => within(n, 0, MAX_CORNER);
    if (isNumber(value)) return corner(value);
    return Array.isArray(value) && value.length === 4 && value.every(isNumber) ? value.map(corner) : undefined;
  }
  const choices = CHOICES[key] as readonly unknown[] | undefined;
  if (choices) return choices.includes(value) ? value : undefined;
  const range = OWN_RANGE[key as keyof typeof OWN_RANGE];
  return range && isNumber(value) ? within(value, range.min, range.max) : undefined;
}

/** Drops anything unknown. Keys and options come out in a fixed order, so two can be compared as text. */
export function cleanOwn(raw: unknown): Theme['own'] {
  if (!isRecord(raw)) return undefined;
  const out: NonNullable<Theme['own']> = {};
  for (const key of Object.keys(raw).sort()) {
    const place = readOwnKey(key);
    const from = raw[key];
    if (!place || !isRecord(from)) continue;
    const look: Record<string, unknown> = {};
    for (const option of TAKES[place.inside.kind]) {
      const value = cleanOption(option, from[option]);
      if (value !== undefined) look[option] = value;
    }
    if (place.state !== 'normal' || !canHide(place.at, place.inside, place.scope)) delete look.hide;
    if (place.state !== 'normal' || !canBeTall(place.at, place.scope)) delete look.tall;
    if (Object.keys(look).length > 0) out[key] = look as OwnLook;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/* ---------- Reading and changing ---------- */

type Own = NonNullable<Theme['own']>;

const optionsIn = (own: Own | undefined, part?: string) =>
  Object.entries(own ?? {}).filter(([key]) => !part || key.startsWith(`${part}|`));

/** How many options are picked, for one part or for all of them. */
export const countOwn = ({ own }: Theme, part?: string) =>
  optionsIn(own, part).reduce((sum, [, look]) => sum + Object.keys(look).length, 0);

export const withoutOwn = (theme: Theme, part: string): Theme => ({
  ...theme,
  own: Object.fromEntries(Object.entries(theme.own ?? {}).filter(([key]) => !key.startsWith(`${part}|`))),
});

/** The theme with some options of one piece changed. An option set to undefined goes back. */
export function withOwn(theme: Theme, place: OwnPlace, patch: OwnLook): Theme {
  const key = ownKey(place);
  return { ...theme, own: { ...theme.own, [key]: { ...theme.own?.[key], ...patch } } };
}

const startOf = (part: string, scope: Scope) => `${part}|${scope}|`;

/** Everything picked for one scope of a part, by piece and state. */
export function lookOfScope(theme: Theme, part: string, scope: Scope): Record<string, OwnLook> {
  const start = startOf(part, scope);
  return Object.fromEntries(
    Object.entries(theme.own ?? {}).flatMap(([key, look]) => (key.startsWith(start) ? [[key.slice(start.length), look]] : [])),
  );
}

/** Where picking starts: with the narrowest look the part has there, since that is the one on show. */
export function firstScope(theme: Theme, part: Part, { own, page }: { own?: string; page?: string }): Scope {
  const narrow: Scope[] = [
    ...(part.one && own ? [`one:${own}` as const] : []),
    ...(part.isOnPages && page ? [`page:${page}` as const] : []),
  ];
  // Other words or another icon always belong to a single one, and say nothing about the rest.
  const isWorn = ({ says, icon, ...look }: OwnLook) => Object.keys(look).length > 0;
  return narrow.find((scope) => Object.values(lookOfScope(theme, part.id, scope)).some(isWorn)) ?? 'all';
}

/** The theme without what was picked for these alone, for when they are gone. */
export function withoutPicksFor(theme: Theme, scopes: Scope[]): Theme {
  const gone = new Set<string>(scopes);
  return {
    ...theme,
    own: theme.own && Object.fromEntries(Object.entries(theme.own).filter(([key]) => !gone.has(key.split('|')[1]))),
  };
}

/** Moves what was picked for one scope over to another, on top of what that had. */
export function moveScope(theme: Theme, part: string, from: Scope, to: Scope): Theme {
  const moved = lookOfScope(theme, part, from);
  if (from === to || Object.keys(moved).length === 0) return theme;
  const own: Own = { ...theme.own };
  for (const [rest, look] of Object.entries(moved)) {
    delete own[startOf(part, from) + rest];
    const key = startOf(part, to) + rest;
    own[key] = { ...own[key], ...look };
  }
  return { ...theme, own };
}

/** Puts a copied look on a part. Pieces it does not have, its words and its icon are left alone. */
export function pasteLook(theme: Theme, part: Part, scope: Scope, copied: Record<string, OwnLook>): Theme {
  const own: Own = { ...theme.own };
  for (const [rest, look] of Object.entries(copied)) {
    const key = startOf(part.id, scope) + rest;
    if (!readOwnKey(key)) continue;
    const { says, icon, hide, ...worn } = look;
    own[key] = { ...own[key], ...worn };
  }
  return { ...theme, own };
}

/** What a piece says or shows in place of the app's own, for a single one first. */
function replaced<K extends 'says' | 'icon'>(theme: Theme, option: K, part: string, id: string | undefined): OwnLook[K] {
  const piece = partById(part)?.pieces.find((p) => (option === 'says' ? p.says : p.swaps));
  if (!theme.own || !piece) return undefined;
  const of = (scope: Scope) => theme.own?.[ownKey({ part, scope, piece: piece.id, state: 'normal' })]?.[option];
  return (id ? of(`one:${id}`) : undefined) ?? of('all');
}
export const saysOf = (theme: Theme, part: string, id?: string) => replaced(theme, 'says', part, id);
export const iconOf = (theme: Theme, part: string, id?: string) => replaced(theme, 'icon', part, id);

/** Whether a part is hidden altogether. */
export const isPartHidden = (theme: Theme, part: string) => {
  const first = partById(part)?.pieces[0];
  return !!first && !!theme.own?.[ownKey({ part, scope: 'all', piece: first.id, state: 'normal' })]?.hide;
};

export const chatPageLook = (theme: Theme): OwnLook | undefined => theme.own?.['chat-page|all|box|normal'];

/* ---------- Uploads ---------- */

const namesUpload = (fill: Fill | 'none' | undefined, id: string) =>
  !!fill && fill !== 'none' && fill.kind !== 'gradient' && fill.id === id;

/** Whether a look shows this image or video anywhere. */
export const usesUpload = ({ looks, own }: Theme, id: string) =>
  [...Object.values(looks ?? {}), ...Object.values(own ?? {})].some((look) => namesUpload(look?.fill, id));

/** The look with an image or video taken off everything that has it. */
export function withoutUpload(theme: Theme, id: string): Pick<Theme, 'looks' | 'own'> {
  const strip = <T extends { fill?: Fill | 'none' }>(all: Partial<Record<string, T>> | undefined) =>
    Object.fromEntries(
      Object.entries(all ?? {}).map(([key, look]) => [key, look && namesUpload(look.fill, id) ? { ...look, fill: undefined } : look]),
    );
  return { looks: strip(theme.looks) as Theme['looks'], own: strip(theme.own) as Theme['own'] };
}

/* ---------- Rows of Customize that are about the same thing ---------- */

const EDGE = ['edge', 'edgeWidth', 'edgeColor'] as const;
/** "All buttons" is what the Buttons row is about. A button picked by itself stays an exception. */
const ALL_BUTTONS = PARTS.flatMap(({ id, pieces, likes = [] }) =>
  likes.flatMap(({ where }, i) => (where === BUTTONS ? [`${id}|like${i}|${pieces[0].id}|normal`] : [])),
);

/** A row or slider, and the options here that would keep it from showing. */
const SAME: [change: (theme: Theme) => unknown, places: string[], options: readonly (keyof OwnLook)[]][] = [
  ...(
    [
      ['theirs', 'their'],
      ['yours', 'your'],
      ['composer', 'composer'],
    ] as const
  ).flatMap(([row, part]): (typeof SAME)[number][] => {
    const places = [`${part}|all|box|normal`];
    const options = (t: Theme) => t.looks?.[row]?.options;
    const levels = (t: Theme) => t.looks?.[row]?.levels;
    return [
      [(t) => [t[row], t.looks?.[row]?.fill, levels(t)?.clear, levels(t)?.blur, levels(t)?.dim, levels(t)?.speed], places, FILL],
      [(t) => [options(t)?.edge, levels(t)?.weight, t.looks?.[row]?.rim], places, EDGE],
      [(t) => [levels(t)?.corners, options(t)?.tail], places, ['corners']],
    ];
  }),
  [(t) => [t.buttons, t.looks?.buttons?.fill], ALL_BUTTONS, FILL],
  [(t) => [t.looks?.buttons?.options?.type, t.looks?.buttons?.levels], ALL_BUTTONS, [...FILL, ...EDGE]],
  [(t) => t.looks?.buttons?.options?.shape, ALL_BUTTONS, ['corners']],
  [(t) => t.messageSize, ['their|all|words|normal', 'your|all|words|normal'], ['size']],
  [(t) => t.faceSize, ['face|all|face|normal'], ['size']],
  [(t) => t.faceShape, ['face|all|face|normal'], ['shape']],
  [(t) => t.hiddenChat, ['face|all|face|normal', 'edit-chat|all|box|normal', 'change-behavior|all|box|normal', 'edit-memories|all|box|normal', 'reset-chat|all|box|normal'], ['hide']],
  [(t) => t.tileCorners, ['card|all|box|normal', 'create-tile|all|box|normal', 'roll-tile|all|box|normal', 'character-card|all|box|normal'], ['corners']],
  [(t) => t.tileNameSize, ['card|all|words|normal', 'character-card|all|words|normal'], ['size']],
  [(t) => t.hideTileNames, ['card|all|words|normal', 'character-card|all|words|normal'], ['hide']],
];

const isChanged = (read: (theme: Theme) => unknown, a: Theme, b: Theme) => JSON.stringify(read(a)) !== JSON.stringify(read(b));

/** What was picked for all messages, as a pick for each side. Only one of them may be about to change. */
function withSidesApart(own: Own): Own {
  const next: Own = {};
  // Those for one side come after, so they stay on top.
  for (const [key, look] of Object.entries(own)) {
    const rest = key.match(/^(?:their|your)\|like0\|(.*)$/)?.[1];
    if (rest) for (const side of ['their', 'your']) next[`${side}|all|${rest}`] = { ...next[`${side}|all|${rest}`], ...look };
  }
  for (const [key, look] of Object.entries(own)) {
    if (!/^(?:their|your)\|like0\|/.test(key)) next[key] = { ...next[key], ...look };
  }
  return next;
}

/** What was picked last counts: a row that is moved takes its options back from the part it is about. */
export function withRowsLast(before: Theme, after: Theme): Theme {
  // A change that is about the parts themselves leaves them as they are now.
  if (!after.own || isChanged((t) => t.own, before, after)) return after;
  const isOneSide = isChanged((t) => [t.theirs, t.looks?.theirs, t.yours, t.looks?.yours, t.messageSize], before, after);
  const own: Own = isOneSide ? withSidesApart(after.own) : { ...after.own };
  for (const [read, places, options] of SAME) {
    if (!isChanged(read, before, after)) continue;
    for (const place of places) {
      if (own[place]) own[place] = { ...own[place], ...Object.fromEntries(options.map((option) => [option, undefined])) };
    }
  }
  return { ...after, own };
}

/** The element of a piece that is on the page, for reading how it looks now. */
export function pieceElement(part: Part, piece: Piece | undefined, element: Element | null): Element | null {
  const from = element?.isConnected ? element : elementsOf(part)[0];
  if (!from) return null;
  return piece ? (insideOf(from, piece)[0] ?? null) : from;
}

/** A part's elements that can be seen, in the order of the page. */
export function elementsOf(part: Part): Element[] {
  return [...document.querySelectorAll(part.where)].filter((element) => {
    if (element.closest('.default-look') || getComputedStyle(element).visibility === 'hidden') return false;
    const { width, right, left } = element.getBoundingClientRect();
    return width > 0 && right > 0 && left < window.innerWidth;
  });
}
