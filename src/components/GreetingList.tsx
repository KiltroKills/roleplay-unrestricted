import { useEffect, useRef, useState, type RefObject } from 'react';
import { Icon } from './Icons';
import { CHARACTER_LIMITS as LIMITS } from '../data/seed';
import { cn } from '../lib/cn';
import { newGreeting, type GreetingDraft } from '../lib/greetings';
import { inList, useMenuDrag } from '../lib/menuDrag';

interface GreetingListProps {
  /** Starts the ids of its boxes: `${ids}-${greeting.id}`. */
  ids: string;
  greetings: GreetingDraft[];
  /** What it is in, which scrolls. */
  root: RefObject<HTMLElement | null>;
  placeholder: string;
  /** Said under the list once there are several. */
  hint?: string;
  onChange: (greetings: GreetingDraft[]) => void;
}

/** Up to five greetings. With more than one, each can be dragged to another place by its handle, or deleted. */
export function GreetingList({ ids, greetings, root, placeholder, hint, onChange }: GreetingListProps) {
  const addRef = useRef<HTMLButtonElement>(null);
  const addedId = useRef<string | null>(null);
  /** Where one was moved to, for screen readers. */
  const [moved, setMoved] = useState('');
  const isMany = greetings.length > 1;
  const isFull = greetings.length >= LIMITS.greetings;

  const { handlers } = useMenuDrag({
    root,
    isOn: isMany,
    handle: '.gr-grip',
    onMove: (_list, order, movedId) => {
      onChange(order.flatMap((id) => greetings.find((g) => g.id === id) ?? []));
      setMoved(`Greeting is now ${order.indexOf(movedId) + 1} of ${order.length}.`);
    },
  });

  // One that was just added is ready to type in.
  useEffect(() => {
    if (!addedId.current) return;
    document.getElementById(`${ids}-${addedId.current}`)?.focus();
    addedId.current = null;
  }, [greetings]);

  const add = () => {
    if (isFull) return;
    const greeting = newGreeting();
    addedId.current = greeting.id;
    onChange([...greetings, greeting]);
  };

  return (
    <div className={cn('gr', isMany && 'many')}>
      <ul {...handlers}>
        {greetings.map((greeting, i) => (
          <li key={greeting.id} className="gr-item" {...inList('greetings', greeting.id)}>
            {isMany && (
              <button
                type="button"
                className="gr-grip"
                aria-label={`Move greeting ${i + 1}: hold Shift and press an arrow key, or drag`}
                title="Drag to reorder"
              >
                <Icon name="grip-lines" />
              </button>
            )}
            <div className="gr-box">
              <textarea
                id={`${ids}-${greeting.id}`}
                className="field-textarea"
                aria-label={i === 0 ? 'Greeting' : `Greeting ${i + 1}`}
                placeholder={placeholder}
                maxLength={LIMITS.greeting}
                value={greeting.text}
                onChange={(e) =>
                  onChange(greetings.map((g) => (g.id === greeting.id ? { ...g, text: e.target.value } : g)))
                }
              />
              <span className="cf-count">
                {greeting.text.length}/{LIMITS.greeting}
              </span>
            </div>
            {isMany && (
              <button
                type="button"
                className="gr-remove"
                aria-label={`Delete greeting ${i + 1}`}
                title="Delete"
                onClick={() => {
                  onChange(greetings.filter((g) => g.id !== greeting.id));
                  requestAnimationFrame(() => addRef.current?.focus({ preventScroll: true }));
                }}
              >
                <Icon name="trash" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <button ref={addRef} type="button" className="cf-row" aria-disabled={isFull} onClick={add}>
        <Icon name="plus" />
        <span>
          Add a greeting ({greetings.length}/{LIMITS.greetings})
        </span>
      </button>
      {isMany && hint && <p className="cf-hint">{hint}</p>}
      <p className="sr-only" role="status">
        {moved}
      </p>
    </div>
  );
}
