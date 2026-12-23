import { useEffect, useRef, useState } from 'react';
import type { ChatThread, Memory } from '../types';
import { Icon } from './Icons';
import { cn } from '../lib/cn';
import { focusWhenShown, trapTab } from '../lib/dialog';
import { MAX_MEMORY, newMemory } from '../lib/memories';
import { inList, useMenuDrag } from '../lib/menuDrag';

interface MemoriesSheetProps {
  /** Null while closed. */
  chat: ChatThread | null;
  onClose: () => void;
  onSave: (chatId: string, memories: Memory[]) => void;
}

/** Everything one chat keeps in mind, to add to, change, remove and put in order. */
export function MemoriesSheet({ chat, onClose, onSave }: MemoriesSheetProps) {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [typed, setTyped] = useState('');
  /** Where one was moved to, for screen readers. */
  const [moved, setMoved] = useState('');
  const sheetRef = useRef<HTMLElement>(null);
  /** What the list is in, which scrolls. */
  const listRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const isOpen = !!chat;
  const chatId = chat?.id;
  const isMany = memories.length > 1;

  const { handlers } = useMenuDrag({
    root: listRef,
    isOn: isMany,
    handle: '.gr-grip',
    onMove: (_list, order, movedId) => {
      setMemories((prev) => order.flatMap((id) => prev.find((m) => m.id === id) ?? []));
      setMoved(`Memory is now ${order.indexOf(movedId) + 1} of ${order.length}.`);
    },
  });

  useEffect(() => {
    if (!chatId) return;
    setMemories(chat?.memories ?? []);
    setTyped('');
    setMoved('');
    const opener = document.activeElement as HTMLElement | null;
    const stopFocus = focusWhenShown(() => sheetRef.current);
    return () => {
      stopFocus();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [chatId]);

  const withTyped = () => (typed.trim() ? [newMemory(typed.trim()), ...memories] : memories);

  const add = () => {
    setMemories(withTyped());
    setTyped('');
    boxRef.current?.focus();
  };

  const remove = (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
    boxRef.current?.focus({ preventScroll: true });
  };

  // One that was emptied is taken out, and one still in the box at the top goes along.
  const save = () => {
    if (!chatId) return;
    onSave(chatId, withTyped().flatMap((m) => (m.text.trim() ? { ...m, text: m.text.trim() } : [])));
  };

  return (
    <>
      <div className={cn('scrim', isOpen && 'on')} style={{ zIndex: 29 }} aria-hidden="true" onClick={onClose} />
      <section
        ref={sheetRef}
        className={cn('sheet', isOpen && 'open')}
        style={{ zIndex: 30 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="memories-title"
        aria-hidden={!isOpen}
        inert={!isOpen}
        tabIndex={-1}
        data-slot="memories-sheet"
        onKeyDown={(e) => trapTab(e, sheetRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={onClose}>
            Cancel
          </button>
          <h2 id="memories-title">Edit memories</h2>
          <span />
        </div>

        <div className="mem-add">
          <textarea
            ref={boxRef}
            className="field-textarea two-lines"
            aria-label="Add a memory"
            placeholder="Add something this chat should remember"
            maxLength={MAX_MEMORY}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
              if (window.matchMedia('(pointer: coarse)').matches) return;
              e.preventDefault();
              add();
            }}
          />
          <button type="button" className="mem-add-btn" disabled={!typed.trim()} onClick={add}>
            <Icon name="plus" />
            <span>Add</span>
          </button>
        </div>

        <div ref={listRef} className="mem-scroll">
          {memories.length === 0 ? (
            <p className="mem-none">Nothing yet. Things you say about yourself and messages you pin show up here too.</p>
          ) : (
            <ul className="mem-list" aria-label="Memories" {...handlers}>
              {memories.map((memory, i) => (
                <li key={memory.id} className="mem-row gr-item" {...inList('memories', memory.id)}>
                  {isMany && (
                    <button
                      type="button"
                      className="gr-grip"
                      aria-label={`Move memory ${i + 1}: hold Shift and press an arrow key, or drag`}
                      title="Drag to reorder"
                    >
                      <Icon name="grip-lines" />
                    </button>
                  )}
                  <div className="mem-text">
                    <textarea
                      aria-label="Memory"
                      rows={2}
                      maxLength={MAX_MEMORY}
                      value={memory.text}
                      onChange={(e) =>
                        setMemories((prev) =>
                          prev.map((m) => (m.id === memory.id ? { ...m, text: e.target.value } : m)),
                        )
                      }
                    />
                    {memory.messageId && (
                      <span className="mem-from">
                        {memory.isPinned && <Icon name="pin" />}
                        {memory.isPinned ? 'Pinned message' : 'From your message'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="mem-remove"
                    aria-label={`Remove memory: ${memory.text}`}
                    title="Remove"
                    onClick={() => remove(memory.id)}
                  >
                    <Icon name="trash" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="sr-only" role="status">
          {moved}
        </p>

        <div className="sheet-foot">
          <button type="button" className="btn-primary" onClick={save}>
            <span>Save</span>
          </button>
        </div>
      </section>
    </>
  );
}
