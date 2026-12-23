import { Fragment, useState } from 'react';
import type { Character, ChatThread, HomePage, TabId, Theme } from '../types';
import { Icon } from './Icons';
import { getImageDims } from '../data/assets';
import { splitPreviewSpeaker } from '../lib/format';
import { cn } from '../lib/cn';
import { HOME_NAME } from '../lib/pages';
import { characterMatches, chatMatches } from '../lib/search';
import { getMenuPages, isMenuItemHidden } from '../lib/theme';

interface SidebarProps {
  open: boolean;
  activeTab: TabId;
  activeChatId: string | null;
  characters: Character[];
  chats: ChatThread[];
  homeName: string;
  /** The visitor's own pages, listed under Home. */
  ownPages: HomePage[];
  /** The one that is open. Missing for Home. */
  ownPageId?: string;
  theme: Theme;
  onCloseDrawer: () => void;
  onSelectTab: (tab: TabId) => void;
  /** Opens one of the visitor's pages, or Home itself. */
  onSelectOwnPage: (pageId: string | undefined) => void;
  onOpenCreate: () => void;
  onOpenCustomize: () => void;
  onOpenQuickChat: (characterId: string) => void;
  onOpenChat: (chatId: string) => void;
}

export const MENU_ITEMS: Record<TabId, { label: string; icon: string }> = {
  home: { label: HOME_NAME, icon: 'house' },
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
  homeName,
  ownPages,
  ownPageId,
  theme,
  onCloseDrawer,
  onSelectTab,
  onSelectOwnPage,
  onOpenCreate,
  onOpenCustomize,
  onOpenQuickChat,
  onOpenChat,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const showSearch = !isMenuItemHidden(theme, 'search');
  const q = showSearch ? query.trim().toLowerCase() : '';

  const filteredChars = q ? characters.filter((c) => characterMatches(c, q)) : characters;

  const visibleChats = chats.filter((c) => c.section !== 'tile-only');
  const matchChat = (c: ChatThread) => !q || chatMatches(c, characters, q);

  const todayChats = visibleChats.filter((c) => c.section === 'today' && matchChat(c));
  const earlierChats = visibleChats
    .filter((c) => c.section === 'earlier' && matchChat(c))
    .slice(0, q ? 10 : 3);

  const pages = getMenuPages(theme);
  const isHomeOpen = !activeChatId && activeTab === 'home';
  const renderOwnPages = (className?: string) =>
    ownPages.map(({ id, name }) => {
      const isActive = isHomeOpen && ownPageId === id;
      return (
        <button
          key={id}
          type="button"
          className={cn('dr-row', className, isActive && 'on')}
          aria-current={isActive ? 'page' : undefined}
          onClick={() => {
            onSelectOwnPage(id);
            onCloseDrawer();
          }}
        >
          <Icon name="layout" />
          <span className="pg-row">{name}</span>
        </button>
      );
    });

  const renderPage = (id: TabId) => {
    const item = MENU_ITEMS[id];
    const isActive = id === 'home' ? isHomeOpen && !ownPageId : !activeChatId && activeTab === id;
    return (
      <Fragment key={id}>
        <button
          type="button"
          className={cn('dr-row', isActive && 'on')}
          aria-current={isActive ? 'page' : undefined}
          onClick={() => (id === 'home' ? onSelectOwnPage(undefined) : onSelectTab(id))}
        >
          <Icon name={item.icon} />
          <span className="pg-row">{id === 'home' ? homeName : item.label}</span>
        </button>
        {id === 'home' && renderOwnPages()}
      </Fragment>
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
        <span className="ts">{chat.timestamp}</span>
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
            onClick={() => onSelectOwnPage(undefined)}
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
            onSelectOwnPage(undefined);
            onCloseDrawer();
          }}
        >
          <Icon name="house" />
          <span className="pg-row">{homeName}</span>
        </button>
        {renderOwnPages('sb-mobile-only')}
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
              const dims = getImageDims(ch.face);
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
                  <img
                    src={ch.face}
                    alt=""
                    width={dims.width}
                    height={dims.height}
                    decoding="async"
                  />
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
