import { useEffect, useRef } from 'react';
import type { HomePage } from '../types';
import { Icon } from './Icons';
import { cn } from '../lib/cn';

interface PageTabsProps {
  homeName: string;
  pages: HomePage[];
  /** The page on show. Missing for Home. */
  pageId?: string;
  /** The tab a tile is being held over: a page's id, '' for Home, 'new' for New page. */
  dropTab: string | null;
  onSelect: (pageId: string | undefined) => void;
  onEdit: (pageId: string | undefined) => void;
  onNew: () => void;
}

/** Home and the pages beside it. A tile dropped on a tab moves to that page. */
export function PageTabs({ homeName, pages, pageId, dropTab, onSelect, onEdit, onNew }: PageTabsProps) {
  const listRef = useRef<HTMLElement>(null);

  // The row scrolls sideways, so the open page is brought into view.
  useEffect(() => {
    listRef.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [pageId, pages.length]);

  return (
    <nav ref={listRef} className="home-pages" aria-label="Pages">
      {[{ id: undefined, name: homeName }, ...pages].map(({ id, name }) => {
        const isOpen = id === pageId;
        return (
          <div key={id ?? ''} className={cn('pg', isOpen && 'on', dropTab === (id ?? '') && 'drop')} data-tab={id ?? ''}>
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
      <div className={cn('pg new', dropTab === 'new' && 'drop')} data-tab="new">
        <button type="button" className="pg-name" aria-haspopup="dialog" onClick={onNew}>
          <Icon name="plus" />
          New page
        </button>
      </div>
    </nav>
  );
}
