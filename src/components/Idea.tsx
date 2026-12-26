import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '../lib/cn';
import { isPickingWord } from '../lib/dialog';

interface IdeaProps {
  /** What is suggested, for screen readers. Without it, this is only what is around the field. */
  idea?: string;
  onUse: () => void;
  /** What is above the field, and what stands at its end while nothing is suggested. */
  title: ReactNode;
  count?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * A field that can have something suggested in it, in grey until it is used. Tab uses it and goes on to the
 * next one as it always does, so nobody gets stuck. The button does the same for a mouse and a finger.
 */
export function Idea({ idea, onUse, title, count, className, children }: IdeaProps) {
  const handleKeys = (e: KeyboardEvent<HTMLElement>) => {
    if (!idea || e.key !== 'Tab' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || isPickingWord(e)) return;
    // Among several things in a field, only its text box says yes to what is written there in grey.
    const box = e.currentTarget.querySelector('input, textarea');
    if (box && !(e.target as Element).matches('input, textarea')) return;
    onUse();
  };
  return (
    <div className={cn('cf-field', idea && 'suggested', className)} onKeyDown={handleKeys}>
      <div className="cf-head">
        {title}
        {idea ? (
          <button
            type="button"
            className="cf-use"
            // The field itself is the stop: Tab there does the same.
            tabIndex={-1}
            aria-label={`Use "${idea}"`}
            // Keeps the caret where it is, and the keyboard of a phone down.
            onPointerDown={(e) => e.preventDefault()}
            onClick={onUse}
          >
            <kbd>Tab</kbd>
            <span>Use</span>
          </button>
        ) : (
          count
        )}
      </div>
      {children}
    </div>
  );
}
