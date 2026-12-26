import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Character, ChatThread, HomePage, HomeTile, SilhouetteId, TileFolder } from '../types';
import { Backdrop } from './Covers';
import { FolderTile } from './FolderTile';
import { Icon, SilhouetteSvg } from './Icons';
import { RollButton } from './RollButton';
import { Says } from './Says';
import { SearchField } from './SearchField';
import { GemPill } from './GemPill';
import { GridTile } from './GridTile';
import { PageTabs } from './PageTabs';
import { pinnedFirst } from '../lib/arrange';
import { cn } from '../lib/cn';
import { cardOf, cardsOn, foldersOn, type HomeCard } from '../lib/folders';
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
  /** The card that is being rolled. It has its place until its chat takes it, and this outline on it. */
  rolling: HomeTile | null;
  silhouette: SilhouetteId;
  /** Those of every page. */
  folders?: TileFolder[];
  pages: HomePage[];
  /** The page that is open, and the folder on it that is. */
  pageId: string;
  openFolderId?: string | null;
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
  /** When the dice can be rolled again. */
  rollReadyAt: number;
  onRoll: () => void;
  onOpenShop: () => void;
  onOpenTileChat: (chatId: string) => void;
  /** Without one it is the page again. */
  onOpenFolder: (folderId: string | null) => void;
  /** The folder in the corner of a chat was pressed. */
  onFolder: (tileId: string) => void;
  onDropInFolder: (tileId: string, folderId: string) => void;
  onEditFolder: (folderId: string) => void;
  onRemoveFolder: (folderId: string) => void;
  onEditChat: (chatId: string) => void;
  /** Of a chat or a folder, by its id, as are the two below. */
  onTogglePin: (tileId: string) => void;
  onRemoveChat: (chatId: string) => void;
  onSelectPage: (pageId: string) => void;
  onEditPage: (pageId: string) => void;
  onNewPage: () => void;
  /** The cards of the open page or folder in their new order, and the one that was moved. */
  onReorder: (order: string[], movedId: string) => void;
  /** The same for the pages. */
  onReorderPages: (order: string[], movedId: string) => void;
  onMoveTile: (tileId: string, pageId: string) => void;
}

export function HomeView({
  tiles,
  rolling,
  silhouette,
  folders,
  pages,
  pageId,
  openFolderId,
  chats,
  characters,
  gems,
  gemPulseKey,
  behind,
  layoutKey,
  scrollTopKey,
  onOpenCreate,
  rollReadyAt,
  onRoll,
  onOpenShop,
  onOpenTileChat,
  onOpenFolder,
  onFolder,
  onDropInFolder,
  onEditFolder,
  onRemoveFolder,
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

  const charactersById = new Map(characters.map((c) => [c.id, c]));

  const openFolder = openFolderId ? foldersOn(pageId, tiles, folders).find((f) => f.id === openFolderId) : undefined;
  const kept = openFolder ? pinnedFirst(openFolder.tiles).map(cardOf) : cardsOn(pageId, tiles, folders);
  const coming = rolling?.pageId === pageId && rolling.folderId === openFolder?.id ? [cardOf(rolling)] : [];
  // Where the chat will be: in front, but after the pinned ones.
  const cards = [...kept.filter((card) => card.pinned), ...coming, ...kept.filter((card) => !card.pinned)];

  const isHere = (t: HomeTile) => t.pageId === pageId;
  const nameOfFolder = (t: HomeTile) => folders?.find((f) => f.id === t.folderId)?.name?.toLowerCase() ?? '';
  // A search looks on every page and in every folder, and starts with the page that is open.
  const visible: HomeCard[] = q
    ? [...pinnedFirst(tiles.filter(isHere)), ...tiles.filter((t) => !isHere(t))]
        .filter((t) => tileMatches(t, chats, characters, q) || nameOfFolder(t).includes(q))
        .map(cardOf)
    : cards;
  /** What the grid shows: a page, or a folder on it. */
  const place = `${pageId}/${openFolder?.id ?? ''}`;

  // The grid holds only the rows around the viewport and pads out the rest, so
  // a long page stays quick. Cell 0 is Create and Roll, and the tiles follow.
  const lead = q ? 0 : 1;
  const cells = visible.length + lead;
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<GridLayout | null>(null);
  const lastScrollTop = useRef(0);
  const pendingScrollTop = useRef<number | null>(null);
  const [layout, setLayout] = useState<GridLayout | null>(null);
  const [topRow, setTopRow] = useState(0);
  const [listed, setListed] = useState({ place, q, ids: visible.map((t) => t.id) });
  const [offerTop, setOfferTop] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pinnedTile = useRef<{ id: string; cell?: string } | null>(null);

  if (listed.place !== place) {
    // Another page starts afresh, from the top.
    setListed({ place, q: '', ids: cards.map((t) => t.id) });
    setQuery('');
    setTopRow(0);
    setOfferTop(false);
  } else if (
    listed.q !== q ||
    listed.ids.length !== visible.length ||
    visible.some((t, i) => t.id !== listed.ids[i])
  ) {
    setListed({ place, q, ids: visible.map((t) => t.id) });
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

  const headRef = useRef<HTMLDivElement>(null);
  /** The place before, and how far down the page of an open folder was. */
  const from = useRef({ pageId, folderId: openFolder?.id, top: 0 });
  useLayoutEffect(() => {
    const was = from.current;
    const isSamePage = was.pageId === pageId;
    const isBack = isSamePage && !!was.folderId && !openFolder;
    from.current = { pageId, folderId: openFolder?.id, top: isSamePage && !was.folderId ? lastScrollTop.current : was.top };
    const top = isBack ? was.top : 0;
    scrollRef.current?.scrollTo({ top });
    lastScrollTop.current = top;
    if (top > 0) handleScroll();
    // The card or the button that was pressed is gone, so the focus goes to what took its place.
    if (!isSamePage || was.folderId === openFolder?.id) return;
    const frame = requestAnimationFrame(() => {
      if (document.activeElement !== document.body) return;
      const next = openFolder
        ? headRef.current?.querySelector<HTMLElement>('button')
        : gridRef.current?.querySelector<HTMLElement>(`[data-tile="${CSS.escape(was.folderId ?? '')}"] .tile-open:not([tabindex="-1"])`);
      next?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [place]);

  // A roll is seen from wherever the page was, whatever was searched for.
  const shownRoll = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (!rolling || rolling.id === shownRoll.current) return;
    if (q) {
      setQuery('');
      return;
    }
    shownRoll.current = rolling.id;
    scrollRef.current?.scrollTo({ top: 0 });
    gridRef.current?.querySelector('.coming')?.scrollIntoView({ block: 'nearest' });
  }, [rolling, q]);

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
    const icon =
      find(`[data-tile="${CSS.escape(id)}"] .mo`) ?? (cell && find(`[data-cell="${cell}"] .mo`));
    if (icon) icon.focus({ preventScroll: true });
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
    // Out of a folder it can go to the page it is on, too.
    page: openFolder ? undefined : pageId,
    indexAt,
    onReorder,
    onDropOnTab: onMoveTile,
    // A folder does not go into another.
    folderAt: (index, id) => (visible.some((card) => card.id === id && card.folder) ? undefined : visible[index]?.folder?.id),
    onDropInto: onDropInFolder,
  });

  const mounted: { card: HomeCard; cell: number }[] = [];
  const endCell = Math.min(cells, endRow * cols);
  for (let cell = Math.max(lead, startRow * cols); cell < endCell; cell++) {
    mounted.push({ card: visible[indexAt(cell)], cell });
  }
  // The tile in hand stays on the page however far the grid scrolls under it.
  const isAway = !!drag && !mounted.some((m) => m.cell === drag.cell);
  if (isAway) mounted.push({ card: visible[drag.from], cell: drag.cell });

  return (
    <section
      className={cn('home-layer', behind && 'behind')}
      aria-label={openFolder?.title ?? pages.find((p) => p.id === pageId)?.name ?? 'Home'}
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

        {/* The folder that is open, in the look of the tabs. A chat dropped on Back comes out of it. */}
        {openFolder && !q && (
          <div ref={headRef} className="home-pages in-folder" role="group" aria-label={`Folder: ${openFolder.title}`}>
            <div className={cn('pg', drag?.tab === pageId && 'drop')} data-tab={pageId}>
              <button type="button" className="pg-name" onClick={() => onOpenFolder(null)}>
                <Icon name="arrow-left" />
                Back
              </button>
            </div>
            <div className="pg on">
              <h2 className="pg-name">
                <Icon name="folder" />
                <span>{openFolder.title}</span>
              </h2>
              <button
                type="button"
                className="pg-pen"
                aria-haspopup="dialog"
                aria-label={`Edit ${openFolder.title}`}
                title="Edit folder"
                onClick={() => onEditFolder(openFolder.id)}
              >
                <Icon name="pencil" />
              </button>
            </div>
          </div>
        )}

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
              // One card in two halves.
              <div className="tile-split" data-page={pageId}>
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
                <div className="tile roll" data-page={pageId}>
                  <RollButton className="tile-open" part="roll-tile" readyAt={rollReadyAt} onRoll={onRoll} />
                </div>
              </div>
            )}

            {mounted.map(({ card, cell }) => {
              const isHeld = drag?.cell === cell;
              const placed = {
                cell,
                isHeld,
                isOverTab: isHeld && drag.tab !== null,
                style: (isHeld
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
                  : { translate: shiftOf(cell, indexAt(cell)) }) as CSSProperties,
                eager: cell < lead + 6 || topRow > 0,
              };
              if (card.id === rolling?.id) {
                return (
                  <div
                    key={card.id}
                    className="tile coming"
                    style={placed.style}
                    data-page={pageId}
                    role="status"
                    aria-label="Rolling a character"
                  >
                    <span className="tile-nobody">
                      <SilhouetteSvg id={silhouette} />
                    </span>
                    <span className="tile-foot">
                      <i />
                      <i />
                    </span>
                  </div>
                );
              }
              return card.folder ? (
                <FolderTile
                  key={card.id}
                  folder={card.folder}
                  charactersById={charactersById}
                  {...placed}
                  isDrop={drag?.into === card.id}
                  onOpen={onOpenFolder}
                  onEdit={onEditFolder}
                  onTogglePin={handleTogglePin}
                  onRemove={onRemoveFolder}
                />
              ) : (
                <GridTile
                  key={card.id}
                  tile={card.tile}
                  videoIds={card.tile.characterIds.map((id) => charactersById.get(id)?.videoId)}
                  {...placed}
                  isOverFolder={isHeld && drag.into !== null}
                  isHero={cell === lead}
                  onOpenChat={onOpenTileChat}
                  onFolder={onFolder}
                  onEditChat={onEditChat}
                  onTogglePin={handleTogglePin}
                  onRemoveChat={onRemoveChat}
                />
              );
            })}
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
