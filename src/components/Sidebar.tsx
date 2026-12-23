import { useState } from 'react';
import type { Character, ChatThread, TabId, Theme } from '../types';
import { Icon } from './Icons';
import { ChatFaces, Face } from './Portrait';
import { splitPreviewSpeaker } from '../lib/format';
import { cn } from '../lib/cn';
import { characterMatches, chatMatches } from '../lib/search';
import { getMenuPages, isMenuItemHidden } from '../lib/theme';
import { formatWhen, isSameDay, useNow } from '../lib/time';

interface SidebarProps {
  open: boolean;
  activeTab: TabId;
  activeChatId: string | null;
  characters: Character[];
  charactersById: Record<string, Character>;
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
  charactersById,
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
  const renderPage = (id: TabId) => {
    const item = MENU_ITEMS[id];
    const isActive = !activeChatId && activeTab === id;
    return (
      <button
        key={id}
        type="button"
        className={cn('dr-row', isActive && 'on')}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => onSelectTab(id)}
      >
        <Icon name={item.icon} />
        <span>{item.label}</span>
      </button>
    );
  };

  const renderChatRow = (chat: ChatThread) => {
    const isActive = activeChatId === chat.id;
    const { speaker, rest } = splitPreviewSpeaker(chat.preview);
    return (
      <button
        key={chat.id}
        type="button"
        className={cn('dr-chat', isActive && 'active')}
        aria-current={isActive ? 'page' : undefined}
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
            <span className="wordmark">(anycharacter.ai)</span>
          </button>
          <div className="sb-actions">
            <button
              type="button"
              className="sb-create"
              onClick={onOpenCreate}
            >
              <Icon name="plus" />
              <span>Create</span>
            </button>
            <button
              type="button"
              className="sb-customize"
              aria-haspopup="dialog"
              onClick={onOpenCustomize}
            >
              <Icon name="sliders" />
              <span>Customize</span>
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
            <Icon name="search" />
            <span className="sr-only">Search chats</span>
            <input
              type="search"
              className="dr-search-input"
              placeholder="Search chats"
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
          onClick={() => {
            onSelectTab('home');
            onCloseDrawer();
          }}
        >
          <Icon name="house" />
          <span>Home</span>
        </button>
        <button
          type="button"
          className="dr-row sb-mobile-only"
          onClick={() => {
            onCloseDrawer();
            onOpenCreate();
          }}
        >
          <Icon name="square-pen" />
          <span>New chat</span>
        </button>
        <button
          type="button"
          className="dr-row sb-mobile-only"
          aria-haspopup="dialog"
          onClick={() => {
            onCloseDrawer();
            onOpenCustomize();
          }}
        >
          <Icon name="sliders" />
          <span>Customize</span>
        </button>

        {/* Characters list */}
        {filteredChars.length > 0 && (
          <>
            <div className="dr-label">Characters</div>
            {filteredChars.map((ch) => {
              return (
                <button
                  key={ch.id}
                  type="button"
                  className="dr-row"
                  onClick={() => {
                    onCloseDrawer();
                    onOpenQuickChat(ch.id);
                  }}
                >
                  <Face src={ch.face} videoId={ch.videoId} />
                  <span className="nm">{ch.name}</span>
                  <span className="new" aria-hidden="true">
                    <Icon name="square-pen" />
                  </span>
                </button>
              );
            })}
          </>
        )}

        {/* Today chats */}
        {todayChats.length > 0 && (
          <>
            <div className="dr-label">Today</div>
            {todayChats.map(renderChatRow)}
          </>
        )}

        {/* Earlier chats */}
        {earlierChats.length > 0 && (
          <>
            <div className="dr-label">Earlier</div>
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
