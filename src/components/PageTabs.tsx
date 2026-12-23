import { useEffect, useRef } from 'react';
import type { HomePage } from '../types';
import { Icon } from './Icons';
import { cn } from '../lib/cn';

interface PageTabsProps {
  pages: HomePage[];
  /** The page on show. */
  pageId: string;
  /** The page whose tab a tile is being held over. */
  dropTab: string | null;
  onSelect: (pageId: string) => void;
  onEdit: (pageId: string) => void;
  onNew: () => void;
}

/** A tab for each page. A tile dropped on one moves to that page. */
export function PageTabs({ pages, pageId, dropTab, onSelect, onEdit, onNew }: PageTabsProps) {
  const listRef = useRef<HTMLElement>(null);

  // The row scrolls sideways, so the open page is brought into view.
  useEffect(() => {
    listRef.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [pageId, pages.length]);

  return (
    <nav ref={listRef} className="home-pages" aria-label="Pages">
      {pages.map(({ id, name }) => {
        const isOpen = id === pageId;
        return (
          <div key={id} className={cn('pg', isOpen && 'on', dropTab === id && 'drop')} data-tab={id}>
            <button
              type="button"
              className="pg-name"
              aria-current={isOpen ? 'page' : undefined}
              onClick={() => onSelect(id)}
            >
              {name}
            </button>
            {isOpen && (
              <button type="button" className="pg-pen" aria-label={`Edit ${name}`} title="Edit page" onClick={() => onEdit(id)}>
                <Icon name="pencil" />
              </button>
            )}
          </div>
        );
      })}
      <div className="pg new">
        <button type="button" className="pg-name" aria-haspopup="dialog" onClick={onNew}>
          <Icon name="plus" />
          New page
        </button>
      </div>
    </nav>
  );
}
