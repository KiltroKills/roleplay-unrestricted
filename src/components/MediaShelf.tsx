import { useState, type RefObject } from 'react';
import type { MediaItem } from '../types';
import { Icon } from './Icons';
import { getImageDims } from '../data/assets';
import { cn } from '../lib/cn';
import { keepFocus, MOVE_KEYS, useShelf } from '../lib/shelf';

interface MediaShelfProps {
  /** In the order they are listed, pinned ones first. */
  media: MediaItem[];
  /** What scrolls them. */
  scroll: RefObject<HTMLElement | null>;
  canReorder: boolean;
  onOpen: (item: MediaItem) => void;
  onTogglePin: (mediaId: string) => void;
  onBlur: (mediaId: string, isBlurred: boolean) => void;
  onReorder: (order: string[], movedId: string) => void;
}

/** The photos and videos in Profile. A blurred one shows at a click, and the next click opens it. */
export function MediaShelf({ media, scroll, canReorder, onOpen, onTogglePin, onBlur, onReorder }: MediaShelfProps) {
  /** The blurred ones that were clicked. This goes with the pane, so they are blurred again the next time it opens. */
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const { paneRef, isDragging, handlers, isHeld, placeOf } = useShelf({ items: media, scroll, canReorder, onReorder });

  const see = (id: string, isSeen: boolean) =>
    setSeen((prev) => {
      const next = new Set(prev);
      if (isSeen) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <div ref={paneRef} className={cn('pf-pane', isDragging && 'dragging')} role="tabpanel" aria-label="Media" {...handlers}>
      {media.map((item, i) => {
        const dims = getImageDims(item.thumb);
        const isCovered = !!item.isBlurred && !seen.has(item.id);
        return (
          <div
            key={item.id}
            className={cn('pf-cell', item.pinned && 'pinned', isHeld(i) && 'held', isCovered && 'veiled')}
            {...placeOf(i)}
          >
            <button
              type="button"
              className="tile-open"
              aria-label={`${isCovered ? 'Show blurred' : 'Open'} ${item.kind}: ${item.alt}`}
              aria-keyshortcuts={canReorder ? MOVE_KEYS : undefined}
              onClick={() => (isCovered ? see(item.id, true) : onOpen(item))}
            >
              <img src={item.thumb} alt={item.alt} width={dims.width} height={dims.height} decoding="async" />
              {item.kind === 'video' && item.duration && (
                <span className="dur">
                  <Icon name="play" />
                  {item.duration}
                </span>
              )}
            </button>
            <div className="tile-act">
              <button
                type="button"
                className="tile-act-btn pn"
                aria-label={`${item.pinned ? 'Unpin' : 'Pin'} ${item.alt}`}
                aria-pressed={!!item.pinned}
                title={item.pinned ? 'Unpin' : 'Pin to the front'}
                onClick={() => keepFocus(() => onTogglePin(item.id))}
              >
                <Icon name="pin" />
              </button>
              {/* It goes by what is on show: one that was clicked open is blurred again. */}
              <button
                type="button"
                className="tile-act-btn"
                aria-label={`${isCovered ? 'Stop blurring' : 'Blur'} ${item.alt}`}
                title={isCovered ? 'Stop blurring' : 'Blur until clicked'}
                onClick={() => {
                  see(item.id, false);
                  onBlur(item.id, !isCovered);
                }}
              >
                <Icon name={isCovered ? 'eye-off' : 'eye'} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
