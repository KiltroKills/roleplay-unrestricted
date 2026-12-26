import { Icon } from './Icons';
import { Says } from './Says';
import { ROLL_EVERY } from '../lib/ideas';
import { useSecondsUntil } from '../lib/time';

interface RollButtonProps {
  className: string;
  /** What it is under Pick on page. */
  part: string;
  /** When the dice can be rolled again. */
  readyAt: number;
  onRoll: () => void;
}

/** Rolls the dice, or says how long until it can be rolled again. */
export function RollButton({ className, part, readyAt, onRoll }: RollButtonProps) {
  const left = useSecondsUntil(readyAt, ROLL_EVERY);
  return (
    <button
      type="button"
      className={className}
      // Not `disabled`, which would take the focus off it.
      aria-disabled={left > 0}
      aria-label={left > 0 ? `Roll, ready in ${left} seconds` : undefined}
      onClick={() => left === 0 && onRoll()}
    >
      <Icon name="dice" part={part} />
      <span>{left > 0 ? `${left}s` : <Says part={part}>Roll</Says>}</span>
    </button>
  );
}
