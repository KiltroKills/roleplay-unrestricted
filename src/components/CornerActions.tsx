import { Icon } from './Icons';

interface CornerActionsProps {
  /** Who or what the card is of. */
  label: string;
  /** What is edited and removed. */
  what: 'chat' | 'character' | 'persona' | 'folder';
  /** In front of the others, or for a persona the one for all chats. */
  isPinned: boolean;
  /** It is in a folder, so it can go into another or come out. */
  isInFolder?: boolean;
  /** For a card that can be put into a folder. */
  onFolder?: () => void;
  /** In a row of a list, where they stand beside each other at its end. */
  isRow?: boolean;
  onEdit: () => void;
  onTogglePin: () => void;
  onRemove: () => void;
}

/** Edit, pin and remove, in the top corner of a card on Home or in Profile, and a folder for a chat. The rows of the chat lists have the same. A persona has a star in place of the pin. */
export function CornerActions({ label, what, isPinned, isInFolder, onFolder, isRow, onEdit, onTogglePin, onRemove }: CornerActionsProps) {
  const pin =
    what === 'persona'
      ? { icon: 'star', on: 'Not the default any more', off: 'Default for all chats', label: `Default for all chats: ${label}` }
      : { icon: 'pin', on: 'Unpin', off: 'Pin to the front', label: isPinned ? `Unpin ${label}` : `Pin ${label}` };
  const button = isRow ? 'row-act' : 'tile-act-btn';
  return (
    <div className={isRow ? 'row-acts' : 'tile-act'}>
      {onFolder && (
        <button
          type="button"
          className={`${button} fd`}
          aria-haspopup="dialog"
          aria-label={isInFolder ? `Move ${label} out of its folder` : `Put ${label} in a folder`}
          title={isInFolder ? 'Move out of the folder' : 'Put in a folder'}
          onClick={(e) => {
            e.stopPropagation();
            onFolder();
          }}
        >
          <Icon name="folder" />
        </button>
      )}
      <button
        type="button"
        className={`${button} ed`}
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
        className={`${button} pn`}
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
        className={`${button} rm`}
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
