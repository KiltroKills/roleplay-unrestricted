import { useContext, type CSSProperties } from 'react';
import type { Character } from '../types';
import { Deck } from './Deck';
import { CornerActions } from './CornerActions';
import { LookContext } from './Covers';
import { Icon } from './Icons';
import { Portrait } from './Portrait';
import { MAX_CHAT_CHARACTERS } from '../data/seed';
import { cn } from '../lib/cn';
import { chatsIn, facesIn, type FilledFolder } from '../lib/folders';

interface FolderTileProps {
  folder: FilledFolder;
  charactersById: Map<string, Character>;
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

/**
 * Several chats of a page as one card, on which everyone in them comes up in turn. With one character it is a `.tile` like any other, so every look of the cards goes for it either way.
 */
export function FolderTile({ folder, charactersById, cell, isHeld, isOverTab, isDrop, style, eager, onOpen, onEdit, onTogglePin, onRemove }: FolderTileProps) {
  const isCovered = useContext(LookContext).front !== 'home';
  const { id, title, pageId } = folder;
  const isPinned = !!folder.pinned;
  const faces = facesIn(folder).slice(0, MAX_CHAT_CHARACTERS);
  const foot = (
    <>
      <span className="tile-name" title={title}>
        <span className="sr-only">Folder: </span>
        {title}
      </span>
      <span className="tile-tag">
        <Icon name="folder" />
        {chatsIn(folder)}
      </span>
    </>
  );
  const actions = (
    <CornerActions label={title} what="folder" isPinned={isPinned} onEdit={() => onEdit(id)} onTogglePin={() => onTogglePin(id)} onRemove={() => onRemove(id)} />
  );
  const videoOf = (who: string) => charactersById.get(who)?.videoId;

  if (faces.length > 1) {
    return (
      <Deck
        {...{ id, pageId, cell, isPinned, isHeld, isOverTab, isDrop, style, eager, actions }}
        className="folder"
        label={`Folder: ${title}`}
        cards={faces.map((face) => ({ photo: face.photo, videoId: videoOf(face.id), foot }))}
        onOpen={() => onOpen(id)}
      />
    );
  }
  const [face] = faces;
  return (
    <div
      className={cn('tile folder', isPinned && 'pinned', isHeld && 'held', isOverTab && 'over-tab', isDrop && 'drop')}
      style={style}
      data-tile={id}
      data-own={id}
      data-page={pageId}
      data-cell={cell}
    >
      <button
        type="button"
        className="tile-open"
        aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown"
        onClick={() => onOpen(id)}
      >
        {face ? (
          <Portrait photo={face.photo} videoId={videoOf(face.id)} isCovered={isCovered} loading={eager ? 'eager' : 'lazy'} />
        ) : (
          <span className="tile-empty" aria-hidden="true">
            <Icon name="user" />
          </span>
        )}
        <div className="tile-foot">{foot}</div>
      </button>
      {actions}
    </div>
  );
}
