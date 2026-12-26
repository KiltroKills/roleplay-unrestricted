import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Icon } from './Icons';
import { cn } from '../lib/cn';

interface CornerActionsProps {
  /** Who or what the card is of. */
  label: string;
  /** What is edited and removed. */
  what: 'chat' | 'character' | 'persona' | 'folder';
  /** In front of the others, or for a persona the one for all chats. */
  isPinned: boolean;
  /** It is in a folder, so it can go into another or come out. */
  isInFolder?: boolean;
  /** For a card that can be put into a folder. */
  onFolder?: () => void;
  /** In a row of a list, where they stand beside each other at its end. */
  isRow?: boolean;
  onEdit: () => void;
  onTogglePin: () => void;
  onRemove: () => void;
}

/**
 * Edit, pin and remove, in the top corner of a card on Home or in Profile, and a folder for a chat. The rows of the chat lists have the same. A persona has a star in place of the pin.
 *
 * They are folded into one icon, which brings them out beside it and folds them up again. So does a click on one of them or anywhere else, and Escape. Only the pin of what is pinned stays out, since it says so.
 */
export function CornerActions({ label, what, isPinned, isInFolder, onFolder, isRow, onEdit, onTogglePin, onRemove }: CornerActionsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    // A click and not the press before it: folding them up can move what is being clicked.
    const onClick = (e: globalThis.MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (ref.current?.contains(document.activeElement)) toggleRef.current?.focus({ preventScroll: true });
      setIsOpen(false);
    };
    window.addEventListener('click', onClick, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isOpen]);

  /** The button goes away with the click. A window that opens gives the focus back to the one that stays. */
  const pick = (act: () => void) => (e: MouseEvent) => {
    e.stopPropagation();
    toggleRef.current?.focus({ preventScroll: true });
    setIsOpen(false);
    act();
  };

  const pin =
    what === 'persona'
      ? { icon: 'star', on: 'Not the default any more', off: 'Default for all chats', label: `Default for all chats: ${label}` }
      : { icon: 'pin', on: 'Unpin', off: 'Pin to the front', label: isPinned ? `Unpin ${label}` : `Pin ${label}` };
  const button = isRow ? 'row-act' : 'tile-act-btn';
  return (
    <div ref={ref} className={cn(isRow ? 'row-acts' : 'tile-act', isOpen && 'open')}>
      {/* First for the keyboard, which goes on to the others from here, and last to the eye. */}
      <button
        ref={toggleRef}
        type="button"
        className={`${button} mo`}
        aria-expanded={isOpen}
        aria-label={`Options for ${label}`}
        title={isOpen ? 'Hide options' : 'Show options'}
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
      >
        <Icon name="squares" />
      </button>
      {isOpen && onFolder && (
        <button
          type="button"
          className={`${button} fd`}
          aria-haspopup="dialog"
          aria-label={isInFolder ? `Move ${label} out of its folder` : `Put ${label} in a folder`}
          title={isInFolder ? 'Move out of the folder' : 'Put in a folder'}
          onClick={pick(onFolder)}
        >
          <Icon name="folder" />
        </button>
      )}
      {isOpen && (
        <button type="button" className={`${button} ed`} aria-label={`Edit ${label}`} title={`Edit ${what}`} onClick={pick(onEdit)}>
          <Icon name="pencil" />
        </button>
      )}
      {(isOpen || isPinned) && (
        <button
          type="button"
          className={`${button} pn`}
          aria-label={pin.label}
          aria-pressed={isPinned}
          title={isPinned ? pin.on : pin.off}
          onClick={pick(onTogglePin)}
        >
          <Icon name={pin.icon} />
        </button>
      )}
      {isOpen && (
        <button type="button" className={`${button} rm`} aria-label={`Remove ${label}`} title={`Remove ${what}`} onClick={pick(onRemove)}>
          <Icon name="trash" />
        </button>
      )}
    </div>
  );
}
