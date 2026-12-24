import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { moveItem } from './arrange';
import { glide, settle } from './glide';
import { DRAG_START, HOLD_MS, HOLD_SLACK, QUIET_MS } from './tileDrag';

/** The strip at each end of the row that scrolls it, and its speed per frame. */
const SCROLL_EDGE = 40;
const SCROLL_SPEED = 8;

/** The tab in hand: its place before and now, how far it has moved, and the room it takes. */
interface TabDrag {
  from: number;
  to: number;
  by: number;
  room: number;
}

interface Press {
  pointer: number;
  isMouse: boolean;
  from: number;
  start: { x: number; y: number };
  x: number;
  /** Where in the tab it is held. */
  hold: number;
  timer: number;
  drag: TabDrag | null;
  listening: AbortController;
}

interface TabDragOptions {
  /** The row, which scrolls sideways. Each tab in it has its id as `data-tab`. */
  row: RefObject<HTMLElement | null>;
  ids: string[];
  onReorder: (order: string[], movedId: string) => void;
}

/**
 * Moves tabs along their row. A mouse drags one straight away, a finger after a
 * short hold, so a swipe still scrolls the row. Shift and an arrow key do the
 * same one step at a time.
 */
export function useTabDrag(options: TabDragOptions) {
  const [drag, setDrag] = useState<TabDrag | null>(null);
  const press = useRef<Press | null>(null);
  const quietUntil = useRef(0);
  /** Where each tab was seen before a change, so it can glide to its new place. */
  const seen = useRef<Map<string, number> | null>(null);
  const refocus = useRef<HTMLElement | null>(null);
  const now = useRef(options);
  now.current = options;

  const tabs = () => [...(now.current.row.current?.querySelectorAll<HTMLElement>('[data-tab]') ?? [])];

  const move = (from: number, to: number) => {
    seen.current = new Map(tabs().map((tab) => [tab.dataset.tab ?? '', tab.getBoundingClientRect().left]));
    setDrag(null);
    if (from === to) return;
    const { ids, onReorder } = now.current;
    onReorder(moveItem(ids, from, to), ids[from]);
  };

  useLayoutEffect(() => {
    const before = seen.current;
    if (!before || drag) return;
    seen.current = null;
    // Moving a tab in the page takes the focus off it.
    refocus.current?.focus();
    refocus.current = null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const all = tabs();
    settle(all);
    for (const tab of all) {
      const by = (before.get(tab.dataset.tab ?? '') ?? NaN) - tab.getBoundingClientRect().left;
      if (!(Math.abs(by) >= 1)) continue;
      glide(tab, [{ translate: `${by}px 0px` }, { translate: '0px 0px' }], 180);
    }
  });

  /** Puts the tab under the pointer, and works out where it would land. */
  const follow = () => {
    const held = press.current;
    const row = now.current.row.current;
    const all = tabs();
    if (!held?.drag || !row || !all[held.from]) return;
    // Offsets leave out the shifts drawn during the drag, so the places stay put.
    const { offsetLeft, offsetWidth: width } = all[held.from];
    const last = all[all.length - 1];
    const wanted = held.x - row.getBoundingClientRect().left + row.scrollLeft - held.hold;
    const left = Math.max(all[0].offsetLeft, Math.min(last.offsetLeft + last.offsetWidth - width, wanted));
    let to = held.from;
    all.forEach((tab, i) => {
      const middle = tab.offsetLeft + tab.offsetWidth / 2;
      if (i < held.from && left < middle) to = Math.min(to, i);
      if (i > held.from && left + width > middle) to = i;
    });
    const by = left - offsetLeft;
    if (to === held.drag.to && by === held.drag.by) return;
    held.drag = { ...held.drag, to, by };
    setDrag(held.drag);
  };

  /** Scrolls the row while a tab is held near one of its ends. */
  const scrollAtEdge = () => {
    const held = press.current;
    const row = now.current.row.current;
    // Lifting a tab that is already near an end does not set it off.
    if (!held || !row || Math.abs(held.x - held.start.x) < 16) return;
    const start = row.getBoundingClientRect().left;
    // New page stays at the end, over the tabs that scroll.
    const end = row.lastElementChild?.getBoundingClientRect().left ?? 0;
    if (held.x < start + SCROLL_EDGE) row.scrollLeft -= SCROLL_SPEED;
    else if (held.x > end - SCROLL_EDGE) row.scrollLeft += SCROLL_SPEED;
  };

  const letGo = (isDropped: boolean) => {
    const held = press.current;
    press.current = null;
    if (!held) return;
    window.clearTimeout(held.timer);
    held.listening.abort();
    if (!held.drag) return;
    quietUntil.current = performance.now() + QUIET_MS;
    move(held.from, isDropped ? held.drag.to : held.from);
  };

  const lift = () => {
    const held = press.current;
    const row = now.current.row.current;
    const tab = tabs()[held?.from ?? -1];
    if (!held || held.drag || !row || !tab) return;
    window.clearTimeout(held.timer);
    settle(tabs());
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    held.drag = { from: held.from, to: held.from, by: 0, room: tab.offsetWidth + gap };
    setDrag(held.drag);
  };

  const live = useRef({ follow, scrollAtEdge, letGo });
  live.current = { follow, scrollAtEdge, letGo };

  useEffect(() => {
    // Holds the row still under a finger that has a tab. It has to be there before the touch starts.
    const onTouchMove = (e: TouchEvent) => {
      if (press.current?.drag && e.cancelable) e.preventDefault();
    };
    const row = now.current.row.current;
    row?.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      row?.removeEventListener('touchmove', onTouchMove);
      window.clearTimeout(press.current?.timer);
      press.current?.listening.abort();
      press.current = null;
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
    // Escape puts the tab back.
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

  const placeOf = (target: EventTarget) => {
    const tab = target instanceof Element ? target.closest<HTMLElement>('[data-tab]') : null;
    return tab ? options.ids.indexOf(tab.dataset.tab ?? '') : -1;
  };

  return {
    /** The place of the tab in hand. */
    held: drag?.from ?? -1,
    /** How far the tab in this place is drawn from it. */
    shiftOf(i: number): number {
      if (!drag) return 0;
      const { from, to, by, room } = drag;
      if (i === from) return by;
      if (i > from && i <= to) return -room;
      if (i < from && i >= to) return room;
      return 0;
    },
    handlers: {
      onPointerDown(e: PointerEvent) {
        const from = placeOf(e.target);
        if (from < 0 || options.ids.length < 2 || e.button !== 0 || !e.isPrimary || e.ctrlKey) return;
        letGo(false);
        const listening = new AbortController();
        const { signal } = listening;
        const isMouse = e.pointerType === 'mouse';
        const held: Press = {
          pointer: e.pointerId,
          isMouse,
          from,
          start: { x: e.clientX, y: e.clientY },
          x: e.clientX,
          hold: e.clientX - tabs()[from].getBoundingClientRect().left,
          timer: isMouse ? 0 : window.setTimeout(lift, HOLD_MS),
          drag: null,
          listening,
        };
        press.current = held;
        const listen = (type: 'pointermove' | 'pointerup' | 'pointercancel', act: (e: globalThis.PointerEvent) => void) =>
          window.addEventListener(type, (next) => next.pointerId === held.pointer && act(next), { signal });
        listen('pointermove', (next) => {
          held.x = next.clientX;
          if (held.drag) return;
          const moved = Math.hypot(next.clientX - held.start.x, next.clientY - held.start.y);
          if (isMouse && moved >= DRAG_START) lift();
          // A finger that moves first is scrolling.
          else if (!isMouse && moved > HOLD_SLACK) letGo(false);
        });
        listen('pointerup', (next) => {
          held.x = next.clientX;
          follow();
          letGo(true);
        });
        listen('pointercancel', () => letGo(false));
      },
      onClickCapture(e: MouseEvent) {
        if (performance.now() > quietUntil.current) return;
        e.preventDefault();
        e.stopPropagation();
      },
      /** A long press opens a menu on some phones. */
      onContextMenu(e: MouseEvent) {
        if (press.current && !press.current.isMouse) e.preventDefault();
      },
      onKeyDown(e: KeyboardEvent) {
        const from = placeOf(e.target);
        const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        if (from < 0 || !step || !e.shiftKey || press.current?.drag) return;
        e.preventDefault();
        const to = from + step;
        if (to < 0 || to >= options.ids.length) return;
        refocus.current = e.target as HTMLElement;
        move(from, to);
      },
    },
  };
}
