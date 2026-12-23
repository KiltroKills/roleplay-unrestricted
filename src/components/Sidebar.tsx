import { useState } from 'react';
import type { Character, ChatThread, TabId, Theme } from '../types';
import { Icon } from './Icons';
import { Says, useSays } from './Says';
import { getImageDims } from '../data/assets';
import { splitPreviewSpeaker } from '../lib/format';
import { cn } from '../lib/cn';
import { characterMatches, chatMatches } from '../lib/search';
import { getMenuPages, isCustomizeKept, isMenuItemHidden } from '../lib/theme';
import { formatWhen, isSameDay, useNow } from '../lib/time';

interface SidebarProps {
  open: boolean;
  activeTab: TabId;
  activeChatId: string | null;
  characters: Character[];
  chats: ChatThread[];
  theme: Theme;
  onCloseDrawer: () => void;
  onSelectTab: (tab: TabId) => void;
  onOpenCreate: () => void;
  onOpenCustomize: () => void;
  onOpenQuickChat: (characterId: string) => void;
  onOpenChat: (chatId: string) => void;
}

export const MENU_ITEMS: Record<TabId, { label: string; icon: string }> = {
  home: { label: 'Home', icon: 'house' },
  chat: { label: 'Chat', icon: 'msg' },
  profile: { label: 'Profile', icon: 'user' },
  shop: { label: 'Shop', icon: 'bag' },
  settings: { label: 'Settings', icon: 'gear' },
};

export function Sidebar({
  open,
  activeTab,
  activeChatId,
  characters,
  chats,
  theme,
  onCloseDrawer,
  onSelectTab,
  onOpenCreate,
  onOpenCustomize,
  onOpenQuickChat,
  onOpenChat,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const showSearch = !isMenuItemHidden(theme, 'search');
  const q = showSearch ? query.trim().toLowerCase() : '';

  const filteredChars = q ? characters.filter((c) => characterMatches(c, q)) : characters;

  const now = useNow();
  const foundChats = q ? chats.filter((c) => chatMatches(c, characters, q)) : chats;
  const todayChats = foundChats.filter((c) => isSameDay(c.updatedAt, now));
  const earlierChats = foundChats.filter((c) => !isSameDay(c.updatedAt, now));

  const pages = getMenuPages(theme);
  const searchHint = useSays('menu-search', 'Search chats');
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

  const renderChatRow = (chat: ChatThread) => {
    const isActive = activeChatId === chat.id;
    const { speaker, rest } = splitPreviewSpeaker(chat.preview);
    return (
      <button
        key={chat.id}
        type="button"
        className={cn('dr-chat', isActive && 'active')}
        aria-current={isActive ? 'page' : undefined}
        data-own={chat.id}
        onClick={() => {
          onOpenChat(chat.id);
          onCloseDrawer();
        }}
      >
        <div className="avs">
          {chat.avatars.slice(0, 2).map((src, idx) => {
            const dims = getImageDims(src);
            return (
              <img
                key={idx}
                src={src}
                alt=""
                width={dims.width}
                height={dims.height}
                decoding="async"
              />
            );
          })}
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

  return (
    <>
      <div
        className={cn('drawer-backdrop', open && 'open')}
        aria-hidden="true"
        onClick={onCloseDrawer}
      />
      <aside
        className={cn('sidebar', open && 'open')}
        aria-label="Sidebar navigation and chats"
        data-slot="sidebar"
      >
        {/* Desktop top wordmark + Create and Customize buttons */}
        <div className="sb-top">
          <button
            type="button"
            className="wordmark-btn"
            onClick={() => onSelectTab('home')}
          >
            <span className="wordmark">
              <Says part="logo">(anycharacter.ai)</Says>
            </span>
          </button>
          <div className="sb-actions">
            <button
              type="button"
              className="sb-create"
              onClick={onOpenCreate}
            >
              <Icon name="plus" part="create" />
              <span>
                <Says part="create">Create</Says>
              </span>
            </button>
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
            </button>
          </div>
        </div>

        {/* Desktop navigation links, around the search box */}
        {pages.above.length > 0 && (
          <nav className="sb-nav-desk" aria-label="Main">
            {pages.above.map(renderPage)}
          </nav>
        )}

        {/* Search chats */}
        {showSearch && (
          <label className="dr-search">
            <Icon name="search" part="menu-search" />
            <span className="sr-only">Search chats</span>
            <input
              type="search"
              className="dr-search-input"
              placeholder={searchHint}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}

        {pages.below.length > 0 && (
          <nav className="sb-nav-desk below" aria-label={pages.above.length > 0 ? 'More' : 'Main'}>
            {pages.below.map(renderPage)}
          </nav>
        )}

        {/* Mobile drawer quick rows */}
        <button
          type="button"
          className="dr-row sb-mobile-only"
          data-own="home"
          onClick={() => {
            onSelectTab('home');
            onCloseDrawer();
          }}
        >
          <Icon name="house" part="rows" own="home" />
          <span>
            <Says part="rows" own="home">
              Home
            </Says>
          </span>
        </button>
        <button
          type="button"
          className="dr-row sb-mobile-only"
          data-own="new-chat"
          onClick={() => {
            onCloseDrawer();
            onOpenCreate();
          }}
        >
          <Icon name="square-pen" part="rows" own="new-chat" />
          <span>
            <Says part="rows" own="new-chat">
              New chat
            </Says>
          </span>
        </button>
        <button
          type="button"
          className="dr-row sb-mobile-only"
          aria-haspopup="dialog"
          data-own="customize"
          data-keep=""
          onClick={() => {
            onCloseDrawer();
            onOpenCustomize();
          }}
        >
          <Icon name="sliders" part="rows" own="customize" />
          <span>
            <Says part="rows" own="customize">
              Customize
            </Says>
          </span>
        </button>

        {/* Characters list */}
        {filteredChars.length > 0 && (
          <>
            {title('Characters')}
            {filteredChars.map((ch) => {
              const dims = getImageDims(ch.face);
              return (
                <button
                  key={ch.id}
                  type="button"
                  className="dr-row"
                  data-own={ch.id}
                  onClick={() => {
                    onCloseDrawer();
                    onOpenQuickChat(ch.id);
                  }}
                >
                  <img
                    src={ch.face}
                    alt=""
                    width={dims.width}
                    height={dims.height}
                    decoding="async"
                  />
                  <span className="nm">{ch.name}</span>
                  <span className="new" aria-hidden="true">
                    <Icon name="square-pen" part="character-rows" />
                  </span>
                </button>
              );
            })}
          </>
        )}

        {/* Today chats */}
        {todayChats.length > 0 && (
          <>
            {title('Today')}
            {todayChats.map(renderChatRow)}
          </>
        )}

        {/* Earlier chats */}
        {earlierChats.length > 0 && (
          <>
            {title('Earlier')}
            {earlierChats.map(renderChatRow)}
          </>
        )}

        {q && todayChats.length === 0 && earlierChats.length === 0 && filteredChars.length === 0 && (
          <div className="empty-state">
            <p>No chats match your search.</p>
            <button type="button" className="empty-action" onClick={() => setQuery('')}>
              Clear search
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
