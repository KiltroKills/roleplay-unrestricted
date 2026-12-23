import { GemIcon, PlusCircleIcon } from './Icons';
import { cn } from '../lib/cn';

interface GemPillProps {
  gems: number;
  pulseKey: number;
  onClick: () => void;
  className?: string;
}

export function GemPill({ gems, pulseKey, onClick, className }: GemPillProps) {
  return (
    <button
      type="button"
      className={cn('gems-btn', className)}
      onClick={onClick}
      aria-label={`${gems.toLocaleString()} gems. Open gem shop`}
      data-slot="gem-pill"
    >
      <span key={pulseKey} className={cn('gems', pulseKey > 0 && 'pulse')}>
        <GemIcon />
        <span className="gem-count">{gems.toLocaleString()}</span>
        <span className="gem-plus">
          <PlusCircleIcon />
        </span>
      </span>
    </button>
  );
}
