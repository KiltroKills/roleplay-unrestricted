import { CornerActions } from './CornerActions';
import type { ChatRow, ChatRowActions } from '../lib/chatRows';
import { plainName } from '../lib/format';

/** The icons of a chat's or a folder's card on Home, in its row of a list. */
export function RowActions({ row, actions }: { row: ChatRow; actions: ChatRowActions }) {
  if (row.folder) {
    const { id, title } = row.folder;
    return (
      <CornerActions
        isRow
        label={title}
        what="folder"
        isPinned={!!row.pinned}
        onEdit={() => actions.onEditFolder(id)}
        onTogglePin={() => actions.onTogglePin(id)}
        onRemove={() => actions.onRemoveFolder(id)}
      />
    );
  }
  const { chat, tile } = row;
  return (
    <CornerActions
      isRow
      label={plainName(chat.title)}
      what="chat"
      isPinned={!!row.pinned}
      isInFolder={!!tile?.folderId}
      onFolder={tile && (() => actions.onFolder(tile.id))}
      onEdit={() => actions.onEditChat(chat.id)}
      onTogglePin={() => tile && actions.onTogglePin(tile.id)}
      onRemove={() => actions.onRemoveChat(chat.id)}
    />
  );
}
