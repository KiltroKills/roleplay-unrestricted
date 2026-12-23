import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { moveItem } from './arrange';
import { DRAG_START, HOLD_MS, HOLD_SLACK, QUIET_MS } from './tileDrag';

/** The strip at the top and bottom of the menu that scrolls it, and its top speed per frame. */
const SCROLL_EDGE = 44;
const SCROLL_SPEED = 10;

interface Press {
  pointer: number;
  /** It is dragged as soon as it moves. Otherwise it has to be held first, and moving scrolls. */
  isMouse: boolean;
  item: HTMLElement;
  start: { x: number; y: number };
  at: { x: number; y: number };
  /** How far below its top the item is held. */
  hold: number;
  timer: number;
  isLifted: boolean;
  /** The place it would land in. */
  to: number;
  listening: AbortController;
}

interface MenuDragOptions {
  /** The menu, or another place with lists in it, which scrolls. */
  root: RefObject<HTMLElement | null>;
  isOn: boolean;
  /** What an item is dragged by, where it is not all of it. A finger does not have to hold it first. */
  handle?: string;
  /** What of that list is on show, in its new order. */
  onMove: (list: string, order: string[], movedId: string) => void;
}

/** Marks something as one of a list. It changes places only with the others of that list. */
export const inList = (list: string, id: string) => ({ 'data-list': list, 'data-id': id });

const keyOf = (item: HTMLElement) => `${item.dataset.list}/${item.dataset.id}`;

/**
 * Moves the parts of the menu up and down, and the greetings of a form. A mouse drags one straight away, a
 * finger after a short hold, so a swipe still scrolls. Shift and an arrow key do
 * the same one step at a time. Lists can be inside one another: a character moves
 * among the characters, and their title takes the whole list along.
 */
export function useMenuDrag(options: MenuDragOptions) {
  const press = useRef<Press | null>(null);
  const quietUntil = useRef(0);
  /** Where everything was seen before a change, so it can glide to its new place. */
  const seen = useRef<{ tops: Map<string, number>; held?: string } | null>(null);
  const refocus = useRef<string | null>(null);
  const [, redraw] = useState(0);
  const now = useRef(options);
  now.current = options;

  const items = () =>
    [...(now.current.root.current?.querySelectorAll<HTMLElement>('[data-list]') ?? [])].filter((el) => el.offsetHeight > 0);
  const listOf = (item: HTMLElement) => items().filter((el) => el.dataset.list === item.dataset.list);

  const remember = (held?: string) => {
    seen.current = { tops: new Map(items().map((el) => [keyOf(el), el.getBoundingClientRect().top])), held };
    redraw((n) => n + 1);
  };

  const move = (item: HTMLElement, from: number, to: number) => {
    const order = listOf(item).map((el) => el.dataset.id ?? '');
    now.current.onMove(item.dataset.list ?? '', moveItem(order, from, to), order[from]);
  };

  useLayoutEffect(() => {
    const before = seen.current;
    if (!before) return;
    seen.current = null;
    const all = items();
    // Moving something in the page takes the focus off it.
    const focused = refocus.current && all.find((el) => keyOf(el) === refocus.current);
    refocus.current = null;
    if (focused) (focused.matches('button') ? focused : focused.querySelector('button'))?.focus();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const shifts = new Map<Element, number>(
      all.map((el) => {
        const { top } = el.getBoundingClientRect();
        return [el, (before.tops.get(keyOf(el)) ?? top) - top];
      }),
    );
    for (const el of all) {
      // What is in a list that moves goes along with it.
      const outer = el.parentElement?.closest('[data-list]');
      const by = (shifts.get(el) ?? 0) - ((outer && shifts.get(outer)) ?? 0);
      if (Math.abs(by) < 1) continue;
      const zIndex = keyOf(el) === before.held ? 3 : 0;
      el.animate([{ translate: `0px ${by}px`, zIndex }, { translate: '0px 0px', zIndex }], {
        duration: 200,
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      });
    }
  });

  /** Puts the item under the pointer, and the others where they would be if it was dropped. */
  const follow = () => {
    const held = press.current;
    const root = now.current.root.current;
    if (!held?.isLifted || !root) return;
    const { item } = held;
    const list = listOf(item);
    const from = list.indexOf(item);
    // A reply can come in meanwhile and take the row away.
    if (from < 0) {
      letGo(false);
      return;
    }
    // Offsets leave out the shifts drawn during the drag, so the places stay put.
    const topOf = (el: HTMLElement) => el.offsetTop;
    const endOf = (el: HTMLElement) => el.offsetTop + el.offsetHeight;
    const height = item.offsetHeight;
    const wanted = held.at.y - held.hold - root.getBoundingClientRect().top - root.clientTop + root.scrollTop;
    const top = Math.max(topOf(list[0]), Math.min(endOf(list[list.length - 1]) - height, wanted));
    let to = from;
    list.forEach((el, i) => {
      const middle = (topOf(el) + endOf(el)) / 2;
      if (i < from && top < middle) to = Math.min(to, i);
      if (i > from && top + height > middle) to = i;
    });
    held.to = to;
    // The room it leaves behind, with the gap that goes with it.
    const up = from + 1 < list.length ? topOf(list[from + 1]) - topOf(item) : 0;
    const down = from > 0 ? endOf(item) - endOf(list[from - 1]) : 0;
    list.forEach((el, i) => {
      const by = i === from ? top - topOf(item) : i > from && i <= to ? -up : i < from && i >= to ? down : 0;
      el.style.translate = by ? `0px ${by}px` : '';
    });
  };

  /** Scrolls the menu while something is held near its top or bottom. */
  const scrollAtEdge = () => {
    const held = press.current;
    const root = now.current.root.current;
    // Lifting what is already near an edge does not set it off.
    if (!held || !root || Math.abs(held.at.y - held.start.y) < 16) return;
    const box = root.getBoundingClientRect();
    const top = box.top + SCROLL_EDGE;
    const bottom = box.bottom - SCROLL_EDGE - (root.querySelector<HTMLElement>('.sb-keep')?.offsetHeight ?? 0);
    // It stops at the end of the list, which is as far as the item goes.
    const list = listOf(held.item);
    const first = box.top - root.scrollTop + list[0]?.offsetTop;
    const last = list[list.length - 1];
    const end = box.top - root.scrollTop + last?.offsetTop + last?.offsetHeight;
    const { y } = held.at;
    const pull = y < top && first < top ? y - top : y > bottom && end > bottom ? y - bottom : 0;
    if (pull) root.scrollTop += Math.max(-1, Math.min(1, pull / SCROLL_EDGE)) * SCROLL_SPEED;
  };

  const letGo = (isDropped: boolean) => {
    const held = press.current;
    press.current = null;
    if (!held) return;
    window.clearTimeout(held.timer);
    held.listening.abort();
    if (!held.isLifted) return;
    quietUntil.current = performance.now() + QUIET_MS;
    const { item, to } = held;
    const from = listOf(item).indexOf(item);
    remember(keyOf(item));
    for (const el of items()) el.style.translate = '';
    delete item.dataset.held;
    delete now.current.root.current?.dataset.dragging;
    if (isDropped && from >= 0 && to !== from) move(item, from, to);
  };

  const lift = () => {
    const held = press.current;
    const root = now.current.root.current;
    if (!held || held.isLifted || !root) return;
    window.clearTimeout(held.timer);
    held.isLifted = true;
    held.to = listOf(held.item).indexOf(held.item);
    held.item.dataset.held = '';
    root.dataset.dragging = '';
    // Pressing the search box put the cursor in it.
    const { activeElement } = document;
    if (activeElement instanceof HTMLInputElement && held.item.contains(activeElement)) activeElement.blur();

    let frame = requestAnimationFrame(function step() {
      live.current.scrollAtEdge();
      live.current.follow();
      if (press.current === held) frame = requestAnimationFrame(step);
    });
    const { signal } = held.listening;
    signal.addEventListener('abort', () => cancelAnimationFrame(frame));
    // Escape puts it back.
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      live.current.letGo(false);
    };
    window.addEventListener('keydown', onKeyDown, { capture: true, signal });
  };

  const live = useRef({ follow, scrollAtEdge, lift, letGo });
  live.current = { follow, scrollAtEdge, lift, letGo };

  useEffect(() => {
    const onPointerMove = (e: globalThis.PointerEvent) => {
      const held = press.current;
      if (!held || held.pointer !== e.pointerId) return;
      held.at = { x: e.clientX, y: e.clientY };
      if (held.isLifted) return;
      const moved = Math.hypot(held.at.x - held.start.x, held.at.y - held.start.y);
      if (held.isMouse && moved >= DRAG_START) live.current.lift();
      // A finger that moves first is scrolling.
      else if (!held.isMouse && moved > HOLD_SLACK) live.current.letGo(false);
    };
    const onPointerUp = (e: globalThis.PointerEvent) => {
      const held = press.current;
      if (held?.pointer !== e.pointerId) return;
      held.at = { x: e.clientX, y: e.clientY };
      live.current.follow();
      live.current.letGo(true);
    };
    const onPointerCancel = (e: globalThis.PointerEvent) => {
      if (press.current?.pointer === e.pointerId) live.current.letGo(false);
    };
    // Holds the menu still under a finger that has something. It has to be there before the touch starts.
    const onTouchMove = (e: TouchEvent) => {
      if (press.current?.isLifted && e.cancelable) e.preventDefault();
    };
    const root = now.current.root.current;
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    root?.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      live.current.letGo(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      root?.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  const itemAt = (target: EventTarget) =>
    target instanceof Element ? target.closest<HTMLElement>('[data-list]') : null;

  return {
    /** Call it right before everything goes back, so that it glides there. */
    remember: () => remember(),
    handlers: {
      onPointerDown(e: PointerEvent) {
        const item = itemAt(e.target);
        if (!options.isOn || !item || e.button !== 0 || !e.isPrimary || e.ctrlKey) return;
        if (options.handle && !(e.target instanceof Element && e.target.closest(options.handle))) return;
        // What is typed in the search box can still be selected.
        if (e.target instanceof HTMLInputElement && e.target.value) return;
        letGo(false);
        const start = { x: e.clientX, y: e.clientY };
        const isMouse = e.pointerType === 'mouse' || !!options.handle;
        press.current = {
          pointer: e.pointerId,
          isMouse,
          item,
          start,
          at: start,
          hold: e.clientY - item.getBoundingClientRect().top,
          timer: isMouse ? 0 : window.setTimeout(() => live.current.lift(), HOLD_MS),
          isLifted: false,
          to: 0,
          listening: new AbortController(),
        };
      },
      /** The click that ends a drag opens nothing. */
      onClickCapture(e: React.MouseEvent) {
        if (performance.now() > quietUntil.current) return;
        quietUntil.current = 0;
        e.preventDefault();
        e.stopPropagation();
      },
      /** The browser drags pictures itself, and opens a menu on a long press. */
      onDragStart: (e: React.DragEvent) => e.preventDefault(),
      onContextMenu(e: React.MouseEvent) {
        if (press.current && !press.current.isMouse) e.preventDefault();
      },
      onKeyDown(e: KeyboardEvent) {
        const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
        const item = itemAt(e.target);
        if (!options.isOn || !step || !e.shiftKey || !item || press.current?.isLifted) return;
        if (e.target instanceof HTMLInputElement) return;
        if (options.handle && !(e.target instanceof Element && e.target.closest(options.handle))) return;
        const list = listOf(item);
        const from = list.indexOf(item);
        if (!list[from + step]) return;
        e.preventDefault();
        remember();
        refocus.current = keyOf(item);
        move(item, from, from + step);
      },
    },
  };
}
