import { useEffect, useRef, useState } from 'react';
import type { ChatThread } from '../types';
import { GemIcon } from './Icons';
import { COST } from '../data/seed';
import { cn } from '../lib/cn';
import { focusWhenShown, trapTab } from '../lib/dialog';

interface BehaviorSheetProps {
  /** Null while closed. */
  chat: ChatThread | null;
  /** What was sent for this chat is still being applied. That goes on when the window is closed. */
  isApplying: boolean;
  onClose: () => void;
  onSend: (chatId: string, behavior: string) => void;
}

/** How the characters of one chat should act, in the visitor's own words. */
export function BehaviorSheet({ chat, isApplying, onClose, onSend }: BehaviorSheetProps) {
  const [behavior, setBehavior] = useState('');
  const sheetRef = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const isOpen = !!chat;
  const chatId = chat?.id;
  /** Keeps the window as it was while it closes. */
  const wasBusy = useRef(false);
  if (isOpen) wasBusy.current = isApplying;
  const isBusy = wasBusy.current;
  const canSend = isOpen && !isBusy && behavior.trim() !== (chat.behavior ?? '');

  useEffect(() => {
    if (!chatId) return;
    setBehavior(chat?.behavior ?? '');
    openerRef.current = document.activeElement as HTMLElement | null;
    const stopFocus = focusWhenShown(() => boxRef.current);
    return () => {
      stopFocus();
      if (openerRef.current?.isConnected) openerRef.current.focus({ preventScroll: true });
    };
  }, [chatId]);

  return (
    <>
      <div
        className={cn('scrim', isOpen && 'on')}
        style={{ zIndex: 29 }}
        aria-hidden="true"
        onClick={onClose}
      />
      <section
        ref={sheetRef}
        className={cn('sheet', isOpen && 'open')}
        style={{ zIndex: 30 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="behavior-title"
        aria-hidden={!isOpen}
        inert={!isOpen}
        tabIndex={-1}
        data-slot="behavior-sheet"
        onKeyDown={(e) => trapTab(e, sheetRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={onClose}>
            {isBusy ? 'Close' : 'Cancel'}
          </button>
          <h2 id="behavior-title">Change behavior</h2>
          <span />
        </div>

        <div className={cn('ec-body bh-box', isBusy && 'busy')} aria-busy={isBusy}>
          <textarea
            ref={boxRef}
            className="field-textarea"
            aria-label="Describe what you want different"
            placeholder="Describe what you want different"
            maxLength={1000}
            readOnly={isBusy}
            value={behavior}
            onChange={(e) => setBehavior(e.target.value)}
          />
          <div className="bh-busy" role="status">
            {isBusy && (
              <>
                <span className="spin lt" aria-hidden="true" />
                <b>Applying your changes</b>
                <span>You can close this. You'll be told when it's done.</span>
              </>
            )}
          </div>
        </div>

        <div className="sheet-foot">
          <button
            type="button"
            className={cn('btn-primary', isBusy ? 'loading' : !canSend && 'off')}
            aria-disabled={!canSend}
            onClick={() => canSend && onSend(chat.id, behavior)}
          >
            {isBusy ? (
              'Applying…'
            ) : (
              <span className="with-cost">
                Send
                <span className="cost" aria-label={`for ${COST.behavior} gems`}>
                  <GemIcon />
                  {COST.behavior}
                </span>
              </span>
            )}
          </button>
        </div>
      </section>
    </>
  );
}
