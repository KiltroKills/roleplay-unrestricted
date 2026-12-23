import { useEffect, useRef, useState } from 'react';
import type { ChatThread } from '../types';
import { cn } from '../lib/cn';
import { focusWhenShown, trapTab } from '../lib/dialog';

interface BehaviorSheetProps {
  /** Null while closed. */
  chat: ChatThread | null;
  onClose: () => void;
  onSave: (chatId: string, behavior: string) => void;
}

/** How the characters of one chat should act, in the visitor's own words. */
export function BehaviorSheet({ chat, onClose, onSave }: BehaviorSheetProps) {
  const [behavior, setBehavior] = useState('');
  const sheetRef = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const isOpen = !!chat;
  const chatId = chat?.id;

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
            Cancel
          </button>
          <h2 id="behavior-title">Change behavior</h2>
          <span />
        </div>

        <div className="ec-body">
          <textarea
            ref={boxRef}
            className="field-textarea"
            aria-label="Describe what you want different"
            placeholder="Describe what you want different"
            maxLength={1000}
            value={behavior}
            onChange={(e) => setBehavior(e.target.value)}
          />
        </div>

        <div className="sheet-foot">
          <button type="button" className="btn-primary" onClick={() => chatId && onSave(chatId, behavior)}>
            <span>Save</span>
          </button>
        </div>
      </section>
    </>
  );
}
