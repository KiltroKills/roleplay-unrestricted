import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { HomeTile } from '../types';
import { Icon } from './Icons';
import { GemPill } from './GemPill';
import { getImageDims } from '../data/assets';
import { cn } from '../lib/cn';

/** Screens of tiles kept mounted above and below the viewport. */
const OVERSCAN_SCREENS = 2;
/** Screens of scroll room kept ahead, so a fling never reaches an end. */
const RUNWAY_SCREENS = 10;

interface GridLayout {
  cols: number;
  /** Tile height plus row gap, in CSS px. */
  pitch: number;
  view: number;
  cells: number;
  loops: boolean;
}

interface GridTileProps {
  tile: HomeTile;
  isHero: boolean;
  eager: boolean;
  repeat: boolean;
  onOpenChat: (chatId: string) => void;
  onOpenMenu: (tileId: string) => void;
  onTogglePin: (tileId: string) => void;
}

function GridTile({
  tile,
  isHero,
  eager,
  repeat,
  onOpenChat,
  onOpenMenu,
  onTogglePin,
}: GridTileProps) {
  // Repeats stay out of the tab order, so Tab still gets past the grid.
  const tabIndex = repeat ? -1 : undefined;
  return (
    <div className={cn('tile', tile.pinned && 'pinned')}>
      <button
        type="button"
        className="tile-open"
        tabIndex={tabIndex}
        onClick={() => onOpenChat(tile.chatId)}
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
                  loading={eager ? 'eager' : 'lazy'}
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
                loading={eager ? 'eager' : 'lazy'}
              />
            );
          })()
        )}

        <div className="tile-foot">
          <span className="tile-name" title={tile.label}>
            {tile.label}
          </span>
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
          tabIndex={tabIndex}
          aria-label={`Options for ${tile.label}`}
          onClick={(e) => {
            e.stopPropagation();
            onOpenMenu(tile.id);
          }}
        >
          <Icon name="pencil" />
        </button>
        <button
          type="button"
          className="tile-act-btn pn"
          tabIndex={tabIndex}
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
}

interface HomeViewProps {
  tiles: HomeTile[];
  gems: number;
  gemPulseKey: number;
  behind: boolean;
  pushed: boolean;
  /** Each change scrolls the grid back to the top. */
  scrollTopKey: number;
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
  scrollTopKey,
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

  // The grid holds only the rows around the viewport and pads out the rest, so
  // the list can run on without the page growing. Cell 0 is the Create tile;
  // the tiles then follow in one unbroken run that wraps from last to first.
  const lead = q ? 0 : 1;
  const cells = visible.length + lead;
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<GridLayout | null>(null);
  const lastScrollTop = useRef(0);
  const pendingScrollTop = useRef<number | null>(null);
  const [layout, setLayout] = useState<GridLayout | null>(null);
  const [topRow, setTopRow] = useState(0);

  const measure = useCallback(() => {
    const scroll = scrollRef.current;
    const grid = gridRef.current;
    const cell = grid?.firstElementChild;
    if (!scroll || !grid || !cell) return;

    // Computed sizes, not client rects: the layer is scaled behind a sheet.
    const gridStyle = getComputedStyle(grid);
    const cols = gridStyle.gridTemplateColumns.split(' ').length;
    const tileHeight = parseFloat(getComputedStyle(cell).height);
    if (!(tileHeight > 0)) return;
    const pitch = tileHeight + (parseFloat(gridStyle.rowGap) || 0);
    const view = scroll.clientHeight;
    const prev = layoutRef.current;
    const endPad = parseFloat(getComputedStyle(scroll).paddingBottom) || 0;
    const overflows =
      grid.offsetTop + Math.ceil(cells / cols) * pitch + endPad > view;
    // A classic scrollbar narrows the tiles, which can make a borderline list
    // fit again: once looping, stay so until the list or the viewport changes.
    const loops =
      overflows || (!!prev?.loops && prev.cells === cells && prev.view === view);

    if (
      prev &&
      prev.cols === cols &&
      prev.pitch === pitch &&
      prev.view === view &&
      prev.cells === cells &&
      prev.loops === loops
    ) {
      return;
    }

    // Keep the same tiles in view when a resize or rotation reflows the grid.
    const scrolled = lastScrollTop.current - grid.offsetTop;
    if (prev && scrolled > 0 && (prev.cols !== cols || prev.pitch !== pitch)) {
      const rows = scrolled / prev.pitch;
      const row = Math.floor((Math.floor(rows) * prev.cols) / cols);
      pendingScrollTop.current = grid.offsetTop + (row + (rows % 1)) * pitch;
      setTopRow(row);
    }

    const next = { cols, pitch, view, cells, loops };
    layoutRef.current = next;
    setLayout(next);
  }, [cells]);

  useLayoutEffect(() => {
    measure();
    const scroll = scrollRef.current;
    if (!scroll) return;
    const observer = new ResizeObserver(measure);
    observer.observe(scroll);
    return () => observer.disconnect();
  }, [measure]);

  useLayoutEffect(() => {
    if (pendingScrollTop.current === null || !scrollRef.current) return;
    scrollRef.current.scrollTop = pendingScrollTop.current;
    lastScrollTop.current = scrollRef.current.scrollTop;
    pendingScrollTop.current = null;
  }, [layout]);

  // Glide back over a short way, jump from far down an endless grid.
  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll || scrollTopKey === 0) return;
    const near = scroll.scrollTop < scroll.clientHeight * 4;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroll.scrollTo({ top: 0, behavior: near && !reduced ? 'smooth' : 'auto' });
  }, [scrollTopKey]);

  const handleScroll = () => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    lastScrollTop.current = scroll.scrollTop;
    const grid = gridRef.current;
    if (!grid || !layoutRef.current) return;
    const scrolled = scroll.scrollTop - grid.offsetTop;
    setTopRow(Math.max(0, Math.floor(scrolled / layoutRef.current.pitch)));
  };

  const cols = layout?.cols ?? 1;
  const pitch = layout?.pitch ?? 0;
  const viewRows = layout ? Math.ceil(layout.view / layout.pitch) : cells;
  const loops = !q && visible.length > 0 && !!layout?.loops;
  const runway = viewRows * RUNWAY_SCREENS;
  const totalRows = loops
    ? (Math.floor(topRow / runway) + 2) * runway
    : Math.ceil(cells / cols);
  const overscan = viewRows * OVERSCAN_SCREENS;
  const endRow = Math.min(totalRows, topRow + viewRows + overscan + 1);
  const startRow = Math.max(0, Math.min(topRow, totalRows - viewRows) - overscan);

  const mounted: { tile: HomeTile; index: number }[] = [];
  const endCell = loops ? endRow * cols : Math.min(cells, endRow * cols);
  for (let cell = Math.max(lead, startRow * cols); cell < endCell; cell++) {
    const index = cell - lead;
    mounted.push({ tile: visible[index % visible.length], index });
  }

  return (
    <section
      className={cn('home-layer', behind && 'behind', pushed && 'pushed')}
      aria-label="Home"
      data-slot="home-view"
      inert={behind}
    >
      <div ref={scrollRef} className="home-scroll" onScroll={handleScroll}>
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
          <div
            ref={gridRef}
            className="home-grid"
            style={{
              overflowAnchor: 'none',
              paddingTop: startRow * pitch,
              paddingBottom: (totalRows - endRow) * pitch,
            }}
          >
            {!q && startRow === 0 && (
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

            {mounted.map(({ tile, index }) => {
              const cycle = Math.floor(index / visible.length);
              return (
                <GridTile
                  key={`${cycle}:${tile.id}`}
                  tile={tile}
                  isHero={index === 0}
                  eager={index < 6 || topRow > 0}
                  repeat={cycle > 0}
                  onOpenChat={onOpenTileChat}
                  onOpenMenu={onOpenTileMenu}
                  onTogglePin={onTogglePin}
                />
              );
            })}
          </div>
        )}
      </div>
      <div className="dim" aria-hidden="true" />
    </section>
  );
}
