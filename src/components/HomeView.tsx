import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Character, ChatThread, HomePage, HomeTile } from '../types';
import { Backdrop } from './Covers';
import { Icon } from './Icons';
import { Says } from './Says';
import { SearchField } from './SearchField';
import { GemPill } from './GemPill';
import { GridTile } from './GridTile';
import { PageTabs } from './PageTabs';
import { cn } from '../lib/cn';
import { tileMatches } from '../lib/search';
import { useTileDrag } from '../lib/tileDrag';

/** Screens of tiles kept mounted above and below the viewport. */
const OVERSCAN_SCREENS = 2;

interface GridLayout {
  cols: number;
  /** Tile height plus row gap, in CSS px. */
  pitch: number;
  view: number;
}

interface HomeViewProps {
  /** Every tile, on whichever page. */
  tiles: HomeTile[];
  pages: HomePage[];
  /** The page that is open. */
  pageId: string;
  chats: ChatThread[];
  characters: Character[];
  gems: number;
  gemPulseKey: number;
  behind: boolean;
  /** Changes when a theme gives the tiles another size or spacing. */
  layoutKey: string;
  /** Each change scrolls the grid back to the top. */
  scrollTopKey: number;
  onOpenCreate: () => void;
  onOpenShop: () => void;
  onOpenTileChat: (chatId: string) => void;
  onEditChat: (chatId: string) => void;
  onTogglePin: (tileId: string) => void;
  onRemoveChat: (chatId: string) => void;
  onSelectPage: (pageId: string) => void;
  onEditPage: (pageId: string) => void;
  onNewPage: () => void;
  /** The open page's tiles in their new order, and the one that was moved. */
  onReorder: (order: string[], movedId: string) => void;
  /** The same for the pages. */
  onReorderPages: (order: string[], movedId: string) => void;
  onMoveTile: (tileId: string, pageId: string) => void;
}

export function HomeView({
  tiles,
  pages,
  pageId,
  chats,
  characters,
  gems,
  gemPulseKey,
  behind,
  layoutKey,
  scrollTopKey,
  onOpenCreate,
  onOpenShop,
  onOpenTileChat,
  onEditChat,
  onTogglePin,
  onRemoveChat,
  onSelectPage,
  onEditPage,
  onNewPage,
  onReorder,
  onReorderPages,
  onMoveTile,
}: HomeViewProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const videoIds = new Map(characters.map((c) => [c.id, c.videoId]));

  const isHere = (t: HomeTile) => t.pageId === pageId;
  const ordered = [
    ...tiles.filter((t) => isHere(t) && t.pinned),
    ...tiles.filter((t) => isHere(t) && !t.pinned),
  ];

  // A search looks on every page, and starts with the one that is open.
  const visible = q
    ? [...ordered, ...tiles.filter((t) => !isHere(t))].filter((t) => tileMatches(t, chats, characters, q))
    : ordered;

  // The grid holds only the rows around the viewport and pads out the rest, so
  // a long page stays quick. Cell 0 is the Create tile, and the tiles follow.
  const lead = q ? 0 : 1;
  const cells = visible.length + lead;
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<GridLayout | null>(null);
  const lastScrollTop = useRef(0);
  const pendingScrollTop = useRef<number | null>(null);
  const [layout, setLayout] = useState<GridLayout | null>(null);
  const [topRow, setTopRow] = useState(0);
  const [listed, setListed] = useState({ pageId, q, ids: visible.map((t) => t.id) });
  const [offerTop, setOfferTop] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pinnedTile = useRef<{ id: string; cell?: string } | null>(null);

  if (listed.pageId !== pageId) {
    // Another page starts afresh, from the top.
    setListed({ pageId, q: '', ids: ordered.map((t) => t.id) });
    setQuery('');
    setTopRow(0);
    setOfferTop(false);
  } else if (
    listed.q !== q ||
    listed.ids.length !== visible.length ||
    visible.some((t, i) => t.id !== listed.ids[i])
  ) {
    setListed({ pageId, q, ids: visible.map((t) => t.id) });
  }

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
    if (prev && prev.cols === cols && prev.pitch === pitch && prev.view === view) return;

    // Keep the same tiles in view when a resize or rotation reflows the grid.
    const scrolled = lastScrollTop.current - grid.offsetTop;
    if (prev && scrolled > 0 && (prev.cols !== cols || prev.pitch !== pitch)) {
      const rows = scrolled / prev.pitch;
      const row = Math.floor((Math.floor(rows) * prev.cols) / cols);
      pendingScrollTop.current = grid.offsetTop + (row + (rows % 1)) * pitch;
      setTopRow(row);
    }

    const next = { cols, pitch, view };
    layoutRef.current = next;
    setLayout(next);
  }, []);

  useLayoutEffect(() => {
    measure();
    const scroll = scrollRef.current;
    if (!scroll) return;
    const observer = new ResizeObserver(measure);
    observer.observe(scroll);
    return () => observer.disconnect();
    // The grid is not there while a search finds nobody, so it is measured anew with who is in it.
  }, [measure, layoutKey, cells]);

  useLayoutEffect(() => {
    if (pendingScrollTop.current === null || !scrollRef.current) return;
    scrollRef.current.scrollTop = pendingScrollTop.current;
    lastScrollTop.current = scrollRef.current.scrollTop;
    pendingScrollTop.current = null;
  }, [layout]);

  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    lastScrollTop.current = 0;
  }, [pageId]);

  // Glide back over a short way, jump from far down a long page.
  const scrollToTop = () => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const near = scroll.scrollTop < scroll.clientHeight * 4;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroll.scrollTo({ top: 0, behavior: near && !reduced ? 'smooth' : 'auto' });
  };

  useEffect(() => {
    if (scrollTopKey > 0) scrollToTop();
  }, [scrollTopKey]);

  // Focus follows a pinned tile to the front when that is on the page. When it
  // is far above, focus stays in this cell, on the tile that took its place.
  const handleTogglePin = (tileId: string) => {
    const cell = document.activeElement?.closest<HTMLElement>('[data-cell]')?.dataset.cell;
    pinnedTile.current = { id: tileId, cell };
    onTogglePin(tileId);
  };

  useLayoutEffect(() => {
    if (!pinnedTile.current) return;
    const { id, cell } = pinnedTile.current;
    pinnedTile.current = null;
    const find = (selector: string) => gridRef.current?.querySelector<HTMLElement>(selector);
    const pin =
      find(`[data-tile="${CSS.escape(id)}"] .pn`) ?? (cell && find(`[data-cell="${cell}"] .pn`));
    if (pin) pin.focus({ preventScroll: true });
  }, [listed]);

  const handleScroll = () => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    // Phones have no Home button: offer the way back once they head up again.
    setIsScrolled(scroll.scrollTop > 4);
    const moved = scroll.scrollTop - lastScrollTop.current;
    if (scroll.scrollTop < scroll.clientHeight * 2 || moved > 4) setOfferTop(false);
    else if (moved < -4) setOfferTop(true);
    lastScrollTop.current = scroll.scrollTop;
    const grid = gridRef.current;
    if (!grid || !layoutRef.current) return;
    const scrolled = scroll.scrollTop - grid.offsetTop;
    setTopRow(Math.max(0, Math.floor(scrolled / layoutRef.current.pitch)));
  };

  const cols = layout?.cols ?? 1;
  const pitch = layout?.pitch ?? 0;
  const viewRows = layout ? Math.ceil(layout.view / layout.pitch) : cells;
  const totalRows = Math.ceil(cells / cols);
  const overscan = viewRows * OVERSCAN_SCREENS;
  const endRow = Math.min(totalRows, topRow + viewRows + overscan + 1);
  const startRow = Math.max(0, Math.min(topRow, totalRows - viewRows) - overscan);

  const indexAt = (cell: number) => cell - lead;
  const { drag, shiftOf, handlers } = useTileDrag({
    scroll: scrollRef,
    grid: gridRef,
    layout: layout && { cols, pitch, lead, cells },
    tiles: visible,
    // Search shows only some of the tiles, so there is no order to change.
    isOn: !q,
    page: pageId,
    indexAt,
    onReorder,
    onDropOnTab: onMoveTile,
  });

  const mounted: { tile: HomeTile; cell: number }[] = [];
  const endCell = Math.min(cells, endRow * cols);
  for (let cell = Math.max(lead, startRow * cols); cell < endCell; cell++) {
    mounted.push({ tile: visible[indexAt(cell)], cell });
  }
  // The tile in hand stays on the page however far the grid scrolls under it.
  const isAway = !!drag && !mounted.some((m) => m.cell === drag.cell);
  if (isAway) mounted.push({ tile: visible[drag.from], cell: drag.cell });

  return (
    <section
      className={cn('home-layer', behind && 'behind')}
      aria-label={pages.find((p) => p.id === pageId)?.name ?? 'Home'}
      data-slot="home-view"
      inert={behind}
    >
      <Backdrop place="home" />
      <div ref={scrollRef} className={cn('home-scroll', drag && 'dragging')} onScroll={handleScroll}>
        {/* Pinned gem pill: stays in place while content scrolls beneath */}
        <div className={cn('home-gems-rail', isScrolled && 'stuck')}>
          <GemPill gems={gems} pulseKey={gemPulseKey} onClick={onOpenShop} />
        </div>

        {/* Mobile header: wordmark */}
        <header className="home-topbar">
          <h1 className="wordmark">
            <Says part="phone-logo">(anycharacter.ai)</Says>
          </h1>
        </header>

        {/* Search bar */}
        <div className="home-search-wrap">
          <SearchField isMain label="Search Videos & Images" part="search" value={query} onChange={setQuery} />
        </div>

        <PageTabs
          pages={pages}
          pageId={pageId}
          dropTab={drag?.tab ?? null}
          onSelect={onSelectPage}
          onEdit={onEditPage}
          onNew={onNewPage}
          onReorder={onReorderPages}
        />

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
            {...handlers}
          >
            {!q && startRow === 0 && (
              <div className="tile create" data-page={pageId}>
                <button
                  type="button"
                  className="tile-open"
                  onClick={onOpenCreate}
                >
                  <Icon name="plus" part="create-tile" />
                  <span>
                    <Says part="create-tile">Create</Says>
                  </span>
                </button>
              </div>
            )}

            {mounted.map(({ tile, cell }) => (
              <GridTile
                key={tile.id}
                tile={tile}
                videoIds={tile.characterIds.map((id) => videoIds.get(id))}
                cell={cell}
                isHeld={drag?.cell === cell}
                isOverTab={drag?.cell === cell && drag.tab !== null}
                style={
                  (drag?.cell === cell
                    ? {
                        transformOrigin: `${drag.hold.x}px ${drag.hold.y}px`,
                        '--hold-y': `${drag.hold.y}px`,
                        ...(isAway && {
                          position: 'absolute',
                          left: drag.x0 + (cell % cols) * drag.pitchX,
                          top: Math.floor(cell / cols) * pitch,
                          width: drag.width,
                          height: drag.height,
                        }),
                      }
                    : { translate: shiftOf(cell, indexAt(cell)) }) as CSSProperties
                }
                isHero={cell === lead}
                eager={cell < lead + 6 || topRow > 0}
                onOpenChat={onOpenTileChat}
                onEditChat={onEditChat}
                onTogglePin={handleTogglePin}
                onRemoveChat={onRemoveChat}
              />
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        className={cn('home-top', offerTop && 'on')}
        inert={!offerTop}
        onClick={scrollToTop}
      >
        <Icon name="arrow-up" part="to-top" />
        <span>
          <Says part="to-top">Back to top</Says>
        </span>
      </button>
      <div className="dim" aria-hidden="true" />
    </section>
  );
}
