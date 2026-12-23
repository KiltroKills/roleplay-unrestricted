import { useRef, type ComponentProps } from 'react';
import { Icon } from './Icons';
import { useSays } from './Says';
import { cn } from '../lib/cn';

interface SearchFieldProps extends Omit<ComponentProps<'label'>, 'onChange'> {
  /** What it looks through, also shown while it is empty. */
  label: string;
  value: string;
  /** Its line in lib/parts.ts, where it has one: its words and icon can then be changed. */
  part?: string;
  /** Which one of several it is there. */
  own?: string;
  /** The large one on Home. */
  isMain?: boolean;
  onChange: (value: string) => void;
}

/** The search box above a list. */
export function SearchField({ label, value, part = '', own, isMain, className, onChange, ...rest }: SearchFieldProps) {
  const hint = useSays(part, label, own);
  const look = isMain ? 'search' : 'dr-search';
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <label className={cn(look, className)} data-own={own} {...rest}>
      <Icon name="search" part={part || undefined} own={own} />
      <span className="sr-only">{label}</span>
      <input
        ref={inputRef}
        type="search"
        className={`${look}-input`}
        placeholder={hint}
        autoComplete="off"
        enterKeyHint="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'Escape' && value) {
            // Empties the box only, and leaves the window around it open.
            e.preventDefault();
            e.stopPropagation();
            onChange('');
          } else if (e.key === 'Enter' && window.matchMedia('(pointer: coarse)').matches) {
            // Puts the keyboard away, so what was found is in view.
            e.currentTarget.blur();
          }
        }}
      />
      {value && (
        <button
          type="button"
          className="search-clear"
          aria-label="Clear search"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
        >
          <span className="search-clear-dot">
            <Icon name="x" />
          </span>
        </button>
      )}
    </label>
  );
}
