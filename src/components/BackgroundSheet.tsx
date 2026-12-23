import { useEffect, useRef, useState } from 'react';
import type { SilhouetteId, Theme } from '../types';
import { ColourRows } from './ColourRows';
import { cn } from '../lib/cn';
import { focusWhenShown, trapTab } from '../lib/dialog';
import { cleanTheme, isSameTheme } from '../lib/theme';

interface BackgroundSheetProps {
  open: boolean;
  /** Generate is open on top. */
  behind: boolean;
  silhouette: SilhouetteId;
  /** The look being worn right now: edits show behind the dialog as they are made. */
  draft: Theme;
  saved: Theme;
  /** Every look that is saved. Their images and videos cannot be deleted. */
  kept: Theme[];
  onChange: (update: (now: Theme) => Theme) => void;
  onGenerate: () => void;
  onCancel: () => void;
  onSave: () => void;
}

/** What a right click on the background opens: the Background options of Customize on their own. */
export function BackgroundSheet({
  open,
  behind,
  silhouette,
  draft,
  saved,
  kept,
  onChange,
  onGenerate,
  onCancel,
  onSave,
}: BackgroundSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const visit = useRef(0);
  /** A fresh set of options for each visit. */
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
        aria-labelledby="bg-sheet-title"
        aria-hidden={!open}
        inert={!open || behind}
        tabIndex={-1}
        data-slot="background-sheet"
        onKeyDown={(e) => trapTab(e, sheetRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={onCancel}>
            Cancel
          </button>
          <h2 id="bg-sheet-title">Change background</h2>
          <span />
        </div>

        <div className="bg-body">
          <ColourRows
            key={round}
            only="background"
            ids="cz-only"
            draft={draft}
            kept={kept}
            silhouette={silhouette}
            visit={visit}
            openPart="background"
            onUpdate={(change) => onChange((now) => cleanTheme({ ...now, ...change(now) }))}
            onGenerateBackground={onGenerate}
          />
        </div>

        <div className="sheet-foot">
          <button
            type="button"
            className="btn-primary"
            disabled={isSameTheme(draft, saved)}
            onClick={onSave}
          >
            Save
          </button>
        </div>
      </section>
    </>
  );
}
