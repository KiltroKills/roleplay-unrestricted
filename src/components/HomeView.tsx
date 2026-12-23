import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Character, ChatThread, HomePage, HomeTile } from '../types';
import { Backdrop } from './Covers';
import { Icon } from './Icons';
import { Says, useSays } from './Says';
import { GemPill } from './GemPill';
import { GridTile } from './GridTile';
import { PageTabs } from './PageTabs';
import { cn } from '../lib/cn';
import { nextId } from '../lib/id';
import { tileMatches } from '../lib/search';
import { useTileDrag } from '../lib/tileDrag';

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

/** From `cell` on, the run of tiles is moved along by `shift` places. */
interface Splice {
  cell: number;
  shift: number;
}

/** Which tile a grid cell shows; the run wraps from the last tile to the first. */
function tileIndexAt(cell: number, lead: number, count: number, splice: Splice | null): number {
  const index = cell - lead + (splice && cell >= splice.cell ? splice.shift : 0);
  return ((index % count) + count) % count;
}

/**
 * After a tile is added, removed or pinned, finds the splice that leaves the
 * tiles on screen where they are. It holds on to the first one in view that is
 * still followed by the same neighbour, so never to the tile that moved.
 */
function keepPlace(
  before: string[],
  after: string[],
  firstCell: number,
  cellsInView: number,
  lead: number,
  splice: Splice | null,
): Splice | null {
  const position = new Map(after.map((id, i) => [id, i]));
  for (let cell = firstCell; cell < firstCell + cellsInView; cell++) {
    const i = tileIndexAt(cell, lead, before.length, splice);
    const at = position.get(before[i]);
    const next = position.get(before[(i + 1) % before.length]);
    if (at !== undefined && next === (at + 1) % after.length) {
      return { cell: firstCell, shift: at - (cell - lead) };
    }
  }
  return null;
}

interface Placed {
  cell: number;
  id: string;
  key: string;
}

/**
 * React keys for the tiles in these cells. A cell that shows the same tile keeps
 * its key, and a tile that moved takes its key along, so its picture never reloads.
 */
function keepKeys(before: Placed[], cells: { cell: number; id: string }[]): Placed[] {
  const free = new Map(before.map((p) => [p.cell, p]));
  const same = cells.map(({ cell, id }) => {
    const was = free.get(cell);
    if (was?.id !== id) return undefined;
    free.delete(cell);
    return was;
  });
  const left = [...free.values()];
  return cells.map((now, i) => {
    if (same[i]) return same[i];
    let nearest = -1;
    left.forEach((p, at) => {
      if (p.id !== now.id) return;
      if (nearest < 0 || Math.abs(p.cell - now.cell) < Math.abs(left[nearest].cell - now.cell)) nearest = at;
    });
    const key = nearest < 0 ? nextId() : left.splice(nearest, 1)[0].key;
    return { ...now, key };
  });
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
  pushed: boolean;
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
  pushed,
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
  const searchHint = useSays('search', 'Search Videos & Images');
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
  const [splice, setSplice] = useState<Splice | null>(null);
  const [listed, setListed] = useState({ pageId, q, ids: visible.map((t) => t.id) });
  const [offerTop, setOfferTop] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pinnedTile = useRef<{ id: string; cell?: string } | null>(null);

  if (listed.pageId !== pageId) {
    // Another page starts afresh, from the top.
    setListed({ pageId, q: '', ids: ordered.map((t) => t.id) });
    setQuery('');
    setSplice(null);
    setTopRow(0);
    setOfferTop(false);
  }
  // The list changed while scrolled into the grid: keep the view in place.
  else if (
    listed.q !== q ||
    listed.ids.length !== visible.length ||
    visible.some((t, i) => t.id !== listed.ids[i])
  ) {
    const ids = visible.map((t) => t.id);
    setListed({ pageId, q, ids });
    setSplice(
      layout?.loops && topRow > 0 && ids.length > 0 && !q && !listed.q
        ? keepPlace(
            listed.ids,
            ids,
            topRow * layout.cols,
            (Math.ceil(layout.view / layout.pitch) + 1) * layout.cols,
            lead,
            splice,
          )
        : null,
    );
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
  }, [measure, layoutKey]);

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

  // Glide back over a short way, jump from far down an endless grid.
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
      find(`[data-tile="${CSS.escape(id)}"] .pn:not([tabindex="-1"])`) ?? (cell && find(`[data-cell="${cell}"] .pn`));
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
  const loops = !q && visible.length > 0 && !!layout?.loops;
  const runway = viewRows * RUNWAY_SCREENS;
  const totalRows = loops
    ? (Math.floor(topRow / runway) + 2) * runway
    : Math.ceil(cells / cols);
  const overscan = viewRows * OVERSCAN_SCREENS;
  const endRow = Math.min(totalRows, topRow + viewRows + overscan + 1);
  const startRow = Math.max(0, Math.min(topRow, totalRows - viewRows) - overscan);

  const indexAt = (cell: number) => tileIndexAt(cell, lead, visible.length, splice);
  const { drag, shiftOf, handlers } = useTileDrag({
    scroll: scrollRef,
    grid: gridRef,
    layout: layout && { cols, pitch, lead, cells, loops },
    tiles: visible,
    // Search shows only some of the tiles, so there is no order to change.
    isOn: !q,
    page: pageId,
    indexAt,
    onReorder: (order, movedId) => {
      // Known here already, so the view stays where it is.
      setListed({ pageId, q, ids: order });
      onReorder(order, movedId);
    },
    onDropOnTab: onMoveTile,
  });

  const mounted: { tile: HomeTile; cell: number }[] = [];
  const endCell = loops ? endRow * cols : Math.min(cells, endRow * cols);
  for (let cell = Math.max(lead, startRow * cols); cell < endCell; cell++) {
    mounted.push({ tile: visible[indexAt(cell)], cell });
  }
  // The tile in hand stays on the page however far the grid scrolls under it.
  const isAway = !!drag && !mounted.some((m) => m.cell === drag.cell);
  if (isAway) mounted.push({ tile: visible[drag.from], cell: drag.cell });
  // Back above the splice, nobody can see it go.
  if (splice && !drag && endCell <= splice.cell) setSplice(null);

  const placed = useRef<Placed[]>([]);
  const keyed = keepKeys(
    placed.current,
    mounted.map(({ tile, cell }) => ({ cell, id: tile.id })),
  );
  useLayoutEffect(() => {
    placed.current = keyed;
  });

  return (
    <section
      className={cn('home-layer', behind && 'behind', pushed && 'pushed')}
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
          <label className="search">
            <Icon name="search" part="search" />
            <span className="sr-only">Search Videos and Images</span>
            <input
              type="text"
              className="search-input"
              placeholder={searchHint}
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

            {mounted.map(({ tile, cell }, i) => (
              <GridTile
                key={keyed[i].key}
                tile={tile}
                videoIds={tile.characterIds.map((id) => videoIds.get(id))}
                cell={cell}
                isHeld={drag?.cell === cell}
                isOverTab={drag?.cell === cell && drag.tab !== null}
                isGap={!!drag && drag.id === tile.id && drag.cell !== cell}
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
                repeat={cell - lead >= visible.length}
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
