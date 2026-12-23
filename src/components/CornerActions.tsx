import { Icon } from './Icons';

interface CornerActionsProps {
  /** Who or what the card is of. */
  label: string;
  /** What is edited and removed. */
  what: 'chat' | 'character' | 'persona';
  /** In front of the others, or for a persona the one for all chats. */
  isPinned: boolean;
  tabIndex?: number;
  onEdit: () => void;
  onTogglePin: () => void;
  onRemove: () => void;
}

/** Edit, pin and remove, in the top corner of a card on Home or in Profile. A persona has a star in place of the pin. */
export function CornerActions({ label, what, isPinned, tabIndex, onEdit, onTogglePin, onRemove }: CornerActionsProps) {
  const pin =
    what === 'persona'
      ? { icon: 'star', on: 'Not the default any more', off: 'Default for all chats', label: `Default for all chats: ${label}` }
      : { icon: 'pin', on: 'Unpin', off: 'Pin to the front', label: isPinned ? `Unpin ${label}` : `Pin ${label}` };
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
        aria-label={pin.label}
        aria-pressed={isPinned}
        title={isPinned ? pin.on : pin.off}
        onClick={(e) => {
          e.stopPropagation();
          onTogglePin();
        }}
      >
        <Icon name={pin.icon} />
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
