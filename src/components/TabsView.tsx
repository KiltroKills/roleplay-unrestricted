import { useContext, useEffect, useState } from 'react';
import type {
  AppSettings,
  AuthProvider,
  Character,
  ChatThread,
  GemPack,
  MediaItem,
  Persona,
  SilhouetteId,
  TabId,
} from '../types';
import { LookContext } from './Covers';
import { GemIcon, Icon, SilhouetteSvg } from './Icons';
import { GemPill } from './GemPill';
import { CornerActions } from './CornerActions';
import { ChatFaces, Portrait } from './Portrait';
import { Says } from './Says';
import { SearchField } from './SearchField';
import { getImageDims } from '../data/assets';
import { GEM_PACKS } from '../data/seed';
import { splitByDay } from '../lib/chats';
import { AUTH_PROVIDER_NAMES, splitPreviewSpeaker } from '../lib/format';
import { cn } from '../lib/cn';
import { isPartHidden } from '../lib/own';
import { MAX_PERSONAS } from '../lib/personas';
import { characterMatches, chatMatches, mediaMatches, nameMatches } from '../lib/search';
import { isCustomizeKept } from '../lib/theme';
import { formatWhen, useNow } from '../lib/time';

const PANES = [
  { id: 'chars', label: 'Characters' },
  { id: 'personas', label: 'Personas' },
  { id: 'media', label: 'Media' },
] as const;

interface TabsViewProps {
  activeTab: Exclude<TabId, 'home'>;
  gems: number;
  gemPulseKey: number;
  characters: Character[];
  charactersById: Record<string, Character>;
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
  onEditCharacter: (characterId: string) => void;
  onTogglePinCharacter: (characterId: string) => void;
  onRemoveCharacter: (characterId: string) => void;
  personas: Persona[];
  defaultPersonaId?: string;
  onNewPersona: () => void;
  onEditPersona: (personaId: string) => void;
  /** Makes them the one for all chats, or takes that back. */
  onToggleDefaultPersona: (personaId: string) => void;
  onRemovePersona: (personaId: string) => void;
  /** The switch for having one for all chats. Turned on, it asks which. */
  onSwitchDefault: () => void;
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
  charactersById,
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
  onEditCharacter,
  onTogglePinCharacter,
  onRemoveCharacter,
  personas,
  defaultPersonaId,
  onNewPersona,
  onEditPersona,
  onToggleDefaultPersona,
  onRemovePersona,
  onSwitchDefault,
  onOpenLightbox,
  onToggleSetting,
  onOpenSettingsModal,
  onRestorePurchases,
  onOpenCustomize,
}: TabsViewProps) {
  const [chatQuery, setChatQuery] = useState('');
  /** Goes for every pane of Profile, so a name typed for one finds their media in the other. */
  const [profileQuery, setProfileQuery] = useState('');
  const { theme } = useContext(LookContext);
  const isCustomizeHidden = isPartHidden(theme, 'customize') && !isCustomizeKept(theme);
  const [profilePane, setProfilePane] = useState<(typeof PANES)[number]['id']>('chars');
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    setIsScrolled(false);
  }, [activeTab]);

  const now = useNow();
  const q = chatQuery.trim().toLowerCase();
  /** Also those that were removed, as long as a chat has them. */
  const everyone = Object.values(charactersById);
  // In the order of the menu, where the ones from today come first.
  const { today, earlier } = splitByDay(chats, now);
  const filteredChats = [...today, ...earlier].filter((c) => !q || chatMatches(c, everyone, q));
  const canSearchPane = { chars: characters, personas, media }[profilePane].length > 1;
  const paneQ = canSearchPane ? profileQuery.trim().toLowerCase() : '';
  const filteredChars = paneQ ? characters.filter((c) => characterMatches(c, paneQ)) : characters;
  const filteredMedia = paneQ ? media.filter((m) => mediaMatches(m, everyone, paneQ)) : media;
  const filteredPersonas = paneQ
    ? personas.filter((p) => nameMatches(p.name, p.description ?? '', paneQ))
    : personas;
  const paneName = PANES.find((p) => p.id === profilePane)?.label ?? '';
  const isPaneEmpty = { chars: filteredChars, personas: filteredPersonas, media: filteredMedia }[profilePane].length === 0;
  const defaultPersona = personas.find((p) => p.id === defaultPersonaId);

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
            <h2 data-own="chat">
              <Says part="heading" own="chat">
                Chats
              </Says>
            </h2>
          </div>

          <SearchField label="Search chats" part="list-search" value={chatQuery} onChange={setChatQuery} />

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
                    data-own={chat.id}
                    onClick={() => onOpenChat(chat.id)}
                  >
                    <div className={cn('cl-av', chat.avatars.length > 1 && 'two')}>
                      <ChatFaces chat={chat} charactersById={charactersById} />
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
            <h2 data-own="profile">
              <Says part="heading" own="profile">
                Profile
              </Says>
            </h2>
          </div>

          <p className="pf-account">Signed in with {AUTH_PROVIDER_NAMES[accountProvider]}</p>

          <div className="pf-stats">
            <div className="pf-stat" data-own="characters">
              <b>{characters.length}</b>
              <span>{characters.length === 1 ? 'Character' : 'Characters'}</span>
            </div>
            <div className="pf-stat" data-own="chats">
              <b>{chats.length}</b>
              <span>{chats.length === 1 ? 'Chat' : 'Chats'}</span>
            </div>
            <div className="pf-stat" data-own="gems">
              <b>{gems.toLocaleString()}</b>
              <span>Gems</span>
            </div>
          </div>

          <div className="seg three" role="tablist" data-at={PANES.findIndex((p) => p.id === profilePane)}>
            <i className="seg-indicator" aria-hidden="true" />
            {PANES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={profilePane === id}
                className={cn('seg-btn', profilePane === id && 'on')}
                onClick={() => setProfilePane(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {canSearchPane && (
            <SearchField
              label={`Search ${paneName.toLowerCase()}`}
              part="profile-search"
              own={paneName.toLowerCase()}
              value={profileQuery}
              onChange={setProfileQuery}
            />
          )}

          {paneQ && isPaneEmpty ? (
            <div className="empty-state" role="tabpanel" aria-label={paneName}>
              <p>
                No {paneName.toLowerCase()} {profilePane === 'media' ? 'matches' : 'match'} "{profileQuery.trim()}".
              </p>
              <button type="button" className="empty-action" onClick={() => setProfileQuery('')}>
                Clear search
              </button>
            </div>
          ) : profilePane === 'chars' ? (
            <div className="pf-pane" role="tabpanel" aria-label="Characters">
              {filteredChars.map((ch) => {
                return (
                  <div key={ch.id} className={cn('pf-cell', ch.pinned && 'pinned')} data-own={ch.id}>
                    <button
                      type="button"
                      className="tile-open"
                      aria-label={`Start chat with ${ch.name}`}
                      onClick={() => onOpenQuickChat(ch.id)}
                    >
                      <Portrait photo={ch.photo} videoId={ch.videoId} alt={ch.name} />
                      <span className="nm">{ch.name}</span>
                    </button>
                    <CornerActions
                      label={ch.name}
                      what="character"
                      isPinned={!!ch.pinned}
                      onEdit={() => onEditCharacter(ch.id)}
                      onTogglePin={() => {
                        const pin = document.activeElement;
                        onTogglePinCharacter(ch.id);
                        // The card moves to its new place, and focus goes along.
                        requestAnimationFrame(() => pin instanceof HTMLElement && pin.focus({ preventScroll: true }));
                      }}
                      onRemove={() => onRemoveCharacter(ch.id)}
                    />
                  </div>
                );
              })}

              {!paneQ && (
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
              )}
            </div>
          ) : profilePane === 'personas' ? (
            <div role="tabpanel" aria-label="Personas">
              {!paneQ && (
                <div className="ps-top">
                  <div className="set-group">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!!defaultPersona}
                      aria-describedby="ps-default-hint"
                      className="set-row"
                      data-own="default-persona"
                      onClick={onSwitchDefault}
                    >
                      <Icon name="user" part="setting-rows" own="default-persona" />
                      <span>
                        <Says part="setting-rows" own="default-persona">
                          Default for all chats
                        </Says>
                      </span>
                      <span className={cn('tg', !!defaultPersona && 'on')} aria-hidden="true" />
                    </button>
                  </div>
                  <p className="cf-hint" id="ps-default-hint">
                    {defaultPersona
                      ? `You play as ${defaultPersona.name}. Each new chat asks, and you can pick someone else there.`
                      : 'Turn it on to pick who you play as.'}{' '}
                    {personas.length > 0 && `You have ${personas.length} of ${MAX_PERSONAS} personas.`}
                  </p>
                </div>
              )}
              <div className="pf-pane">
                {filteredPersonas.map((p) => (
                  <div key={p.id} className={cn('pf-cell', p.id === defaultPersonaId && 'pinned')} data-own={p.id}>
                    <button
                      type="button"
                      className="tile-open"
                      aria-label={`Edit ${p.name}`}
                      onClick={() => onEditPersona(p.id)}
                    >
                      <Portrait photo={p.photo} videoId={p.videoId} alt={p.name} />
                      <span className="nm">{p.name}</span>
                    </button>
                    <CornerActions
                      label={p.name}
                      what="persona"
                      isPinned={p.id === defaultPersonaId}
                      onEdit={() => onEditPersona(p.id)}
                      onTogglePin={() => onToggleDefaultPersona(p.id)}
                      onRemove={() => onRemovePersona(p.id)}
                    />
                  </div>
                ))}
                {!paneQ && personas.length < MAX_PERSONAS && (
                  <button type="button" className="pf-cell new addf sm" aria-label="New persona" onClick={onNewPersona}>
                    <span className="sil">
                      <SilhouetteSvg id={silhouette} />
                    </span>
                    <span className="pen">
                      <Icon name="square-pen" />
                    </span>
                  </button>
                )}
              </div>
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
              {filteredMedia.map((item) => {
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
            <h2 data-own="shop">
              <Says part="heading" own="shop">
                Shop
              </Says>
            </h2>
          </div>

          <div className="tab-label">
            <Says part="small-heading">Gem packs</Says>
          </div>
          <div className="group">
            {GEM_PACKS.map((pack) => (
              <button
                key={pack.id}
                type="button"
                className={cn('pack', pack.popular && 'best')}
                data-own={pack.id}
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
          <h2 data-own="settings">
              <Says part="heading" own="settings">
                Settings
              </Says>
            </h2>
        </div>

        <div className="set-group">
          <button
            type="button"
            className="set-row" data-own="account"
            onClick={() => onOpenSettingsModal('account')}
          >
            <Icon name="user" part="setting-rows" own="account" />
            <span>
              <Says part="setting-rows" own="account">
                Account
              </Says>
            </span>
            <span className="v">
              <Icon name="chev" />
            </span>
          </button>
          <button
            type="button"
            className={cn('set-row', !isCustomizeHidden && 'sb-mobile-only')}
            data-own="customize"
            data-keep=""
            aria-haspopup="dialog"
            onClick={onOpenCustomize}
          >
            <Icon name="sliders" part="setting-rows" own="customize" />
            <span>
              <Says part="setting-rows" own="customize">
                Customize
              </Says>
            </span>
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
            className="set-row" data-own="notifications"
            onClick={() => onToggleSetting('notifications')}
          >
            <Icon name="bell" part="setting-rows" own="notifications" />
            <span>
              <Says part="setting-rows" own="notifications">
                Notifications
              </Says>
            </span>
            <span className={cn('tg', settings.notifications && 'on')} aria-hidden="true" />
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={settings.autoplayVideos}
            className="set-row" data-own="autoplay-videos"
            onClick={() => onToggleSetting('autoplayVideos')}
          >
            <Icon name="video" part="setting-rows" own="autoplay-videos" />
            <span>
              <Says part="setting-rows" own="autoplay-videos">
                Autoplay videos
              </Says>
            </span>
            <span className={cn('tg', settings.autoplayVideos && 'on')} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="set-row" data-own="language"
            onClick={() => onOpenSettingsModal('language')}
          >
            <Icon name="globe" part="setting-rows" own="language" />
            <span>
              <Says part="setting-rows" own="language">
                Language
              </Says>
            </span>
            <span className="v">
              {settings.language}
              <Icon name="chev" />
            </span>
          </button>
        </div>

        <div className="set-group">
          <button type="button" className="set-row" data-own="restore-purchases" onClick={onRestorePurchases}>
            <Icon name="replay" part="setting-rows" own="restore-purchases" />
            <span>
              <Says part="setting-rows" own="restore-purchases">
                Restore purchases
              </Says>
            </span>
          </button>

          <button
            type="button"
            className="set-row" data-own="privacy"
            onClick={() => onOpenSettingsModal('privacy')}
          >
            <Icon name="shield" part="setting-rows" own="privacy" />
            <span>
              <Says part="setting-rows" own="privacy">
                Privacy
              </Says>
            </span>
            <span className="v">
              <Icon name="chev" />
            </span>
          </button>

          <button
            type="button"
            className="set-row" data-own="help-and-support"
            onClick={() => onOpenSettingsModal('help')}
          >
            <Icon name="help" part="setting-rows" own="help-and-support" />
            <span>
              <Says part="setting-rows" own="help-and-support">
                Help and support
              </Says>
            </span>
            <span className="v">
              <Icon name="chev" />
            </span>
          </button>

          <button
            type="button"
            className="set-row out" data-own="sign-out"
            onClick={() => onOpenSettingsModal('signout')}
          >
            <Icon name="logout" part="setting-rows" own="sign-out" />
            <span>
              <Says part="setting-rows" own="sign-out">
                Sign out
              </Says>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
