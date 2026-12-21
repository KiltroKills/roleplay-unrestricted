import { useState } from 'react';
import type { Character, ChatThread, TabId } from '../types';
import { Icon } from './Icons';
import { getImageDims } from '../data/assets';
import { splitPreviewSpeaker } from '../lib/format';
import { cn } from '../lib/cn';

interface SidebarProps {
  open: boolean;
  activeTab: TabId;
  activeChatId: string | null;
  characters: Character[];
  chats: ChatThread[];
  onCloseDrawer: () => void;
  onSelectTab: (tab: TabId) => void;
  onOpenCreate: () => void;
  onOpenQuickChat: (characterId: string) => void;
  onOpenChat: (chatId: string) => void;
}

const DESK_NAV: { id: TabId; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'house' },
  { id: 'chat', label: 'Chat', icon: 'msg' },
  { id: 'profile', label: 'Profile', icon: 'user' },
  { id: 'shop', label: 'Shop', icon: 'bag' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
];

export function Sidebar({
  open,
  activeTab,
  activeChatId,
  characters,
  chats,
  onCloseDrawer,
  onSelectTab,
  onOpenCreate,
  onOpenQuickChat,
  onOpenChat,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const filteredChars = q
    ? characters.filter((c) => c.name.toLowerCase().includes(q))
    : characters;

  const visibleChats = chats.filter((c) => c.section !== 'tile-only');
  const matchChat = (c: ChatThread) =>
    !q ||
    c.title.toLowerCase().includes(q) ||
    c.preview.toLowerCase().includes(q);

  const todayChats = visibleChats.filter((c) => c.section === 'today' && matchChat(c));
  const earlierChats = visibleChats
    .filter((c) => c.section === 'earlier' && matchChat(c))
    .slice(0, q ? 10 : 3);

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
        {/* Desktop top wordmark + Create button */}
        <div className="sb-top">
          <button
            type="button"
            className="wordmark-btn"
            onClick={() => onSelectTab('home')}
          >
            <span className="wordmark">(anycharacter.ai)</span>
          </button>
          <button
            type="button"
            className="sb-create"
            onClick={onOpenCreate}
          >
            <Icon name="plus" />
            <span>Create</span>
          </button>
        </div>

        {/* Desktop navigation links */}
        <nav className="sb-nav-desk" aria-label="Main">
          {DESK_NAV.map((item) => {
            const isActive = !activeChatId && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={cn('dr-row', isActive && 'on')}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Search chats */}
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
