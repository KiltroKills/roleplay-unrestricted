import type { CSSProperties } from 'react';
import { CornerActions } from './CornerActions';
import { Icon } from './Icons';
import { Portrait } from './Portrait';
import { pinnedFirst } from '../lib/arrange';
import { cn } from '../lib/cn';
import { chatsIn, type FilledFolder } from '../lib/folders';

/** How many of the faces in a folder show on it. */
const FACES = 4;

interface FolderTileProps {
  folder: FilledFolder;
  /** Its place in the grid, counted from the Create tile. */
  cell: number;
  /** In hand, and whether it is over a page's tab. */
  isHeld: boolean;
  isOverTab: boolean;
  /** A chat that is held over it would go in. */
  isDrop: boolean;
  style: CSSProperties;
  eager: boolean;
  onOpen: (folderId: string) => void;
  onEdit: (folderId: string) => void;
  onTogglePin: (folderId: string) => void;
  onRemove: (folderId: string) => void;
}

/** Several chats of a page as one card, with the first faces of them on it. It is a `.tile` like any other, so every look of the cards goes for it. */
export function FolderTile({ folder, cell, isHeld, isOverTab, isDrop, style, eager, onOpen, onEdit, onTogglePin, onRemove }: FolderTileProps) {
  const { id, title } = folder;
  const shown = pinnedFirst(folder.tiles).slice(0, FACES);
  return (
    <div
      className={cn('tile folder', folder.pinned && 'pinned', isHeld && 'held', isOverTab && 'over-tab', isDrop && 'drop')}
      style={style}
      data-tile={id}
      data-own={id}
      data-page={folder.pageId}
      data-cell={cell}
    >
      <button
        type="button"
        className="tile-open"
        aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown"
        onClick={() => onOpen(id)}
      >
        <span className="tile-folder" aria-hidden="true">
          {Array.from({ length: FACES }, (_, i) => {
            const tile = shown[i];
            return (
              <span key={tile?.id ?? i} className="tf-face">
                {tile?.photos[0] ? (
                  <Portrait photo={tile.photos[0]} loading={eager ? 'eager' : 'lazy'} />
                ) : (
                  tile && <Icon name="user" />
                )}
              </span>
            );
          })}
        </span>
        <div className="tile-foot">
          <span className="tile-name" title={title}>
            <span className="sr-only">Folder: </span>
            {title}
          </span>
          <span className="tile-tag">
            <Icon name="folder" />
            {chatsIn(folder)}
          </span>
        </div>
      </button>

      <CornerActions
        label={title}
        what="folder"
        isPinned={!!folder.pinned}
        onEdit={() => onEdit(id)}
        onTogglePin={() => onTogglePin(id)}
        onRemove={() => onRemove(id)}
      />
    </div>
  );
}
