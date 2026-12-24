import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { useTileDrag } from './tileDrag';

interface ShelfOptions {
  /** The cards in the order they are listed, pinned ones first. */
  items: { id: string; pinned?: boolean }[];
  /** What scrolls them. */
  scroll: RefObject<HTMLElement | null>;
  canReorder: boolean;
  onReorder: (order: string[], movedId: string) => void;
}

/** What the open button of a card says of the keys that move it. */
export const MOVE_KEYS = 'Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown';

/** The cards of a pane in Profile, which are dragged into order the way the tiles on Home are. */
export function useShelf({ items, scroll, canReorder, onReorder }: ShelfOptions) {
  const paneRef = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<{ cols: number; pitch: number } | null>(null);

  useLayoutEffect(() => {
    const pane = paneRef.current;
    if (!pane) return;
    const observer = new ResizeObserver(() => {
      const { gridTemplateColumns, gridTemplateRows, rowGap } = getComputedStyle(pane);
      const cols = gridTemplateColumns.split(' ').length;
      const pitch = parseFloat(gridTemplateRows) + (parseFloat(rowGap) || 0);
      if (pitch > 0) setRows((prev) => (prev?.cols === cols && prev.pitch === pitch ? prev : { cols, pitch }));
    });
    observer.observe(pane);
    return () => observer.disconnect();
  }, []);

  const { drag, shiftOf, handlers } = useTileDrag({
    scroll,
    grid: paneRef,
    layout: rows && { ...rows, lead: 0, cells: items.length, loops: false },
    tiles: items,
    isOn: canReorder,
    indexAt: (cell) => cell,
    onReorder,
  });

  return {
    paneRef,
    isDragging: drag !== null,
    handlers,
    isHeld: (i: number) => drag?.cell === i,
    /** What the card at this place needs besides its class. */
    placeOf: (i: number): { style: CSSProperties; 'data-tile': string; 'data-cell': number } => ({
      style:
        drag?.cell === i
          ? { transformOrigin: `${drag.hold.x}px ${drag.hold.y}px` }
          : { translate: shiftOf(i, i) },
      'data-tile': items[i].id,
      'data-cell': i,
    }),
  };
}

/** For a button that moves its own card: the card goes to its new place, and focus goes along. */
export function keepFocus(move: () => void) {
  const button = document.activeElement;
  move();
  requestAnimationFrame(() => button instanceof HTMLElement && button.focus({ preventScroll: true }));
}
