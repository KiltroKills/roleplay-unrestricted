import type { CSSProperties } from 'react';
import type { Character } from '../types';
import { CornerActions } from './CornerActions';
import { SkimCard } from './SkimCard';
import { pinnedFirst } from '../lib/arrange';
import type { FilledFolder } from '../lib/folders';
import { plainName } from '../lib/format';

interface FolderTileProps {
  folder: FilledFolder;
  charactersById: Map<string, Character>;
  /** Its place in the grid, counted from the card of Create and Roll. */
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

/** Several chats of a page as one card. A mouse goes through them, each by the face it starts with. */
export function FolderTile({ folder, charactersById, onOpen, onEdit, onTogglePin, onRemove, ...placed }: FolderTileProps) {
  const { id, title, pageId } = folder;
  const isPinned = !!folder.pinned;
  const parts = pinnedFirst(folder.tiles).map((tile) => ({
    id: tile.id,
    name: plainName(tile.label),
    line: tile.tagline,
    photo: tile.photos[0],
    videoId: charactersById.get(tile.characterIds[0])?.videoId,
  }));
  return (
    <SkimCard
      {...placed}
      {...{ id, title, pageId, isPinned, parts }}
      isFolder
      line={parts.map(({ name }) => name).join(', ')}
      isNames
      actions={
        <CornerActions label={title} what="folder" isPinned={isPinned} onEdit={() => onEdit(id)} onTogglePin={() => onTogglePin(id)} onRemove={() => onRemove(id)} />
      }
      onOpen={() => onOpen(id)}
    />
  );
}
