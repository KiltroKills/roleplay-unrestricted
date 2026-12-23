import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { HideableMenuItem, Theme } from '../types';
import { Icon } from './Icons';
import { MENU_ITEMS } from './Sidebar';
import { cn } from '../lib/cn';
import { getMenuOrder } from '../lib/theme';

const ROWS: Record<HideableMenuItem, { label: string; icon: string }> = {
  ...MENU_ITEMS,
  search: { label: 'Search chats', icon: 'search' },
};

/** How far the pointer goes before a press counts as a drag. */
const DRAG_START = 4;

interface MenuRowsProps {
  theme: Theme;
  homeName: string;
  onReorder: (order: HideableMenuItem[]) => void;
  /** The control at the end of a row. */
  renderSwitch: (id: HideableMenuItem, label: string) => ReactNode;
}

/**
 * The menu's rows in order. A mouse drags a row by any part of it. A finger
 * uses the grip, so the rest of the row still scrolls the page. The arrows do
 * the same one step at a time.
 */
export function MenuRows({ theme, homeName, onReorder, renderSwitch }: MenuRowsProps) {
  const order = getMenuOrder(theme);
  /** The row in hand, the place it would land in, and how far it has moved. */
  const [drag, setDrag] = useState<{ from: number; to: number; by: number; height: number } | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const press = useRef<{ pointer: number; from: number; to: number; startY: number; hold: number; moved: boolean } | null>(null);
  /** Where each row was seen before a change, so it can glide to its new place. */
  const seen = useRef<Map<HideableMenuItem, number> | null>(null);

  const rows = () => [...(listRef.current?.children ?? [])] as HTMLElement[];

  const rememberPlaces = () => {
    seen.current = new Map(rows().map((row, i) => [order[i], row.getBoundingClientRect().top]));
  };

  const move = (from: number, to: number) => {
    if (from === to) return;
    const next = [...order];
    next.splice(to, 0, ...next.splice(from, 1));
    onReorder(next);
  };

  useLayoutEffect(() => {
    // Rows past the edge scroll into view while one is dragged there.
    if (drag) rows()[drag.from]?.scrollIntoView({ block: 'nearest' });
    const before = seen.current;
    if (!before || drag) return;
    seen.current = null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    rows().forEach((row, i) => {
      const by = (before.get(order[i]) ?? 0) - row.getBoundingClientRect().top;
      if (Math.abs(by) < 1) return;
      row.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], {
        duration: 180,
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      });
    });
  });

  const letGo = (isDropped: boolean) => {
    const held = press.current;
    press.current = null;
    if (!held?.moved) return;
    rememberPlaces();
    setDrag(null);
    if (isDropped) move(held.from, held.to);
  };
  const letGoRef = useRef(letGo);
  letGoRef.current = letGo;

  // Escape puts the row back, and the dialog stays open.
  const isDragging = drag !== null;
  useEffect(() => {
    if (!isDragging) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      letGoRef.current(false);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isDragging]);

  const handleDown = (e: PointerEvent<HTMLLIElement>, from: number) => {
    const target = e.target as Element;
    if (e.button !== 0 || !e.isPrimary || target.closest('button')) return;
    if (e.pointerType !== 'mouse' && !target.closest('.cz-grip')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = {
      pointer: e.pointerId,
      from,
      to: from,
      startY: e.clientY,
      hold: e.clientY - e.currentTarget.getBoundingClientRect().top,
      moved: false,
    };
  };

  const handleMove = (e: PointerEvent<HTMLLIElement>) => {
    const held = press.current;
    const list = listRef.current;
    if (!held || !list || held.pointer !== e.pointerId) return;
    if (!held.moved && Math.abs(e.clientY - held.startY) < DRAG_START) return;
    held.moved = true;
    // Offsets ignore the shifts drawn during the drag, so the places stay put.
    const all = rows();
    const { offsetTop, offsetHeight: height } = all[held.from];
    const wanted = e.clientY - held.hold - list.getBoundingClientRect().top;
    const top = Math.min(list.offsetHeight - height, Math.max(0, wanted));
    const middleOf = (row: HTMLElement) => row.offsetTop + row.offsetHeight / 2;
    held.to = held.from;
    all.forEach((row, i) => {
      if (i < held.from && top < middleOf(row)) held.to = Math.min(held.to, i);
      if (i > held.from && top + height > middleOf(row)) held.to = i;
    });
    setDrag({ from: held.from, to: held.to, by: top - offsetTop, height });
  };

  const shiftOf = (i: number): number => {
    if (!drag) return 0;
    if (i === drag.from) return drag.by;
    if (i > drag.from && i <= drag.to) return -drag.height;
    if (i < drag.from && i >= drag.to) return drag.height;
    return 0;
  };

  return (
    <ul ref={listRef} className={cn('cz-items', drag && 'dragging')}>
      {order.map((id, i) => {
        const { icon } = ROWS[id];
        const label = id === 'home' ? homeName : ROWS[id].label;
        const shift = shiftOf(i);
        return (
          <li
            key={id}
            className={cn('cz-item', drag?.from === i && 'held')}
            style={shift ? { transform: `translateY(${shift}px)` } : undefined}
            onPointerDown={(e) => handleDown(e, i)}
            onPointerMove={handleMove}
            onPointerUp={() => letGo(true)}
            onPointerCancel={() => letGo(false)}
          >
            <span className="cz-grip" aria-hidden="true">
              <Icon name="grip" />
            </span>
            <Icon name={icon} />
            <span className="cz-name">{label}</span>
            <button
              type="button"
              className="cz-move up"
              aria-label={`Move ${label} up`}
              disabled={i === 0}
              onClick={() => {
                rememberPlaces();
                move(i, i - 1);
              }}
            >
              <Icon name="chev" />
            </button>
            <button
              type="button"
              className="cz-move"
              aria-label={`Move ${label} down`}
              disabled={i === order.length - 1}
              onClick={() => {
                rememberPlaces();
                move(i, i + 1);
              }}
            >
              <Icon name="chev" />
            </button>
            {renderSwitch(id, label)}
          </li>
        );
      })}
    </ul>
  );
}
