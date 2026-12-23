import { useRef, useState, type ReactNode } from 'react';
import type { Character, ChatThread, MenuPart, TabId, Theme } from '../types';
import { Icon } from './Icons';
import { ChatFaces, Face } from './Portrait';
import { Says } from './Says';
import { SearchField } from './SearchField';
import { mergeOrder } from '../lib/arrange';
import { splitByDay } from '../lib/chats';
import { splitPreviewSpeaker } from '../lib/format';
import { cn } from '../lib/cn';
import { inList, useMenuDrag } from '../lib/menuDrag';
import { isPartHidden } from '../lib/own';
import { characterMatches, chatMatches } from '../lib/search';
import {
  getDrawerParts,
  getMenuParts,
  isCustomizeKept,
  isMenuItemHidden,
  isPage,
  type Arrangement,
} from '../lib/theme';
import { formatWhen, useNow } from '../lib/time';

interface SidebarProps {
  open: boolean;
  isDesktop: boolean;
  activeTab: TabId;
  activeChatId: string | null;
  characters: Character[];
  charactersById: Record<string, Character>;
  chats: ChatThread[];
  theme: Theme;
  /** Something was dragged to another place, and that is not saved yet. */
  isArranged: boolean;
  canArrange: boolean;
  onCloseDrawer: () => void;
  onSelectTab: (tab: TabId) => void;
  onOpenCreate: () => void;
  onOpenCustomize: () => void;
  onOpenQuickChat: (characterId: string) => void;
  onEditCharacter: (characterId: string) => void;
  /** Asks first. */
  onRemoveCharacter: (characterId: string) => void;
  onOpenChat: (chatId: string) => void;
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
  characters: 'Characters',
  chats: 'Chats',
};
const nameOfPart = (id: MenuPart) => (isPage(id) ? MENU_ITEMS[id].label : PART_NAMES[id]);

export function Sidebar({
  open,
  isDesktop,
  activeTab,
  activeChatId,
  characters,
  charactersById,
  chats,
  theme,
  isArranged,
  canArrange,
  onCloseDrawer,
  onSelectTab,
  onOpenCreate,
  onOpenCustomize,
  onOpenQuickChat,
  onEditCharacter,
  onRemoveCharacter,
  onOpenChat,
  onArrange,
  onSaveArranged,
  onResetArranged,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const showSearch = !isMenuItemHidden(theme, 'search');
  const q = showSearch ? query.trim().toLowerCase() : '';

  const filteredChars = q ? characters.filter((c) => characterMatches(c, q)) : characters;

  const now = useNow();
  const foundChats = q ? chats.filter((c) => chatMatches(c, Object.values(charactersById), q)) : chats;
  const { today, earlier } = splitByDay(foundChats, now);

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
      } else if (list === 'characters' || list === 'pinned') {
        const ids = characters.map((c) => c.id);
        onArrange('characterOrder', mergeOrder(ids, order), `${charactersById[movedId]?.name} ${place}`);
      } else {
        const ids = chats.map((c) => c.id);
        onArrange('chatOrder', mergeOrder(ids, order), `${chats.find((c) => c.id === movedId)?.title} ${place}`);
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

  const renderChatRow = (chat: ChatThread, list: 'today' | 'earlier') => {
    const isActive = activeChatId === chat.id;
    const { speaker, rest } = splitPreviewSpeaker(chat.preview);
    return (
      <button
        key={chat.id}
        type="button"
        className={cn('dr-chat', isActive && 'active')}
        aria-current={isActive ? 'page' : undefined}
        data-own={chat.id}
        {...inList(list, chat.id)}
        onClick={() => {
          onOpenChat(chat.id);
          onCloseDrawer();
        }}
      >
        <div className="avs">
          <ChatFaces chat={chat} charactersById={charactersById} />
        </div>
        <div className="tx">
          <div className={cn('tt', chat.isNameTitle && 'nm')}>{chat.title}</div>
          <div className="pv">
            {speaker && <span className="who">{speaker}</span>}
            {speaker ? ' ' + rest : rest}
          </div>
        </div>
        <span className="ts">{formatWhen(chat.updatedAt, now)}</span>
      </button>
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
          isPartHidden(theme, 'create'),
          <button type="button" className="sb-create" onClick={onOpenCreate}>
            <Icon name="plus" part="create" />
            <span>
              <Says part="create">Create</Says>
            </span>
          </button>,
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
      case 'characters':
        return (
          filteredChars.length > 0 && (
            <div key={id} className="sb-list" {...inList('menu', id)}>
              {title('Characters')}
              {filteredChars.map((ch) => (
                <div
                  key={ch.id}
                  className="dr-row two"
                  data-own={ch.id}
                  // Pinned ones stay in front, so each moves only among its own kind.
                  {...inList(ch.pinned ? 'pinned' : 'characters', ch.id)}
                >
                  <button
                    type="button"
                    className="dr-open"
                    aria-label={`Start chat with ${ch.name}`}
                    // A long name is cut off beside the buttons.
                    title={ch.name}
                    onClick={() => {
                      onCloseDrawer();
                      onOpenQuickChat(ch.id);
                    }}
                  />
                  <Face src={ch.face} videoId={ch.videoId} />
                  <span className="nm">{ch.name}</span>
                  <div className="dr-acts">
                    <button
                      type="button"
                      className="dr-act dr-edit"
                      aria-label={`Edit ${ch.name}`}
                      title="Edit character"
                      onClick={() => {
                        onCloseDrawer();
                        onEditCharacter(ch.id);
                      }}
                    >
                      <Icon name="pencil" part="character-edit" />
                    </button>
                    <span className="new" aria-hidden="true">
                      <Icon name="square-pen" part="character-rows" />
                    </span>
                    <button
                      type="button"
                      className="dr-act dr-remove"
                      aria-label={`Remove ${ch.name}`}
                      title="Remove character"
                      onClick={() => onRemoveCharacter(ch.id)}
                    >
                      <Icon name="trash" part="character-remove" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        );
      case 'chats':
        return (
          foundChats.length > 0 && (
            <div key={id} className="sb-list" {...inList('menu', id)}>
              {today.length > 0 && title('Today')}
              {today.map((chat) => renderChatRow(chat, 'today'))}
              {earlier.length > 0 && title('Earlier')}
              {earlier.map((chat) => renderChatRow(chat, 'earlier'))}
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

        {q && foundChats.length === 0 && filteredChars.length === 0 && (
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
