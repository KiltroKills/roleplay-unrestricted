import { useState } from 'react';
import type { HomeTile } from '../types';
import { Icon } from './Icons';
import { GemPill } from './GemPill';
import { getImageDims } from '../data/assets';
import { cn } from '../lib/cn';

interface HomeViewProps {
  tiles: HomeTile[];
  gems: number;
  gemPulseKey: number;
  behind: boolean;
  pushed: boolean;
  onOpenCreate: () => void;
  onOpenShop: () => void;
  onOpenTileChat: (chatId: string) => void;
  onOpenTileMenu: (tileId: string) => void;
  onTogglePin: (tileId: string) => void;
}

export function HomeView({
  tiles,
  gems,
  gemPulseKey,
  behind,
  pushed,
  onOpenCreate,
  onOpenShop,
  onOpenTileChat,
  onOpenTileMenu,
  onTogglePin,
}: HomeViewProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const ordered = [
    ...tiles.filter((t) => t.pinned),
    ...tiles.filter((t) => !t.pinned),
  ];

  const visible = q
    ? ordered.filter(
        (t) =>
          t.searchNames.toLowerCase().includes(q) ||
          t.label.toLowerCase().includes(q),
      )
    : ordered;

  return (
    <section
      className={cn('home-layer', behind && 'behind', pushed && 'pushed')}
      aria-label="Home"
      data-slot="home-view"
      inert={behind}
    >
      <div className="home-scroll">
        {/* Mobile header: wordmark + gem pill */}
        <header className="home-topbar">
          <h1 className="wordmark">(anycharacter.ai)</h1>
          <GemPill gems={gems} pulseKey={gemPulseKey} onClick={onOpenShop} />
        </header>

        {/* Search bar (+ desktop gem pill) */}
        <div className="home-search-wrap">
          <label className="search">
            <Icon name="search" />
            <span className="sr-only">Search Videos and Images</span>
            <input
              type="text"
              className="search-input"
              placeholder="Search Videos & Images"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query.length > 0 && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => setQuery('')}
              >
                <span className="search-clear-dot">
                  <Icon name="x" />
                </span>
              </button>
            )}
          </label>
          <GemPill
            gems={gems}
            pulseKey={gemPulseKey}
            onClick={onOpenShop}
            className="home-gems-desk"
          />
        </div>

        {/* Portrait Grid */}
        {visible.length === 0 && q ? (
          <div className="empty-state">
            <p>No characters or chats match "{query.trim()}".</p>
            <button type="button" className="empty-action" onClick={() => setQuery('')}>
              Clear search
            </button>
          </div>
        ) : (
          <div className="home-grid">
            {!q && (
              <div className="tile create">
                <button
                  type="button"
                  className="tile-open"
                  onClick={onOpenCreate}
                >
                  <Icon name="plus" />
                  <span>Create</span>
                </button>
              </div>
            )}

            {visible.map((tile, index) => {
              const isHero = index === 0;
              return (
                <div
                  key={tile.id}
                  className={cn('tile', tile.pinned && 'pinned')}
                >
                  <button
                    type="button"
                    className="tile-open"
                    onClick={() => onOpenTileChat(tile.chatId)}
                  >
                    {tile.isGroup ? (
                      <div className={cn('tile-col', `n${Math.min(4, tile.photos.length)}`)}>
                        {tile.photos.slice(0, 4).map((src, i) => {
                          const dims = getImageDims(src);
                          return (
                            <img
                              key={i}
                              src={src}
                              alt=""
                              width={dims.width}
                              height={dims.height}
                              decoding="async"
                              loading={index < 6 ? 'eager' : 'lazy'}
                            />
                          );
                        })}
                      </div>
                    ) : (
                      (() => {
                        const dims = getImageDims(tile.photos[0]);
                        return (
                          <img
                            src={tile.photos[0]}
                            alt=""
                            width={dims.width}
                            height={dims.height}
                            decoding="async"
                            fetchPriority={isHero ? 'high' : undefined}
                            loading={index < 6 ? 'eager' : 'lazy'}
                          />
                        );
                      })()
                    )}

                    <div className="tile-foot">
                      <span className="tile-name" title={tile.label}>
                        {tile.label}
                      </span>
                      {tile.isGroup && (tile.groupCount ?? 0) > 0 && (
                        <span className="tile-count" aria-hidden="true">
                          <Icon name="users" />
                          {tile.groupCount}
                        </span>
                      )}
                      {tile.tagline && (
                        <span className="tile-tag" title={tile.tagline}>
                          {tile.tagline}
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="tile-act">
                    <button
                      type="button"
                      className="tile-act-btn ed"
                      aria-label={`Options for ${tile.label}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenTileMenu(tile.id);
                      }}
                    >
                      <Icon name="pencil" />
                    </button>
                    <button
                      type="button"
                      className="tile-act-btn pn"
                      aria-label={tile.pinned ? `Unpin ${tile.label}` : `Pin ${tile.label}`}
                      aria-pressed={!!tile.pinned}
                      onClick={(e) => {
                        e.stopPropagation();
                        onTogglePin(tile.id);
                      }}
                    >
                      <Icon name="pin" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div className="dim" aria-hidden="true" />
    </section>
  );
}
