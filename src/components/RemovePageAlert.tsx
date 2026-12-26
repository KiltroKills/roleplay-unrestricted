import { useEffect, useRef, useState } from 'react';
import type { HomePage } from '../types';
import { cn } from '../lib/cn';
import { focusWhenShown, trapTab } from '../lib/dialog';

interface RemovePageAlertProps {
  /** Null while closed. */
  page: HomePage | null;
  /** How many chats are on it. */
  chats: number;
  /** The pages that are left without it. */
  others: HomePage[];
  onClose: () => void;
  /** The page goes, and its chats with it. */
  onRemove: (pageId: string) => void;
  /** The page goes, and its chats to that one. Without one they wait for the next page that is made. */
  onTransfer: (pageId: string, toId?: string) => void;
}

/** Asks what is to become of the chats on a page before it is gone for good. */
export function RemovePageAlert({ page, chats, others, onClose, onRemove, onTransfer }: RemovePageAlertProps) {
  const open = !!page;
  // It keeps its words while it fades out, when what it was about is gone already.
  const last = useRef({ page, chats, others });
  if (page) last.current = { page, chats, others };
  const { page: shown, chats: count, others: left } = last.current;
  /** It is asked which page they go to. */
  const [isPicking, setIsPicking] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setIsPicking(false);
    const opener = document.activeElement as HTMLElement | null;
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open]);
  useEffect(() => (open ? focusWhenShown(() => ref.current) : undefined), [open, isPicking]);

  const all = `${count} chat${count === 1 ? '' : 's'}`;
  const them = count === 1 ? 'the chat' : 'the chats';
  const transfer = (toId?: string) => page && onTransfer(page.id, toId);
  return (
    <>
      <div className={cn('scrim', open && 'on')} style={{ zIndex: 50 }} aria-hidden="true" onClick={onClose} />
      <div
        ref={ref}
        className={cn('alert-dialog', open && 'on')}
        style={{ zIndex: 51 }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="rm-page-alert-title"
        aria-describedby="rm-page-alert-text"
        aria-hidden={!open}
        inert={!open}
        tabIndex={-1}
        data-slot="remove-page-alert"
        onKeyDown={(e) => trapTab(e, ref.current)}
      >
        <h3 id="rm-page-alert-title">{isPicking ? `Transfer ${all} to` : `Remove ${shown?.name ?? 'page'}?`}</h3>
        <p id="rm-page-alert-text">
          {isPicking
            ? `${shown?.name} is removed once they have moved.`
            : `Are you sure you want to remove the page${count > 0 ? ` and ${all}` : ''}? ${
                left.length > 0
                  ? "This can't be undone."
                  : `It is your last page, so Home will be blank.${count > 0 ? ` If you keep ${them}, ${count === 1 ? 'it goes' : 'they go'} on the next page you make.` : ''}`
              }`}
        </p>
        {isPicking ? (
          <div className="al-btns stack">
            <div className="al-list">
              {left.map(({ id, name }) => (
                <button key={id} type="button" onClick={() => transfer(id)}>
                  <span>{name}</span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setIsPicking(false)}>
              Back
            </button>
          </div>
        ) : count > 0 ? (
          <div className="al-btns stack">
            <button type="button" className="strong" onClick={() => (left.length > 1 ? setIsPicking(true) : transfer(left[0]?.id))}>
              <span>{left.length > 1 ? 'Transfer to page' : left[0] ? `Transfer to ${left[0].name}` : `Keep ${them}`}</span>
            </button>
            <button type="button" className="red" onClick={() => page && onRemove(page.id)}>
              Remove page and {count === 1 ? 'chat' : 'chats'}
            </button>
            <button type="button" onClick={onClose}>
              Cancel
            </button>
          </div>
        ) : (
          <div className="al-btns">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="red" onClick={() => page && onRemove(page.id)}>
              Remove
            </button>
          </div>
        )}
      </div>
    </>
  );
}
