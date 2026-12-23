import { useEffect, useRef } from 'react';
import type { HomePage } from '../types';
import { Icon } from './Icons';
import { Says } from './Says';
import { cn } from '../lib/cn';
import { useTabDrag } from '../lib/tabDrag';

interface PageTabsProps {
  pages: HomePage[];
  /** The page on show. */
  pageId: string;
  /** The page whose tab a tile is being held over. */
  dropTab: string | null;
  onSelect: (pageId: string) => void;
  onEdit: (pageId: string) => void;
  onNew: () => void;
  /** The pages in their new order, and the one that was moved. */
  onReorder: (order: string[], movedId: string) => void;
}

/** A tab for each page, which can be dragged along the row. A tile dropped on one moves to that page. */
export function PageTabs({ pages, pageId, dropTab, onSelect, onEdit, onNew, onReorder }: PageTabsProps) {
  const listRef = useRef<HTMLElement>(null);
  const { held, shiftOf, handlers } = useTabDrag({ row: listRef, ids: pages.map((p) => p.id), onReorder });

  // The row scrolls sideways, so the open page is brought into view.
  useEffect(() => {
    listRef.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [pageId, pages.length]);

  return (
    <nav ref={listRef} className={cn('home-pages', held >= 0 && 'dragging')} aria-label="Pages" {...handlers}>
      {pages.map(({ id, name }, i) => {
        const isOpen = id === pageId;
        const shift = shiftOf(i);
        return (
          <div
            key={id}
            className={cn('pg', isOpen && 'on', dropTab === id && 'drop', held === i && 'held')}
            style={shift ? { translate: `${shift}px 0px` } : undefined}
            data-tab={id}
            data-own={id}
          >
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
                <Icon name="pencil" part="tabs" />
              </button>
            )}
          </div>
        );
      })}
      <div className="pg new">
        <button type="button" className="pg-name" aria-haspopup="dialog" onClick={onNew}>
          <Icon name="plus" part="new-tab" />
          <span>
            <Says part="new-tab">New page</Says>
          </span>
        </button>
      </div>
    </nav>
  );
}
