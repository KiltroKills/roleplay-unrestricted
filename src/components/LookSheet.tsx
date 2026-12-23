import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { cn } from '../lib/cn';
import { focusWhenShown, trapTab } from '../lib/dialog';
import { useFileDrop } from '../lib/fileDrop';
import type { DropPlace } from './ColourRows';

interface LookSheetProps {
  open: boolean;
  /** Another dialog is open on top. */
  behind: boolean;
  /** Tells this dialog from the others in the page. */
  name: string;
  title: string;
  action: string;
  canSave: boolean;
  onCancel: () => void;
  onSave: () => void;
  /** Asked first about dropped and pasted files. True when it took them, else they go to the options. */
  onDrop?: (files: File[], at: Element | null) => boolean;
  /** Goes above the button, where it is in view however long the rest is. */
  aboveAction?: ReactNode;
  /**
   * What is in it. `round` is another number each time it opens, for a fresh set
   * of options. `visit` goes up when it closes, so a slow file cannot land later.
   * `dropPlace` is where its options take a dropped file.
   */
  children: (round: number, visit: RefObject<number>, dropPlace: DropPlace) => ReactNode;
}

/** The dialog around everything that changes a look: it says what, and has Cancel and one button to keep it. */
export function LookSheet({
  open,
  behind,
  name,
  title,
  action,
  canSave,
  onCancel,
  onSave,
  onDrop,
  aboveAction,
  children,
}: LookSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const visit = useRef(0);
  const dropPlace: DropPlace = useRef(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!open) return;
    setRound((n) => n + 1);
    const opener = document.activeElement as HTMLElement | null;
    const stopFocus = focusWhenShown(() => sheetRef.current);
    return () => {
      stopFocus();
      visit.current += 1;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open]);

  useFileDrop(open && !behind, (files, at) => {
    if (!onDrop?.(files, at)) dropPlace.current?.(files);
  });

  return (
    <>
      <div
        className={cn('scrim', open && 'on')}
        style={{ zIndex: 33 }}
        aria-hidden="true"
        onClick={onCancel}
      />
      <section
        ref={sheetRef}
        className={cn('sheet cz bg-sheet default-look', open && 'open')}
        style={{ zIndex: 34 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${name}-sheet-title`}
        aria-hidden={!open}
        inert={!open || behind}
        tabIndex={-1}
        data-slot={`${name}-sheet`}
        onKeyDown={(e) => trapTab(e, sheetRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={onCancel}>
            Cancel
          </button>
          <h2 id={`${name}-sheet-title`}>{title}</h2>
          <span />
        </div>

        {children(round, visit, dropPlace)}

        <div className="sheet-foot">
          {aboveAction}
          <button type="button" className="btn-primary" disabled={!canSave} onClick={onSave}>
            {action}
          </button>
        </div>
      </section>
    </>
  );
}
