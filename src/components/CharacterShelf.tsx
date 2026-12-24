import type { ReactNode, RefObject } from 'react';
import type { Character } from '../types';
import { CornerActions } from './CornerActions';
import { Portrait } from './Portrait';
import { cn } from '../lib/cn';
import { keepFocus, MOVE_KEYS, useShelf } from '../lib/shelf';

interface CharacterShelfProps {
  /** In the order they are listed, pinned ones first. */
  characters: Character[];
  /** What scrolls them. */
  scroll: RefObject<HTMLElement | null>;
  canReorder: boolean;
  onOpenQuickChat: (characterId: string) => void;
  onEdit: (characterId: string) => void;
  onTogglePin: (characterId: string) => void;
  onRemove: (characterId: string) => void;
  onReorder: (order: string[], movedId: string) => void;
  /** The card for a new one, after all others. */
  children: ReactNode;
}

/** The visitor's characters in Profile. */
export function CharacterShelf({
  characters,
  scroll,
  canReorder,
  onOpenQuickChat,
  onEdit,
  onTogglePin,
  onRemove,
  onReorder,
  children,
}: CharacterShelfProps) {
  const { paneRef, isDragging, handlers, isHeld, placeOf } = useShelf({ items: characters, scroll, canReorder, onReorder });

  return (
    <div ref={paneRef} className={cn('pf-pane', isDragging && 'dragging')} role="tabpanel" aria-label="Characters" {...handlers}>
      {characters.map((ch, i) => (
        <div
          key={ch.id}
          className={cn('pf-cell', ch.pinned && 'pinned', isHeld(i) && 'held')}
          data-own={ch.id}
          {...placeOf(i)}
        >
          <button
            type="button"
            className="tile-open"
            aria-label={`Start chat with ${ch.name}`}
            aria-keyshortcuts={canReorder ? MOVE_KEYS : undefined}
            onClick={() => onOpenQuickChat(ch.id)}
          >
            <Portrait photo={ch.photo} videoId={ch.videoId} alt={ch.name} />
            <span className="nm">{ch.name}</span>
          </button>
          <CornerActions
            label={ch.name}
            what="character"
            isPinned={!!ch.pinned}
            onEdit={() => onEdit(ch.id)}
            onTogglePin={() => keepFocus(() => onTogglePin(ch.id))}
            onRemove={() => onRemove(ch.id)}
          />
        </div>
      ))}
      {children}
    </div>
  );
}
