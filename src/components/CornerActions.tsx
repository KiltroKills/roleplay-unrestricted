import { Icon } from './Icons';

interface CornerActionsProps {
  /** Who or what the card is of. */
  label: string;
  /** What is edited and removed: a chat, or a character. */
  what: 'chat' | 'character';
  isPinned: boolean;
  tabIndex?: number;
  onEdit: () => void;
  onTogglePin: () => void;
  onRemove: () => void;
}

/** Edit, pin and remove, in the top corner of a card on Home or in Profile. */
export function CornerActions({ label, what, isPinned, tabIndex, onEdit, onTogglePin, onRemove }: CornerActionsProps) {
  return (
    <div className="tile-act">
      <button
        type="button"
        className="tile-act-btn ed"
        tabIndex={tabIndex}
        aria-label={`Edit ${label}`}
        title={`Edit ${what}`}
        onClick={(e) => {
          e.stopPropagation();
          onEdit();
        }}
      >
        <Icon name="pencil" />
      </button>
      <button
        type="button"
        className="tile-act-btn pn"
        tabIndex={tabIndex}
        aria-label={isPinned ? `Unpin ${label}` : `Pin ${label}`}
        aria-pressed={isPinned}
        title={isPinned ? 'Unpin' : 'Pin to the front'}
        onClick={(e) => {
          e.stopPropagation();
          onTogglePin();
        }}
      >
        <Icon name="pin" />
      </button>
      <button
        type="button"
        className="tile-act-btn rm"
        tabIndex={tabIndex}
        aria-label={`Remove ${label}`}
        title={`Remove ${what}`}
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
      >
        <Icon name="trash" />
      </button>
    </div>
  );
}
