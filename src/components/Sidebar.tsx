import { Fragment, useRef, useState, type ReactNode } from 'react';
import type { Character, ChatThread, HomeTile, MenuPart, TabId, Theme, TileFolder } from '../types';
import { Icon } from './Icons';
import { ChatFaces } from './Portrait';
import { RollButton } from './RollButton';
import { RowActions } from './RowActions';
import { Says } from './Says';
import { SearchField } from './SearchField';
import { mergeOrder } from '../lib/arrange';
import { chatIdsOf, chatRows, findChats, type ChatLine, type ChatRow, type ChatRowActions } from '../lib/chatRows';
import { chatsIn } from '../lib/folders';
import { plainName } from '../lib/format';
import { cn } from '../lib/cn';
import { inList, useMenuDrag } from '../lib/menuDrag';
import { isPartHidden } from '../lib/own';
import {
  getDrawerParts,
  getMenuParts,
  isCustomizeKept,
  isMenuItemHidden,
  isPage,
  type Arrangement,
} from '../lib/theme';
import { isSameDay, useNow } from '../lib/time';

interface SidebarProps {
  open: boolean;
  isDesktop: boolean;
  activeTab: TabId;
  activeChatId: string | null;
  charactersById: Record<string, Character>;
  chats: ChatThread[];
  /** Their tiles on Home, and the folders those are in. */
  tiles: HomeTile[];
  folders?: TileFolder[];
  theme: Theme;
  /** Something was dragged to another place, and that is not saved yet. */
  isArranged: boolean;
  canArrange: boolean;
  onCloseDrawer: () => void;
  onSelectTab: (tab: TabId) => void;
  onOpenCreate: () => void;
  /** When the dice can be rolled again. */
  rollReadyAt: number;
  onRoll: () => void;
  onOpenCustomize: () => void;
  onOpenChat: (chatId: string) => void;
  /** The icons in a chat's row. */
  rowActions: ChatRowActions;
  /** `note` says what moved where. */
  onArrange: (what: keyof Arrangement, order: string[], note: string) => void;
  onSaveArranged: () => void;
  onResetArranged: () => void;
}

export const MENU_ITEMS: Record<TabId, { label: string; icon: string }> = {
  home: { label: 'Home', icon: 'house' },
  chat: { label: 'Chat', icon: 'msg' },
  profile: { label: 'Profile', icon: 'user' },
  shop: { label: 'Shop', icon: 'bag' },
  settings: { label: 'Settings', icon: 'gear' },
};

/** The rest of the menu's parts, for saying which one moved. */
const PART_NAMES: Record<Exclude<MenuPart, TabId>, string> = {
  logo: 'Logo',
  create: 'Create',
  customize: 'Customize',
  search: 'Search chats',
  chats: 'Chats',
};
const nameOfPart = (id: MenuPart) => (isPage(id) ? MENU_ITEMS[id].label : PART_NAMES[id]);

export function Sidebar({
  open,
  isDesktop,
  activeTab,
  activeChatId,
  charactersById,
  chats,
  tiles,
  folders,
  theme,
  isArranged,
  canArrange,
  onCloseDrawer,
  onSelectTab,
  onOpenCreate,
  rollReadyAt,
  onRoll,
  onOpenCustomize,
  onOpenChat,
  rowActions,
  onArrange,
  onSaveArranged,
  onResetArranged,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const showSearch = !isMenuItemHidden(theme, 'search');
  const q = showSearch ? query.trim().toLowerCase() : '';

  const now = useNow();
  /** The folders that are open here. */
  const [openIds, setOpenIds] = useState<string[]>([]);
  // A search looks in all folders.
  const foundChats = q ? findChats(chats, Object.values(charactersById), tiles, folders, q) : chats;
  const rows = chatRows(foundChats, tiles, q ? undefined : folders);
  const isToday = (row: ChatRow) => (row.folder ? row.lines : [row]).some((line) => isSameDay(line.chat.updatedAt, now));
  const free = rows.filter((row) => !row.pinned);
  /** Each with its title, and the list its rows are dragged in. */
  const groups: [name: string, list: string, rows: ChatRow[]][] = [
    ['Pinned', 'pinned', rows.filter((row) => row.pinned)],
    ['Today', 'today', free.filter(isToday)],
    ['Earlier', 'earlier', free.filter((row) => !isToday(row))],
  ];

  const parts = isDesktop ? getMenuParts(theme) : getDrawerParts(theme);

  const rootRef = useRef<HTMLElement>(null);
  const { remember, handlers } = useMenuDrag({
    root: rootRef,
    isOn: canArrange,
    onMove: (list, order, movedId) => {
      const place = `is now ${order.indexOf(movedId) + 1} of ${order.length}.`;
      // Only what is on show was dragged about. Anything hidden keeps its place.
      if (list === 'menu') {
        const next = mergeOrder(parts, order as MenuPart[]);
        onArrange(isDesktop ? 'menuOrder' : 'drawerOrder', next, `${nameOfPart(movedId as MenuPart)} ${place}`);
      } else {
        const ids = chats.map((c) => c.id);
        const name = rows.find((row) => row.id === movedId)?.folder?.title ?? plainName(chats.find((c) => c.id === movedId)?.title ?? '');
        onArrange('chatOrder', mergeOrder(ids, chatIdsOf(rows, order)), `${name} ${place}`);
      }
    },
  });
  /** Save and Reset go away with the click, and the focus with them. */
  const finish = (act: () => void) => {
    remember();
    act();
    rootRef.current?.focus({ preventScroll: true });
  };

  const renderPage = (id: TabId) => {
    const item = MENU_ITEMS[id];
    const isActive = !activeChatId && activeTab === id;
    return (
      <button
        key={id}
        type="button"
        className={cn('dr-row', isActive && 'on')}
        aria-current={isActive ? 'page' : undefined}
        data-own={id}
        {...inList('menu', id)}
        onClick={() => onSelectTab(id)}
      >
        <Icon name={item.icon} part="rows" own={id} />
        <span>
          <Says part="rows" own={id}>
            {item.label}
          </Says>
        </span>
      </button>
    );
  };

  const title = (words: string) => (
    <div className="dr-label" data-own={words.toLowerCase()}>
      <Says part="menu-title" own={words.toLowerCase()}>
        {words}
      </Says>
    </div>
  );

  const openChat = (chatId: string) => {
    onOpenChat(chatId);
    onCloseDrawer();
  };
  const renderChat = (line: ChatLine, list: string) => {
    const { chat } = line;
    const isActive = activeChatId === chat.id;
    const name = plainName(chat.title);
    return (
      <div
        key={chat.id}
        className={cn('dr-chat', isActive && 'active', line.pinned && 'pinned')}
        data-own={chat.id}
        {...inList(list, chat.id)}
      >
        <button
          type="button"
          className="row-open"
          aria-label={name}
          aria-current={isActive ? 'page' : undefined}
          // A long name is cut off.
          title={name}
          onClick={() => openChat(chat.id)}
        />
        <span className={cn('avs', chat.avatars.length > 1 && 'two')}>
          <ChatFaces chat={chat} charactersById={charactersById} />
        </span>
        <span className="tt">{name}</span>
        <RowActions row={line} actions={rowActions} />
      </div>
    );
  };

  const renderRow = (row: ChatRow, list: string) => {
    if (!row.folder) return renderChat(row, list);
    const { id, folder, lines } = row;
    const isOpen = openIds.includes(id);
    const words = `${folder.title}, ${chatsIn({ tiles: lines })}`;
    return (
      <div key={id} className="dr-folder" {...inList(list, id)}>
        <div
          // The chat that is open cannot be seen in it.
          className={cn('dr-chat', !isOpen && lines.some((l) => l.id === activeChatId) && 'active', row.pinned && 'pinned')}
          data-own={id}
        >
          <button
            type="button"
            className="row-open"
            aria-expanded={isOpen}
            aria-label={`Folder: ${words}`}
            title={words}
            onClick={() => setOpenIds((prev) => (isOpen ? prev.filter((x) => x !== id) : [...prev, id]))}
          />
          <span className="avs">
            <span className="no-face" aria-hidden="true">
              <Icon name={isOpen ? 'folder-open' : 'folder'} />
            </span>
          </span>
          <span className="tt">{folder.title}</span>
          <RowActions row={row} actions={rowActions} />
        </div>
        {isOpen && <div className="dr-in">{lines.map((line) => renderChat(line, `${line.pinned ? 'pinned' : 'chats'} in ${id}`))}</div>}
      </div>
    );
  };

  /** One of the buttons at the top, or the logo. */
  const block = (id: MenuPart, isHidden: boolean, button: ReactNode) => (
    <div key={id} className={cn('sb-part', isHidden && 'off')} {...inList('menu', id)}>
      {button}
    </div>
  );

  /** The drawer on phones has these as rows. */
  const drawerRow = (id: MenuPart, own: string, icon: string, words: string, onClick: () => void) => (
    <button
      key={id}
      type="button"
      className="dr-row sb-mobile-only"
      aria-haspopup={id === 'customize' ? 'dialog' : undefined}
      data-own={own}
      data-keep={id === 'customize' ? '' : undefined}
      {...inList('menu', id)}
      onClick={() => {
        onCloseDrawer();
        onClick();
      }}
    >
      <Icon name={icon} part="rows" own={own} />
      <span>
        <Says part="rows" own={own}>
          {words}
        </Says>
      </span>
    </button>
  );

  const renderPart = (id: Exclude<MenuPart, TabId>) => {
    switch (id) {
      case 'logo':
        return block(
          id,
          false,
          <button type="button" className="wordmark-btn" onClick={() => onSelectTab('home')}>
            <span className="wordmark">
              <Says part="logo">(anycharacter.ai)</Says>
            </span>
          </button>,
        );
      case 'create':
        if (!isDesktop) return drawerRow(id, 'new-chat', 'square-pen', 'New chat', onOpenCreate);
        return block(
          id,
          isPartHidden(theme, 'create') && isPartHidden(theme, 'roll'),
          <div className="sb-pair">
            <button type="button" className="sb-create" onClick={onOpenCreate}>
              <Icon name="plus" part="create" />
              <span>
                <Says part="create">Create</Says>
              </span>
            </button>
            <RollButton className="sb-roll" part="roll" readyAt={rollReadyAt} onRoll={onRoll} />
          </div>,
        );
      case 'customize':
        if (!isDesktop) return drawerRow(id, 'customize', 'sliders', 'Customize', onOpenCustomize);
        return block(
          id,
          isPartHidden(theme, 'customize') && !isCustomizeKept(theme),
          <button
            type="button"
            className="sb-customize"
            aria-haspopup="dialog"
            data-keep={isCustomizeKept(theme) ? '' : undefined}
            onClick={onOpenCustomize}
          >
            <Icon name="sliders" part="customize" />
            <span>
              <Says part="customize">Customize</Says>
            </span>
          </button>,
        );
      case 'search':
        return (
          showSearch && (
            <SearchField
              key={id}
              label="Search chats"
              part="menu-search"
              value={query}
              onChange={setQuery}
              {...inList('menu', id)}
            />
          )
        );
      case 'chats':
        return (
          rows.length > 0 && (
            <div key={id} className="sb-list" {...inList('menu', id)}>
              {groups.map(
                ([name, list, of]) =>
                  of.length > 0 && (
                    <Fragment key={list}>
                      {title(name)}
                      {of.map((row) => renderRow(row, list))}
                    </Fragment>
                  ),
              )}
            </div>
          )
        );
    }
  };

  /** All parts from the top. Pages next to each other are links of one group. */
  const renderParts = () => {
    const shown: ReactNode[] = [];
    let pages: TabId[] = [];
    let groups = 0;
    const endGroup = () => {
      if (pages.length === 0) return;
      shown.push(
        <nav key={`pages-${groups}`} className="sb-nav-desk" aria-label={['Main', 'More'][groups] ?? `More ${groups}`}>
          {pages.map(renderPage)}
        </nav>,
      );
      groups += 1;
      pages = [];
    };
    for (const id of parts) {
      if (!isPage(id)) {
        endGroup();
        shown.push(renderPart(id));
      } else if (!isDesktop) {
        shown.push(drawerRow(id, 'home', 'house', 'Home', () => onSelectTab('home')));
      } else if (!isMenuItemHidden(theme, id)) {
        pages.push(id);
      }
    }
    endGroup();
    return shown;
  };

  return (
    <>
      <div
        className={cn('drawer-backdrop', open && 'open')}
        aria-hidden="true"
        onClick={onCloseDrawer}
      />
      <aside
        ref={rootRef}
        className={cn('sidebar', open && 'open', isArranged && 'arranged')}
        aria-label="Sidebar navigation and chats"
        data-slot="sidebar"
        tabIndex={-1}
        {...handlers}
      >
        {renderParts()}

        {q && foundChats.length === 0 && (
          <div className="empty-state">
            <p>No chats match your search.</p>
            <button type="button" className="empty-action" onClick={() => setQuery('')}>
              Clear search
            </button>
          </div>
        )}

        {isArranged && (
          <div className="sb-keep" role="group" aria-label="New order" data-slot="menu-keep">
            <button type="button" className="btn-primary" onClick={() => finish(onSaveArranged)}>
              Save
            </button>
            <button type="button" className="sb-reset" onClick={() => finish(onResetArranged)}>
              Reset
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
