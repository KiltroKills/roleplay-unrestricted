import { useContext, type CSSProperties } from 'react';
import type { Character, HomeTile } from '../types';
import { CornerActions } from './CornerActions';
import { LookContext } from './Covers';
import { Icon } from './Icons';
import { Portrait } from './Portrait';
import { SkimCard, type SkimPart } from './SkimCard';
import { MAX_CHAT_CHARACTERS } from '../data/seed';
import { chatTagline } from '../lib/cast';
import { cn } from '../lib/cn';

interface GridTileProps {
  tile: HomeTile;
  /** Its characters, in the order of their photos. */
  cast: (Character | undefined)[];
  /** Its place in the grid, counted from the card of Create and Roll. */
  cell: number;
  /** In hand, and whether it is over a page's tab. */
  isHeld: boolean;
  isOverTab: boolean;
  isOverFolder?: boolean;
  style: CSSProperties;
  isHero: boolean;
  eager: boolean;
  onOpenChat: (chatId: string) => void;
  onFolder?: (tileId: string) => void;
  onEditChat: (chatId: string) => void;
  onTogglePin: (tileId: string) => void;
  onRemoveChat: (chatId: string) => void;
}

export function GridTile({
  tile,
  cast,
  cell,
  isHeld,
  isOverTab,
  isOverFolder,
  style,
  isHero,
  eager,
  onOpenChat,
  onFolder,
  onEditChat,
  onTogglePin,
  onRemoveChat,
}: GridTileProps) {
  // An open chat and the other tabs lie on top of Home.
  const isCovered = useContext(LookContext).front !== 'home';
  const actions = (
    <CornerActions
      label={tile.label}
      what="chat"
      isPinned={!!tile.pinned}
      isInFolder={!!tile.folderId}
      onFolder={onFolder && (() => onFolder(tile.id))}
      onEdit={() => onEditChat(tile.chatId)}
      onTogglePin={() => onTogglePin(tile.id)}
      onRemove={() => onRemoveChat(tile.chatId)}
    />
  );
  if (tile.isGroup) {
    const parts = tile.photos.slice(0, MAX_CHAT_CHARACTERS).map((photo, i): SkimPart => {
      const one = cast[i];
      return { id: tile.characterIds[i] ?? `${i}`, name: one?.name ?? 'Someone', line: one && chatTagline([one], ''), photo, videoId: one?.videoId };
    });
    const names = parts.map(({ name }) => name);
    // Under a name that says who is in it already comes the tagline.
    const isNamed = names.every((name) => tile.label.includes(name));
    return (
      <SkimCard
        {...{ cell, isHeld, isOverTab, isOverFolder, style, eager, parts, actions }}
        id={tile.id}
        title={tile.label}
        line={isNamed ? tile.tagline : names.join(', ')}
        isNames={!isNamed}
        pageId={tile.pageId}
        isPinned={tile.pinned}
        onOpen={() => onOpenChat(tile.chatId)}
      />
    );
  }
  return (
    <div
      className={cn('tile', tile.pinned && 'pinned', isHeld && 'held', isOverTab && 'over-tab', isOverFolder && 'over-folder')}
      style={style}
      data-tile={tile.id}
      data-own={tile.id}
      data-page={tile.pageId}
      data-cell={cell}
    >
      <button
        type="button"
        className="tile-open"
        aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown"
        onClick={() => onOpenChat(tile.chatId)}
      >
        {tile.photos.length === 0 ? (
          <span className="tile-empty" aria-hidden="true">
            <Icon name="user" />
          </span>
        ) : (
          <Portrait
            photo={tile.photos[0]}
            videoId={cast[0]?.videoId}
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

      {actions}
    </div>
  );
}
