import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import type { HomeTile } from '../types';
import { moveItem } from './arrange';
import { glide, settle } from './glide';

/** How far a mouse goes before a press counts as a drag. */
export const DRAG_START = 5;
/** How long a finger rests on a tile before it lifts, and how far it may stray until then. */
export const HOLD_MS = 280;
export const HOLD_SLACK = 10;
/** A click this soon after a drop belongs to the drag, not to the tile under it. */
export const QUIET_MS = 350;
/** How much further than halfway to the next place a tile has to go, so that one held in between does not keep changing its mind. */
const STICK = 0.1;
/** How near a folder, in places, a tile has to be held to go into it. Nearer than this it would otherwise step aside. */
const INTO = 0.5 - STICK;
/** The strip at the top and bottom of the grid that scrolls it, and its top speed per frame. */
const SCROLL_EDGE = 64;
const SCROLL_SPEED = 16;

export interface TileGrid {
  cols: number;
  /** Tile height plus row gap. */
  pitch: number;
  /** Cells before the first tile. */
  lead: number;
  cells: number;
}

/** The tile in hand. Offsets are from the grid's own corner. */
export interface TileDrag {
  id: string;
  /** The cell it was taken from, and its place in the run before and now. */
  cell: number;
  from: number;
  to: number;
  /** The page whose tab it is over. */
  tab: string | null;
  /** The folder it would go into. */
  into: string | null;
  x0: number;
  pitchX: number;
  width: number;
  height: number;
  /** Where in the tile it is held. */
  hold: { x: number; y: number };
}

interface Press {
  pointer: number;
  isMouse: boolean;
  tile: HTMLElement;
  start: { x: number; y: number };
  at: { x: number; y: number };
  timer: number;
  drag: TileDrag | null;
  /** The place in the grid it is over. */
  over: { col: number; row: number };
}

interface TileDragOptions {
  scroll: RefObject<HTMLElement | null>;
  grid: RefObject<HTMLDivElement | null>;
  /** Null until the grid is measured. */
  layout: TileGrid | null;
  /** The run of tiles as shown, pinned ones first. */
  tiles: Pick<HomeTile, 'id' | 'pinned'>[];
  isOn: boolean;
  /** On Home: the page on show, whose own tab takes no drops. */
  page?: string;
  indexAt: (cell: number) => number;
  onReorder: (order: string[], movedId: string) => void;
  onDropOnTab?: (tileId: string, tab: string) => void;
  /** The folder at this place in the run, if the tile in hand can go into it. */
  folderAt?: (index: number, tileId: string) => string | undefined;
  onDropInto?: (tileId: string, folderId: string) => void;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const stay = (was: number, wanted: number) => (Math.abs(wanted - was) <= 0.5 + STICK ? was : Math.round(wanted));
const middle = (box: DOMRect) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });

/**
 * Moves tiles around the grid, on Home and in Profile. A mouse drags one
 * straight away, a finger after a short hold, so a swipe still scrolls. Shift
 * and an arrow key do the same one step at a time. Dropped on a page's tab, a
 * tile moves to that page.
 */
export function useTileDrag(options: TileDragOptions) {
  const [drag, setDrag] = useState<TileDrag | null>(null);
  const press = useRef<Press | null>(null);
  const quietUntil = useRef(0);
  /** Where each tile was seen before a change, so it can glide to its new place. */
  const seen = useRef<{ spots: Map<Element, DOMRect>; held?: { id: string; box: DOMRect } } | null>(null);
  const now = useRef(options);
  now.current = options;

  const tilesInGrid = () => [...(now.current.grid.current?.querySelectorAll<HTMLElement>('[data-tile]') ?? [])];

  const rememberPlaces = (held?: { id: string; box: DOMRect }) => {
    seen.current = { spots: new Map(tilesInGrid().map((el) => [el, el.getBoundingClientRect()])), held };
  };

  /** Pinned tiles stay in front, so a tile moves only among its own kind. */
  const keepWithKind = (from: number, to: number) => {
    const { tiles } = now.current;
    const pinned = tiles.filter((t) => t.pinned).length;
    return tiles[from].pinned ? clamp(to, 0, pinned - 1) : clamp(to, pinned, tiles.length - 1);
  };

  const reorder = (from: number, to: number) => {
    const order = now.current.tiles.map((t) => t.id);
    now.current.onReorder(moveItem(order, from, to), order[from]);
  };

  useLayoutEffect(() => {
    const before = seen.current;
    if (!before || drag) return;
    seen.current = null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { held } = before;
    const all = tilesInGrid();
    settle(all);
    const glideFrom = (el: HTMLElement, from: DOMRect, extra: { start?: Keyframe; end?: Keyframe } = {}) => {
      const a = middle(from);
      const b = middle(el.getBoundingClientRect());
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 1 && !extra.start) return;
      glide(el, [
        { translate: `${a.x - b.x}px ${a.y - b.y}px`, ...extra.start },
        { translate: '0px 0px', ...extra.end },
      ]);
    };
    let landing: HTMLElement | undefined;
    for (const el of all) {
      if (held && el.dataset.tile === held.id) {
        landing = el;
        continue;
      }
      const spot = before.spots.get(el);
      if (spot) glideFrom(el, spot);
    }
    if (held && landing) glideFrom(landing, held.box, { start: { scale: 1.04, zIndex: 3 }, end: { scale: 1, zIndex: 3 } });
  });

  /** Puts the tile under the pointer, and works out where it would land. */
  const follow = () => {
    const held = press.current;
    const { grid, layout } = now.current;
    if (!held?.drag || !grid.current || !layout) return;
    const { drag: last, tile, at } = held;
    const { cols, pitch, lead, cells } = layout;
    const box = grid.current.getBoundingClientRect();
    const left = at.x - box.left - last.hold.x;
    const top = at.y - box.top - last.hold.y;
    const homeLeft = last.x0 + (last.cell % cols) * last.pitchX;
    const homeTop = Math.floor(last.cell / cols) * pitch;
    tile.style.translate = `${left - homeLeft}px ${top - homeTop}px`;

    const under = document.elementFromPoint(at.x, at.y);
    const overTab = under?.closest<HTMLElement>('[data-tab]')?.dataset.tab ?? null;
    const tab = overTab === now.current.page ? null : overTab;
    const spotNow = { col: clamp((left - last.x0) / last.pitchX, 0, cols - 1), row: Math.max(0, top / pitch) };
    const col = stay(held.over.col, spotNow.col);
    const row = stay(held.over.row, spotNow.row);
    held.over = { col, row };
    const cell = Math.min(cells - 1, row * cols + col);
    // Over the row of tabs it is not on its way to a place in the grid.
    const isOverTabs = !!under?.closest('.home-pages');
    // By where the folder is while nothing steps aside, so that it does not come and go under the tile.
    const near = { col: Math.round(spotNow.col), row: Math.round(spotNow.row) };
    const spot = near.row * cols + near.col;
    const isOnSpot = Math.max(Math.abs(spotNow.col - near.col), Math.abs(spotNow.row - near.row)) <= INTO;
    const into =
      (!isOverTabs && isOnSpot && spot >= lead && spot < cells && now.current.folderAt?.(now.current.indexAt(spot), last.id)) || null;
    const to = isOverTabs || into ? last.from : keepWithKind(last.from, cell < lead ? 0 : now.current.indexAt(cell));
    if (to === last.to && tab === last.tab && into === last.into) return;
    held.drag = { ...last, to, tab, into };
    setDrag(held.drag);
  };

  /** Scrolls the grid while a tile is held near its top or bottom. */
  const scrollAtEdge = () => {
    const held = press.current;
    const scroll = now.current.scroll.current;
    const grid = now.current.grid.current;
    if (!held || !scroll || !grid) return;
    // Lifting a tile that is already near an edge does not set it off.
    if (Math.hypot(held.at.x - held.start.x, held.at.y - held.start.y) < 16) return;
    const box = scroll.getBoundingClientRect();
    const tabs = [...scroll.querySelectorAll('.home-pages')].at(-1)?.getBoundingClientRect();
    const top = Math.max(box.top, tabs?.bottom ?? 0);
    // Phones have the dock at the bottom, and the padding makes room for it.
    const padding = parseFloat(getComputedStyle(scroll).paddingBottom);
    const bottom = box.bottom - padding;
    const { y } = held.at;
    const pull = y > bottom ? y - bottom : y >= top - 4 && y < top + SCROLL_EDGE ? y - top - SCROLL_EDGE : 0;
    // The tile in hand makes room to scroll below the last row, where there is nothing to drop it on.
    const left = Math.max(0, grid.getBoundingClientRect().bottom + padding - box.bottom);
    if (pull) scroll.scrollTop += Math.min(left, clamp(pull / SCROLL_EDGE, -1, 1) * SCROLL_SPEED);
  };

  const lift = () => {
    const held = press.current;
    const { grid, layout, tiles, indexAt } = now.current;
    if (!held || held.drag || !grid.current || !layout) return;
    window.clearTimeout(held.timer);
    const { tile, start } = held;
    // One that is taken up again right after it was dropped would first go on to its place.
    settle(tilesInGrid());
    const cell = Number(tile.dataset.cell);
    held.over = { col: cell % layout.cols, row: Math.floor(cell / layout.cols) };
    const from = indexAt(cell);
    const box = grid.current.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(grid.current).columnGap) || 0;
    const pitchX = tile.offsetWidth + gap;
    held.drag = {
      id: tiles[from].id,
      cell,
      from,
      to: from,
      tab: null,
      into: null,
      x0: tile.offsetLeft - (cell % layout.cols) * pitchX,
      pitchX,
      width: tile.offsetWidth,
      height: tile.offsetHeight,
      hold: { x: start.x - box.left - tile.offsetLeft, y: start.y - box.top - tile.offsetTop },
    };
    setDrag(held.drag);
  };

  const letGo = (isDropped: boolean) => {
    const held = press.current;
    press.current = null;
    if (!held) return;
    window.clearTimeout(held.timer);
    const last = held.drag;
    if (!last) return;
    quietUntil.current = performance.now() + QUIET_MS;
    rememberPlaces({ id: last.id, box: held.tile.getBoundingClientRect() });
    held.tile.style.translate = '';
    setDrag(null);
    if (!isDropped) return;
    if (last.tab !== null) now.current.onDropOnTab?.(last.id, last.tab);
    else if (last.into !== null) now.current.onDropInto?.(last.id, last.into);
    else if (last.to !== last.from) reorder(last.from, last.to);
  };

  const live = useRef({ follow, scrollAtEdge, lift, letGo });
  live.current = { follow, scrollAtEdge, lift, letGo };

  useEffect(() => {
    const onMove = (e: globalThis.PointerEvent) => {
      const held = press.current;
      if (!held || held.pointer !== e.pointerId) return;
      held.at = { x: e.clientX, y: e.clientY };
      if (held.drag) return;
      const moved = Math.hypot(held.at.x - held.start.x, held.at.y - held.start.y);
      if (held.isMouse && moved >= DRAG_START) live.current.lift();
      // A finger that moves first is scrolling.
      else if (!held.isMouse && moved > HOLD_SLACK) live.current.letGo(false);
    };
    const onUp = (e: globalThis.PointerEvent) => {
      const held = press.current;
      if (held?.pointer !== e.pointerId) return;
      held.at = { x: e.clientX, y: e.clientY };
      live.current.follow();
      live.current.letGo(true);
    };
    const onCancel = (e: globalThis.PointerEvent) => {
      if (press.current?.pointer === e.pointerId) live.current.letGo(false);
    };
    // Holds the page still under a finger that has a tile. It has to be there before the touch starts.
    const onTouchMove = (e: TouchEvent) => {
      if (press.current?.drag && e.cancelable) e.preventDefault();
    };
    const scroll = now.current.scroll.current;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    scroll?.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      live.current.letGo(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      scroll?.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  const isDragging = drag !== null;
  useEffect(() => {
    if (!isDragging) return;
    let frame = requestAnimationFrame(function step() {
      live.current.scrollAtEdge();
      live.current.follow();
      frame = requestAnimationFrame(step);
    });
    // Escape puts the tile back.
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      live.current.letGo(false);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isDragging]);

  const tileAt = (target: EventTarget) =>
    target instanceof Element ? target.closest<HTMLElement>('[data-tile]') : null;

  return {
    drag,
    /** How far the tile in this cell steps aside for the one in hand. */
    shiftOf(cell: number, index: number): string | undefined {
      const cols = options.layout?.cols ?? 1;
      if (!drag || cell === drag.cell) return undefined;
      const { from, to } = drag;
      const next =
        index === from ? to : index > from && index <= to ? index - 1 : index < from && index >= to ? index + 1 : index;
      if (next === index) return undefined;
      const there = cell + next - index;
      const x = ((there % cols) - (cell % cols)) * drag.pitchX;
      const y = (Math.floor(there / cols) - Math.floor(cell / cols)) * (options.layout?.pitch ?? 0);
      return `${x}px ${y}px`;
    },
    handlers: {
      onPointerDown(e: PointerEvent) {
        const tile = tileAt(e.target);
        if (!options.isOn || !tile || e.button !== 0 || !e.isPrimary || e.ctrlKey) return;
        if ((e.target as Element).closest('.tile-act')) return;
        letGo(false);
        const start = { x: e.clientX, y: e.clientY };
        const isMouse = e.pointerType === 'mouse';
        press.current = {
          pointer: e.pointerId,
          isMouse,
          tile,
          start,
          at: start,
          timer: isMouse ? 0 : window.setTimeout(() => live.current.lift(), HOLD_MS),
          drag: null,
          over: { col: 0, row: 0 },
        };
      },
      onClickCapture(e: React.MouseEvent) {
        if (performance.now() > quietUntil.current) return;
        e.preventDefault();
        e.stopPropagation();
      },
      /** The browser drags pictures itself, and opens a menu on a long press. */
      onDragStart: (e: React.DragEvent) => e.preventDefault(),
      onContextMenu(e: React.MouseEvent) {
        if (press.current && !press.current.isMouse) e.preventDefault();
      },
      onKeyDown(e: KeyboardEvent) {
        const { isOn, layout, indexAt } = options;
        const tile = tileAt(e.target);
        if (!isOn || !layout || !tile || !e.shiftKey || press.current?.drag) return;
        const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -layout.cols, ArrowDown: layout.cols };
        const step = steps[e.key];
        if (!step) return;
        e.preventDefault();
        const from = indexAt(Number(tile.dataset.cell));
        const to = keepWithKind(from, from + step);
        if (to === from) return;
        rememberPlaces();
        reorder(from, to);
      },
    },
  };
}
