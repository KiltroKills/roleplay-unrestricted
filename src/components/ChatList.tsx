import { useState, type RefObject } from 'react';
import type { Character, ChatThread, HomeTile, TileFolder } from '../types';
import { Icon } from './Icons';
import { ChatFaces } from './Portrait';
import { RowActions } from './RowActions';
import { chatIdsOf, chatRows, type ChatLine, type ChatRowActions } from '../lib/chatRows';
import { cn } from '../lib/cn';
import { chatsIn } from '../lib/folders';
import { plainName, splitPreviewSpeaker } from '../lib/format';
import { inList, useMenuDrag } from '../lib/menuDrag';
import { formatWhen } from '../lib/time';

interface ChatListProps {
  /** Those that are listed, in their order. */
  chats: ChatThread[];
  tiles: HomeTile[];
  /** None while a search is on, which looks in all of them. */
  folders?: TileFolder[];
  charactersById: Record<string, Character>;
  now: number;
  /** What scrolls. */
  scroll: RefObject<HTMLElement | null>;
  canReorder: boolean;
  actions: ChatRowActions;
  onOpen: (chatId: string) => void;
  /** The chats that were moved about in their new order, and what it was that moved. */
  onReorder: (order: string[], note: string) => void;
}

/** The chats under Chats. They are dragged up and down as the rows of the menu are, and a folder opens in its place. */
export function ChatList({ chats, tiles, folders, charactersById, now, scroll, canReorder, actions, onOpen, onReorder }: ChatListProps) {
  const [openIds, setOpenIds] = useState<string[]>([]);
  const rows = chatRows(chats, tiles, folders);
  const { handlers } = useMenuDrag({
    root: scroll,
    isOn: canReorder,
    onMove: (_, order, movedId) => {
      const moved = rows.find((r) => r.id === movedId);
      const name = moved?.folder?.title ?? plainName(chats.find((c) => c.id === movedId)?.title ?? '');
      onReorder(chatIdsOf(rows, order), `${name} is now ${order.indexOf(movedId) + 1} of ${order.length}.`);
    },
  });

  const meta = (unread: number, updatedAt: number) => (
    <div className="cl-when">
      {unread > 0 && (
        <span className="cl-badge" aria-label={`${unread} unread`}>
          {unread}
        </span>
      )}
      <span className="cl-ts">{formatWhen(updatedAt, now)}</span>
    </div>
  );

  const renderLine = (line: ChatLine, list: string) => {
    const { chat } = line;
    const { speaker, rest } = splitPreviewSpeaker(chat.preview);
    return (
      <div key={chat.id} className={cn('cl-row', line.pinned && 'pinned')} data-own={chat.id} {...inList(list, chat.id)}>
        <button type="button" className="row-open" aria-label={plainName(chat.title)} onClick={() => onOpen(chat.id)} />
        <div className={cn('cl-av', chat.avatars.length > 1 && 'two')}>
          <ChatFaces chat={chat} charactersById={charactersById} />
        </div>
        <div className="cl-tx">
          <div className={cn('cl-tt', chat.isNameTitle && 'nm')}>{plainName(chat.title)}</div>
          <div className="cl-pv">
            {speaker && <span className="who">{speaker}</span>}
            {speaker ? ' ' + rest : rest}
          </div>
        </div>
        <div className="cl-meta">
          {meta(chat.unread ?? 0, chat.updatedAt)}
          <RowActions row={line} actions={actions} />
        </div>
      </div>
    );
  };

  return (
    <div className="cl-list" {...handlers}>
      {rows.map((row) => {
        // Pinned ones stay in front, so each moves only among its own kind.
        const list = row.pinned ? 'pinned' : 'chats';
        if (!row.folder) return renderLine(row, list);
        const { id, folder, lines } = row;
        const isOpen = openIds.includes(id);
        const within = lines.map((l) => l.chat);
        return (
          <div key={id} className="cl-folder" {...inList(list, id)}>
            <div className={cn('cl-row', row.pinned && 'pinned')} data-own={id}>
              <button
                type="button"
                className="row-open"
                aria-expanded={isOpen}
                aria-label={`Folder: ${folder.title}, ${chatsIn({ tiles: lines })}`}
                onClick={() => setOpenIds((prev) => (isOpen ? prev.filter((x) => x !== id) : [...prev, id]))}
              />
              <div className="cl-av">
                <span className="no-face" aria-hidden="true">
                  <Icon name={isOpen ? 'folder-open' : 'folder'} />
                </span>
              </div>
              <div className="cl-tx">
                <div className="cl-tt nm">{folder.title}</div>
                <div className="cl-pv">
                  <span className="who">{chatsIn({ tiles: lines })}:</span> {within.map((c) => plainName(c.title)).join(', ')}
                </div>
              </div>
              <div className="cl-meta">
                {meta(
                  within.reduce((sum, c) => sum + (c.unread ?? 0), 0),
                  Math.max(...within.map((c) => c.updatedAt)),
                )}
                <RowActions row={row} actions={actions} />
              </div>
            </div>
            {isOpen && <div className="cl-in">{lines.map((line) => renderLine(line, `${line.pinned ? 'pinned' : 'chats'} in ${id}`))}</div>}
          </div>
        );
      })}
    </div>
  );
}
