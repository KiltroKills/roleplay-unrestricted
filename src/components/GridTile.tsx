import { useContext, type CSSProperties } from 'react';
import type { HomeTile } from '../types';
import { LookContext } from './Covers';
import { Icon } from './Icons';
import { Portrait } from './Portrait';
import { MAX_CHAT_CHARACTERS } from '../data/seed';
import { cn } from '../lib/cn';

interface GridTileProps {
  tile: HomeTile;
  /** The video each of its characters has, in the order of their photos. */
  videoIds: (string | undefined)[];
  /** Its place in the grid, counted from the Create tile. */
  cell: number;
  /** In hand, and whether it is over a page's tab. */
  isHeld: boolean;
  isOverTab: boolean;
  /** Another copy of the tile in hand, in a grid that repeats: the gap it would fill. */
  isGap: boolean;
  style: CSSProperties;
  isHero: boolean;
  eager: boolean;
  repeat: boolean;
  onOpenChat: (chatId: string) => void;
  onEditChat: (chatId: string) => void;
  onTogglePin: (tileId: string) => void;
  onRemoveChat: (chatId: string) => void;
}

export function GridTile({
  tile,
  videoIds,
  cell,
  isHeld,
  isOverTab,
  isGap,
  style,
  isHero,
  eager,
  repeat,
  onOpenChat,
  onEditChat,
  onTogglePin,
  onRemoveChat,
}: GridTileProps) {
  // Repeats stay out of the tab order, so Tab still gets past the grid.
  const tabIndex = repeat ? -1 : undefined;
  // An open chat and the other tabs lie on top of Home.
  const isCovered = useContext(LookContext).front !== 'home';
  return (
    <div
      className={cn('tile', tile.pinned && 'pinned', isHeld && 'held', isOverTab && 'over-tab', isGap && 'gap')}
      style={style}
      data-tile={tile.id}
      data-own={tile.id}
      data-page={tile.pageId}
      data-cell={cell}
    >
      <button
        type="button"
        className="tile-open"
        tabIndex={tabIndex}
        aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown"
        onClick={() => onOpenChat(tile.chatId)}
      >
        {tile.isGroup ? (
          <div className={cn('tile-col', `n${Math.min(MAX_CHAT_CHARACTERS, tile.photos.length)}`)}>
            {tile.photos.slice(0, MAX_CHAT_CHARACTERS).map((photo, i) => (
              <Portrait
                key={i}
                photo={photo}
                videoId={videoIds[i]}
                isCovered={isCovered}
                loading={eager ? 'eager' : 'lazy'}
              />
            ))}
          </div>
        ) : tile.photos.length === 0 ? (
          <span className="tile-empty" aria-hidden="true">
            <Icon name="user" />
          </span>
        ) : (
          <Portrait
            photo={tile.photos[0]}
            videoId={videoIds[0]}
            isCovered={isCovered}
            fetchPriority={isHero ? 'high' : undefined}
            loading={eager ? 'eager' : 'lazy'}
          />
        )}

        <div className="tile-foot">
          <span className="tile-name" title={tile.label}>
            {tile.label}
          </span>
          {tile.tagline && (
            <span className="tile-tag" title={tile.tagline}>
              {tile.tagline}
            </span>
          )}
        </div>
      </button>

      <div className="tile-act">
        <button
          type="button"
          className="tile-act-btn ed"
          tabIndex={tabIndex}
          aria-label={`Edit ${tile.label}`}
          title="Edit chat"
          onClick={(e) => {
            e.stopPropagation();
            onEditChat(tile.chatId);
          }}
        >
          <Icon name="pencil" />
        </button>
        <button
          type="button"
          className="tile-act-btn pn"
          tabIndex={tabIndex}
          aria-label={tile.pinned ? `Unpin ${tile.label}` : `Pin ${tile.label}`}
          aria-pressed={!!tile.pinned}
          onClick={(e) => {
            e.stopPropagation();
            onTogglePin(tile.id);
          }}
        >
          <Icon name="pin" />
        </button>
        <button
          type="button"
          className="tile-act-btn rm"
          tabIndex={tabIndex}
          aria-label={`Remove ${tile.label}`}
          title="Remove chat"
          onClick={(e) => {
            e.stopPropagation();
            onRemoveChat(tile.chatId);
          }}
        >
          <Icon name="trash" />
        </button>
      </div>
    </div>
  );
}
