import { useEffect, useState } from 'react';
import type {
  AppSettings,
  AuthProvider,
  Character,
  ChatThread,
  GemPack,
  MediaItem,
  SilhouetteId,
  TabId,
} from '../types';
import { GemIcon, Icon, SilhouetteSvg } from './Icons';
import { GemPill } from './GemPill';
import { getImageDims } from '../data/assets';
import { GEM_PACKS } from '../data/seed';
import { AUTH_PROVIDER_NAMES, splitPreviewSpeaker } from '../lib/format';
import { cn } from '../lib/cn';
import { chatMatches } from '../lib/search';
import { formatWhen, useNow } from '../lib/time';

interface TabsViewProps {
  activeTab: Exclude<TabId, 'home'>;
  gems: number;
  gemPulseKey: number;
  characters: Character[];
  chats: ChatThread[];
  media: MediaItem[];
  settings: AppSettings;
  accountProvider: AuthProvider;
  silhouette: SilhouetteId;
  onOpenShopSheet: () => void;
  onSelectPack: (pack: GemPack) => void;
  onOpenChat: (chatId: string) => void;
  onOpenQuickChat: (characterId: string) => void;
  onAddNewCharacter: () => void;
  onOpenLightbox: (item: MediaItem) => void;
  onToggleSetting: (key: 'notifications' | 'autoplayVideos') => void;
  onOpenSettingsModal: (which: 'account' | 'language' | 'privacy' | 'help' | 'signout') => void;
  onRestorePurchases: () => void;
  onOpenCustomize: () => void;
}

export function TabsView({
  activeTab,
  gems,
  gemPulseKey,
  characters,
  chats,
  media,
  settings,
  accountProvider,
  silhouette,
  onOpenShopSheet,
  onSelectPack,
  onOpenChat,
  onOpenQuickChat,
  onAddNewCharacter,
  onOpenLightbox,
  onToggleSetting,
  onOpenSettingsModal,
  onRestorePurchases,
  onOpenCustomize,
}: TabsViewProps) {
  const [chatQuery, setChatQuery] = useState('');
  const [profilePane, setProfilePane] = useState<'chars' | 'media'>('chars');
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    setIsScrolled(false);
  }, [activeTab]);

  const now = useNow();
  const q = chatQuery.trim().toLowerCase();
  const filteredChats = q ? chats.filter((c) => chatMatches(c, characters, q)) : chats;

  if (activeTab === 'chat') {
    return (
      <section
        key="chat"
        className="tab-layer"
        aria-label="Chats"
        data-slot="tab-chat"
        onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 4)}
      >
        <div className="tab-inner">
          <div className={cn('tab-gems-rail', isScrolled && 'stuck')}>
            <GemPill gems={gems} pulseKey={gemPulseKey} onClick={onOpenShopSheet} />
          </div>
          <div className="tab-head has-gems">
            <h2>Chats</h2>
          </div>

          <label className="dr-search">
            <Icon name="search" />
            <span className="sr-only">Search chats</span>
            <input
              type="search"
              className="dr-search-input"
              placeholder="Search chats"
              value={chatQuery}
              onChange={(e) => setChatQuery(e.target.value)}
            />
          </label>

          {filteredChats.length === 0 ? (
            <div className="empty-state">
              <p>
                {q
                  ? `No chats match "${chatQuery.trim()}".`
                  : 'You have no conversations yet.'}
              </p>
              {q ? (
                <button
                  type="button"
                  className="empty-action"
                  onClick={() => setChatQuery('')}
                >
                  Clear search
                </button>
              ) : (
                <button
                  type="button"
                  className="empty-action"
                  onClick={onAddNewCharacter}
                >
                  Create character
                </button>
              )}
            </div>
          ) : (
            <div>
              {filteredChats.map((chat) => {
                const { speaker, rest } = splitPreviewSpeaker(chat.preview);
                return (
                  <button
                    key={chat.id}
                    type="button"
                    className="cl-row"
                    onClick={() => onOpenChat(chat.id)}
                  >
                    <div className={cn('cl-av', chat.avatars.length > 1 && 'two')}>
                      {chat.avatars.slice(0, 2).map((src, i) => {
                        const dims = getImageDims(src);
                        return (
                          <img
                            key={i}
                            src={src}
                            alt=""
                            width={dims.width}
                            height={dims.height}
                            decoding="async"
                          />
                        );
                      })}
                    </div>
                    <div className="cl-tx">
                      <div className={cn('cl-tt', chat.isNameTitle && 'nm')}>
                        {chat.title}
                      </div>
                      <div className="cl-pv">
                        {speaker && <span className="who">{speaker}</span>}
                        {speaker ? ' ' + rest : rest}
                      </div>
                    </div>
                    <div className="cl-meta">
                      <span className="cl-ts">{formatWhen(chat.updatedAt, now)}</span>
                      {(chat.unread ?? 0) > 0 && (
                        <span className="cl-badge" aria-label={`${chat.unread} unread`}>
                          {chat.unread}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  if (activeTab === 'profile') {
    return (
      <section
        key="profile"
        className="tab-layer"
        aria-label="Profile"
        data-slot="tab-profile"
        onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 4)}
      >
        <div className="tab-inner">
          <div className={cn('tab-gems-rail', isScrolled && 'stuck')}>
            <GemPill gems={gems} pulseKey={gemPulseKey} onClick={onOpenShopSheet} />
          </div>
          <div className="tab-head has-gems">
            <h2>Profile</h2>
          </div>

          <p className="pf-account">Signed in with {AUTH_PROVIDER_NAMES[accountProvider]}</p>

          <div className="pf-stats">
            <div className="pf-stat">
              <b>{characters.length}</b>
              <span>{characters.length === 1 ? 'Character' : 'Characters'}</span>
            </div>
            <div className="pf-stat">
              <b>{chats.length}</b>
              <span>{chats.length === 1 ? 'Chat' : 'Chats'}</span>
            </div>
            <div className="pf-stat">
              <b>{gems.toLocaleString()}</b>
              <span>Gems</span>
            </div>
          </div>

          <div className={cn('seg', profilePane === 'media' && 'right')} role="tablist">
            <i className="seg-indicator" aria-hidden="true" />
            <button
              type="button"
              role="tab"
              aria-selected={profilePane === 'chars'}
              className={cn('seg-btn', profilePane === 'chars' && 'on')}
              onClick={() => setProfilePane('chars')}
            >
              Characters
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={profilePane === 'media'}
              className={cn('seg-btn', profilePane === 'media' && 'on')}
              onClick={() => setProfilePane('media')}
            >
              Media
            </button>
          </div>

          {profilePane === 'chars' ? (
            <div className="pf-pane" role="tabpanel" aria-label="Characters">
              {characters.map((ch) => {
                const dims = getImageDims(ch.photo);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    className="pf-cell"
                    aria-label={`Start chat with ${ch.name}`}
                    onClick={() => onOpenQuickChat(ch.id)}
                  >
                    <img
                      src={ch.photo}
                      alt={ch.name}
                      width={dims.width}
                      height={dims.height}
                      decoding="async"
                    />
                    <span className="nm">{ch.name}</span>
                  </button>
                );
              })}

              <button
                type="button"
                className="pf-cell new addf sm"
                aria-label="New character"
                onClick={onAddNewCharacter}
              >
                <span className="sil">
                  <SilhouetteSvg id={silhouette} />
                </span>
                <span className="pen">
                  <Icon name="square-pen" />
                </span>
              </button>
            </div>
          ) : media.length === 0 ? (
            <div className="empty-state" role="tabpanel" aria-label="Media">
              <p>Photos and videos from your chats appear here.</p>
              <button
                type="button"
                className="empty-action"
                onClick={() => {
                  const first = chats[0];
                  if (first) onOpenChat(first.id);
                  else onAddNewCharacter();
                }}
              >
                {chats.length > 0 ? 'Open a chat' : 'Create character'}
              </button>
            </div>
          ) : (
            <div className="pf-pane" role="tabpanel" aria-label="Media">
              {media.map((item) => {
                const dims = getImageDims(item.thumb);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="pf-cell"
                    aria-label={`Open ${item.kind}: ${item.alt}`}
                    onClick={() => onOpenLightbox(item)}
                  >
                    <img
                      src={item.thumb}
                      alt={item.alt}
                      width={dims.width}
                      height={dims.height}
                      decoding="async"
                    />
                    {item.kind === 'video' && item.duration && (
                      <span className="dur">
                        <Icon name="play" />
                        {item.duration}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  if (activeTab === 'shop') {
    return (
      <section
        key="shop"
        className="tab-layer"
        aria-label="Shop"
        data-slot="tab-shop"
        onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 4)}
      >
        <div className="tab-inner">
          <div className={cn('tab-gems-rail', isScrolled && 'stuck')}>
            <GemPill gems={gems} pulseKey={gemPulseKey} onClick={onOpenShopSheet} />
          </div>
          <div className="tab-head has-gems">
            <h2>Shop</h2>
          </div>

          <div className="tab-label">Gem packs</div>
          <div className="group">
            {GEM_PACKS.map((pack) => (
              <button
                key={pack.id}
                type="button"
                className={cn('pack', pack.popular && 'best')}
                onClick={() => onSelectPack(pack)}
              >
                <GemIcon />
                <div className="pk">
                  <b>
                    {pack.label}
                    {pack.popular && <span className="tag">Popular</span>}
                  </b>
                  <span>{pack.subtitle}</span>
                </div>
                <span className="price">{pack.price}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section key="settings" className="tab-layer" aria-label="Settings" data-slot="tab-settings">
      <div className="tab-inner">
        <div className="tab-head">
          <h2>Settings</h2>
        </div>

        <div className="set-group">
          <button
            type="button"
            className="set-row"
            onClick={() => onOpenSettingsModal('account')}
          >
            <Icon name="user" />
            <span>Account</span>
            <span className="v">
              <Icon name="chev" />
            </span>
          </button>
          <button
            type="button"
            className="set-row sb-mobile-only"
            aria-haspopup="dialog"
            onClick={onOpenCustomize}
          >
            <Icon name="sliders" />
            <span>Customize</span>
            <span className="v">
              <Icon name="chev" />
            </span>
          </button>
        </div>

        <div className="set-group">
          <button
            type="button"
            role="switch"
            aria-checked={settings.notifications}
            className="set-row"
            onClick={() => onToggleSetting('notifications')}
          >
            <Icon name="bell" />
            <span>Notifications</span>
            <span className={cn('tg', settings.notifications && 'on')} aria-hidden="true" />
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={settings.autoplayVideos}
            className="set-row"
            onClick={() => onToggleSetting('autoplayVideos')}
          >
            <Icon name="video" />
            <span>Autoplay videos</span>
            <span className={cn('tg', settings.autoplayVideos && 'on')} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="set-row"
            onClick={() => onOpenSettingsModal('language')}
          >
            <Icon name="globe" />
            <span>Language</span>
            <span className="v">
              {settings.language}
              <Icon name="chev" />
            </span>
          </button>
        </div>

        <div className="set-group">
          <button type="button" className="set-row" onClick={onRestorePurchases}>
            <Icon name="replay" />
            <span>Restore purchases</span>
          </button>

          <button
            type="button"
            className="set-row"
            onClick={() => onOpenSettingsModal('privacy')}
          >
            <Icon name="shield" />
            <span>Privacy</span>
            <span className="v">
              <Icon name="chev" />
            </span>
          </button>

          <button
            type="button"
            className="set-row"
            onClick={() => onOpenSettingsModal('help')}
          >
            <Icon name="help" />
            <span>Help and support</span>
            <span className="v">
              <Icon name="chev" />
            </span>
          </button>

          <button
            type="button"
            className="set-row out"
            onClick={() => onOpenSettingsModal('signout')}
          >
            <Icon name="logout" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </section>
  );
}
