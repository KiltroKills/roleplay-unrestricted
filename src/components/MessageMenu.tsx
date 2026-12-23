import { useEffect, useLayoutEffect, useRef } from 'react';
import { Icon } from './Icons';

export interface MessageMenuItem {
  label: string;
  icon: string;
  /** There is nothing for it to do now. */
  isOff?: boolean;
  onPick: () => void;
}

interface MessageMenuProps {
  /** The button it belongs to. */
  anchor: HTMLElement;
  items: MessageMenuItem[];
  onClose: () => void;
}

const GAP = 4;
const EDGE = 8;

/** What can be done with one message. It lies over the chat, beside the button that opens it. */
export function MessageMenu({ anchor, items, onClose }: MessageMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  // Under its button, or above it where there is no room, and along with it when the chat scrolls.
  useLayoutEffect(() => {
    const menu = ref.current;
    const frame = menu?.offsetParent;
    const list = anchor.closest('.msgs');
    if (!menu || !frame || !list) return;
    const place = () => {
      const at = anchor.getBoundingClientRect();
      const within = frame.getBoundingClientRect();
      const seen = list.getBoundingClientRect();
      if (!anchor.isConnected || at.bottom < seen.top || at.top > seen.bottom) {
        close.current();
        return;
      }
      const { offsetWidth: width, offsetHeight: height } = menu;
      const fitsBelow = at.bottom + GAP + height <= window.innerHeight - EDGE;
      const top = fitsBelow ? at.bottom + GAP : Math.max(EDGE, at.top - GAP - height);
      const left = Math.min(within.right - EDGE - width, Math.max(within.left + EDGE, at.right - width));
      menu.style.top = `${top - within.top}px`;
      menu.style.left = `${left - within.left}px`;
    };
    place();
    list.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    return () => {
      list.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
    };
  }, [anchor, items.length]);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true });
    const onPointerDown = (e: PointerEvent) => {
      // A press on its own button closes it there.
      if (e.target instanceof Node && !ref.current?.contains(e.target) && !anchor.contains(e.target)) close.current();
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [anchor]);

  /** The focus goes back to the button first, so a window that opens next returns it there. */
  const leave = (then?: () => void) => {
    anchor.focus({ preventScroll: true });
    onClose();
    then?.();
  };

  const handleKeys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      leave();
      return;
    }
    const rows = [...(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const moves: Record<string, number | undefined> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 };
    const next = moves[e.key];
    if (next === undefined) return;
    e.preventDefault();
    rows[(next + rows.length) % rows.length]?.focus();
  };

  return (
    <div ref={ref} className="msg-menu" role="menu" aria-label="Message" onKeyDown={handleKeys}>
      {items.map(({ label, icon, isOff, onPick }) => (
        <button
          key={label}
          type="button"
          role="menuitem"
          tabIndex={-1}
          className="msg-menu-row"
          disabled={isOff}
          onClick={() => leave(onPick)}
        >
          <span>{label}</span>
          <Icon name={icon} />
        </button>
      ))}
    </div>
  );
}
