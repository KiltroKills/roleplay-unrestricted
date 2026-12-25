import { useId, type ReactNode } from 'react';
import { Icon } from './Icons';

interface AdvancedProps {
  isOpen: boolean;
  onToggle: () => void;
  /** What is set in there that one should know of while it is folded away. */
  note?: string;
  children: ReactNode;
}

/** All that a window can do besides what it is for. It is folded away until it is asked for. */
export function Advanced({ isOpen, onToggle, note, children }: AdvancedProps) {
  const id = useId();
  return (
    <div className="adv">
      <button type="button" className="cf-row set adv-row" aria-expanded={isOpen} aria-controls={isOpen ? id : undefined} onClick={onToggle}>
        <span>Advanced</span>
        {note && !isOpen && <span className="adv-note">{note}</span>}
        <Icon name="chev" className="end" />
      </button>
      {isOpen && (
        <div id={id} className="adv-body">
          {children}
        </div>
      )}
    </div>
  );
}
