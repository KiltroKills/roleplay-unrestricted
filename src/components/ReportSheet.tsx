import { useEffect, useRef } from 'react';
import { Icon } from './Icons';
import { REPORT_REASONS } from '../data/seed';
import { cn } from '../lib/cn';
import { focusWhenShown, trapTab } from '../lib/dialog';

interface ReportSheetProps {
  open: boolean;
  onClose: () => void;
  onReport: (reason: string) => void;
}

/** What is wrong with a character's message. Picking a reason sends it off. */
export function ReportSheet({ open, onClose, onReport }: ReportSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const stopFocus = focusWhenShown(() => sheetRef.current);
    return () => {
      stopFocus();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      <div className={cn('scrim', open && 'on')} style={{ zIndex: 29 }} aria-hidden="true" onClick={onClose} />
      <section
        ref={sheetRef}
        className={cn('sheet', open && 'open')}
        style={{ zIndex: 30 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        aria-hidden={!open}
        inert={!open}
        tabIndex={-1}
        data-slot="report-sheet"
        onKeyDown={(e) => trapTab(e, sheetRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={onClose}>
            Cancel
          </button>
          <h2 id="report-title">Report message</h2>
          <span />
        </div>
        <div className="sheet-pad">
          <div className="src-list">
            {REPORT_REASONS.map((reason) => (
              <button key={reason} type="button" className="src-row low" onClick={() => onReport(reason)}>
                <span className="src-tx">
                  <b>{reason}</b>
                </span>
                <Icon name="chev" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
