import { useRef, useState } from 'react';
import { Icon } from './Icons';
import { CHARACTER_LIMITS as LIMITS, CHARACTER_TAGS } from '../data/seed';
import { cn } from '../lib/cn';

interface TagFieldProps {
  tags: string[];
  onChange: (tags: string[]) => void;
}

/** Search box for tags. Matches open above it; a word with no match can be added. */
export function TagField({ tags, onChange }: TagFieldProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);

  const typed = query.trim().replace(/\s+/g, ' ');
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const isFull = tags.length >= LIMITS.tags;

  const options = CHARACTER_TAGS.filter(
    (t) => !tags.includes(t) && t.toLowerCase().includes(typed.toLowerCase()),
  ).map((tag) => ({ tag, isNew: false }));
  if (typed && ![...CHARACTER_TAGS, ...tags].some((t) => same(t, typed))) {
    options.push({ tag: typed, isNew: true });
  }

  const isOpen = open && !isFull && options.length > 0;
  // Typing points at the best match, so Enter adds it straight away.
  const at = active >= 0 ? Math.min(active, options.length - 1) : typed ? 0 : -1;

  const add = (tag: string) => {
    onChange([...tags, tag]);
    setQuery('');
    setActive(-1);
  };

  const moveTo = (index: number) => {
    setOpen(true);
    setActive(index);
    listRef.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  };

  const handleKeys = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveTo(at + 1 < options.length ? at + 1 : 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveTo(at > 0 ? at - 1 : options.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen && at >= 0) add(options[at].tag);
      // Already added, so there is nothing to pick.
      else if (tags.some((t) => same(t, typed))) setQuery('');
    } else if (e.key === 'Escape' && isOpen) {
      // Closes the matches only, not the whole form.
      e.stopPropagation();
      setOpen(false);
    } else if (e.key === 'Backspace' && !query && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  };

  return (
    <div>
      <div className="cf-head">
        <label htmlFor="cf-tags">Tags</label>
        {tags.length > 0 && (
          <span className="cf-count">
            {tags.length}/{LIMITS.tags}
          </span>
        )}
      </div>
      <div className="tf">
        <input
          id="cf-tags"
          type="text"
          className="field-input"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="cf-tag-options"
          aria-autocomplete="list"
          aria-activedescendant={isOpen && at >= 0 ? `cf-tag-${at}` : undefined}
          placeholder={isFull ? `${LIMITS.tags} tags added` : 'Search tags'}
          autoComplete="off"
          maxLength={LIMITS.tag}
          readOnly={isFull}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={handleKeys}
        />
        {isOpen && (
          <ul
            ref={listRef}
            id="cf-tag-options"
            className="tf-list"
            role="listbox"
            aria-label="Tags"
            // Keeps the caret in the box while the list is used.
            onMouseDown={(e) => e.preventDefault()}
          >
            {options.map((option, i) => (
              <li
                key={option.tag}
                id={`cf-tag-${i}`}
                role="option"
                aria-selected={i === at}
                className={cn('tf-option', i === at && 'on')}
                onClick={() => add(option.tag)}
              >
                {option.isNew && <Icon name="plus" />}
                <span>{option.isNew ? `Add “${option.tag}”` : option.tag}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
