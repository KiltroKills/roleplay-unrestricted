import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type {
  Character,
  ChatBit,
  HideableMenuItem,
  LookPart,
  MenuPart,
  SavedLook,
  SilhouetteId,
  Theme,
} from '../types';
import { ColourRows, type DropPlace } from './ColourRows';
import { GemIcon, Icon } from './Icons';
import { FontSheet } from './FontSheet';
import { MenuRows } from './MenuRows';
import { PickLayer } from './PickLayer';
import { PictureStrip, type Picture } from './PictureStrip';
import { DEFAULT_FONT, fontStack, getFont } from '../data/fonts';
import { COST } from '../data/seed';
import { mergeOrder } from '../lib/arrange';
import { MEDIA_TYPES, readStill } from '../lib/art';
import { cn } from '../lib/cn';
import { describeStyle, type CurrentSizes } from '../lib/describeStyle';
import { focusWhenShown, trapTab, useSheetOnTop } from '../lib/dialog';
import { useFileDrop } from '../lib/fileDrop';
import { moreGems } from '../lib/format';
import { nextId } from '../lib/id';
import { countOwn, withRowsLast } from '../lib/own';
import type { Part, PickPage } from '../lib/parts';
import { readPixels } from '../lib/photo';
import { colorsFromPixels } from '../lib/pictureColors';
import {
  cleanTheme,
  countChanges,
  getMenuParts,
  isMenuItemHidden,
  isSameTheme,
  SECTION_PARTS,
  SIZE_RANGE,
  START_SIZE,
  withoutSection,
  type SizeKey,
  type ThemeSection,
} from '../lib/theme';

interface CustomizeSheetProps {
  open: boolean;
  isDesktop: boolean;
  gems: number;
  /** Shown in the previews: the visitor's first character, if there is one. */
  character?: Character;
  silhouette: SilhouetteId;
  /** The look being worn right now: edits show behind the dialog as they are made. */
  draft: Theme;
  /** The look that is kept if the dialog is cancelled. */
  saved: Theme;
  /** Every look that is saved. Their images and videos cannot be deleted. */
  kept: Theme[];
  onChange: (update: (now: Theme) => Theme) => void;
  /** Closes the dialog, or asks first when there are unsaved changes. */
  onCancel: () => void;
  /** Asking whether to throw the changes away. */
  isLeaving: boolean;
  onStay: () => void;
  onDiscard: () => void;
  onSave: () => void;
  /** Pays for a described style and keeps it. */
  onApply: (theme: Theme) => void;
  onNeedGems: () => void;
  /** Generate is open on top. */
  isGenerating: boolean;
  onGenerateBackground: (kind: 'image' | 'video') => void;
  /** Looks the visitor kept to switch between. */
  looks: SavedLook[];
  onChangeLooks: (update: (looks: SavedLook[]) => SavedLook[]) => void;
  /** Shows the saved look for as long as this is on. */
  onCompare: (isComparing: boolean) => void;
  /** Something on the page is being picked, so the dialog is out of the way. */
  isPicking: boolean;
  onPicking: (isPicking: boolean) => void;
  /** What picking starts at, when it was asked for by a right click. */
  picksFirst?: Part;
  /** What is in view to pick from, and what there is none of. */
  page: PickPage;
  missingPages: PickPage[];
  onGo: (page: PickPage) => void;
}

const TABS: { id: ThemeSection; label: string; icon: string; covers: string }[] = [
  { id: 'colours', label: 'Colours', icon: 'palette', covers: 'Background, menu, cards, text, names, buttons' },
  { id: 'layout', label: 'Layout', icon: 'layout', covers: 'Tile size, corners, spacing, menu' },
  { id: 'text', label: 'Text', icon: 'type', covers: 'Sizes, font, weight, tile names' },
  { id: 'menu', label: 'Menu', icon: 'menu', covers: 'Order and hidden items' },
  { id: 'chat', label: 'Chat', icon: 'msg', covers: 'Messages, message box, top bar, faces' },
];

/** Changes closer together than this are one step back: a slider moves many times in one drag. */
const ONE_EDIT = 500;
const MOST_STEPS = 50;

/** Every look since the dialog opened, to go back and forward through one edit at a time. */
function useSteps(open: boolean, draft: Theme, onChange: (update: () => Theme) => void) {
  const [past, setPast] = useState<Theme[]>([]);
  const [future, setFuture] = useState<Theme[]>([]);
  const shown = useRef(draft);
  const editedAt = useRef(0);

  useEffect(() => {
    const before = shown.current;
    shown.current = draft;
    if (!open) {
      setPast([]);
      setFuture([]);
      editedAt.current = 0;
      return;
    }
    if (before === draft || isSameTheme(before, draft)) return;
    const now = Date.now();
    if (now - editedAt.current > ONE_EDIT) setPast((all) => [...all.slice(1 - MOST_STEPS), before]);
    setFuture([]);
    editedAt.current = now;
  }, [open, draft]);

  const goTo = (look: Theme) => {
    // Already the one on show, so going there is not an edit itself.
    shown.current = look;
    editedAt.current = 0;
    onChange(() => look);
  };
  const undo = () => {
    const last = past[past.length - 1];
    if (!last) return;
    setPast(past.slice(0, -1));
    setFuture([...future, draft]);
    goTo(last);
  };
  const redo = () => {
    const next = future[future.length - 1];
    if (!next) return;
    setFuture(future.slice(0, -1));
    setPast([...past, draft]);
    goTo(next);
  };
  return { canUndo: past.length > 0, canRedo: future.length > 0, undo, redo };
}

/** Sizes the app is using on this screen, for the sliders nobody has moved yet. */
function readSizes(previous: CurrentSizes): CurrentSizes {
  const grid = document.querySelector('.home-grid');
  const menu = document.querySelector<HTMLElement>('.sidebar');
  const style = grid ? getComputedStyle(grid) : null;
  const tile = style ? parseFloat(style.gridTemplateColumns) : NaN;
  const gap = style ? parseFloat(style.rowGap) : NaN;
  const tileSize = tile > 0 ? Math.floor(tile) : previous.tileSize;
  return {
    ...previous,
    tileSize,
    tileSpacing: Number.isFinite(gap) ? Math.round(gap) : previous.tileSpacing,
    menuWidth: menu?.offsetWidth || previous.menuWidth,
    tileNameSize: Math.round(Math.min(24, Math.max(14, tileSize * 0.07))),
  };
}

function changeCount(n: number): string {
  if (n === 0) return 'No changes';
  return n === 1 ? '1 change' : `${n} changes`;
}

function listParts(parts: string[]): string {
  if (parts.length < 2) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** The look of every attached picture taken together. Nothing when there are none. */
function colorsOf(pictures: Picture[]): Partial<Theme> | undefined {
  if (pictures.length === 0) return undefined;
  return colorsFromPixels(Uint8ClampedArray.from(pictures.flatMap((p) => [...p.pixels])));
}

export function CustomizeSheet({
  open,
  isDesktop,
  gems,
  character,
  silhouette,
  draft,
  saved,
  kept,
  onChange,
  onCancel,
  isLeaving,
  onStay,
  onDiscard,
  onSave,
  onApply,
  onNeedGems,
  isGenerating,
  onGenerateBackground,
  looks,
  onChangeLooks,
  onCompare,
  isPicking,
  onPicking,
  picksFirst,
  page,
  missingPages,
  onGo,
}: CustomizeSheetProps) {
  const [tab, setTab] = useState<ThemeSection>('layout');
  const [text, setText] = useState('');
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [busy, setBusy] = useState(false);
  /** What just happened, for screen readers only: the box itself stays clear. */
  const [spoken, setSpoken] = useState('');
  const [measured, setMeasured] = useState<CurrentSizes>({
    ...START_SIZE,
    tileSize: 230,
    tileSpacing: 12,
    menuWidth: 248,
    tileNameSize: 16,
  });
  /** The colour row whose dropdown is open. */
  const [openPart, setOpenPart] = useState<LookPart | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  /** What a font is being chosen for. */
  const [fontFor, setFontFor] = useState<'app' | 'names' | null>(null);
  const fontOpener = useRef<Element | null>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const resetRef = useRef<HTMLElement>(null);
  const resetButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const leaveRef = useRef<HTMLDivElement>(null);
  const stayRef = useRef<HTMLButtonElement>(null);
  /** What had the focus when the question came up. */
  const leaveFrom = useRef<Element | null>(null);
  const applyTimer = useRef<number | null>(null);
  const pictureInputRef = useRef<HTMLInputElement>(null);
  const pictureButtonRef = useRef<HTMLButtonElement>(null);
  /** Goes up on closing, so a slow read cannot land in the next visit. */
  const visit = useRef(0);
  const dropPlace: DropPlace = useRef(null);

  // Read back what the page now shows, so an untouched slider tells the truth.
  useLayoutEffect(() => {
    if (!open) return;
    const read = () =>
      setMeasured((prev) => {
        const next = readSizes(prev);
        return (Object.keys(next) as SizeKey[]).every((k) => next[k] === prev[k]) ? prev : next;
      });
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, [open, draft]);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement as HTMLElement | null;
    const stopFocus = focusWhenShown(() => sheetRef.current);
    return () => {
      stopFocus();
      setResetOpen(false);
      setFontFor(null);
      setOpenPart(null);
      if (applyTimer.current) window.clearTimeout(applyTimer.current);
      applyTimer.current = null;
      setBusy(false);
      setText('');
      visit.current += 1;
      setPictures([]);
      setSpoken('');
      if (openerRef.current?.isConnected) openerRef.current.focus({ preventScroll: true });
    };
  }, [open]);

  const steps = useSteps(open, draft, onChange);

  const sizes = Object.fromEntries(
    (Object.keys(measured) as SizeKey[]).map((k) => [k, draft[k] ?? measured[k]]),
  ) as CurrentSizes;
  const font = draft.font ?? DEFAULT_FONT;

  /** Says what went back, and mentions Save only when there is something to save. */
  const noteReset = (what: string, next: Theme) =>
    setSpoken(`${what} reset to the original look.${isSameTheme(next, saved) ? '' : ' Press Save to keep it.'}`);

  const updateWith = (change: (now: Theme) => Partial<Theme>) => {
    setSpoken('');
    onChange((now) => cleanTheme(withRowsLast(now, { ...now, ...change(now) })));
  };
  const update = (patch: Partial<Theme>) => updateWith(() => patch);

  const addPictures = async (files: File[]) => {
    if (files.length === 0) return;
    const thisVisit = visit.current;
    setSpoken('');
    let failed = 0;
    // One at a time: a phone can run out of memory opening many photos at once.
    for (const file of files) {
      try {
        const src = await readStill(file);
        const pixels = await readPixels(src);
        if (thisVisit !== visit.current) return;
        setPictures((prev) => [...prev, { id: nextId(), src, pixels }]);
      } catch {
        failed += 1;
      }
    }
    if (failed === 0 || thisVisit !== visit.current) return;
    const which = files.length === 1 ? 'That file' : `${failed} of ${files.length} files`;
    setSpoken(`${which} could not be opened. Try a JPG, PNG or MP4.`);
  };

  // Dropped files go to the open colour row when it takes one, else they are pictures to take colours from.
  useFileDrop(open && !isGenerating, (files) => {
    if (isLeaving || resetOpen || fontFor || busy) return;
    if (dropPlace.current) dropPlace.current(files);
    else if (!isPicking) void addPictures(files);
  });

  const handleApply = () => {
    if (busy) return;
    if (!text.trim() && pictures.length === 0) {
      sheetRef.current?.querySelector('textarea')?.focus();
      return;
    }
    const result = describeStyle(text, draft, sizes, colorsOf(pictures));
    if (result.kind === 'unknown') {
      setSpoken('No style found in that. Name a colour, size, font or mood, like "navy background with pink buttons".');
      return;
    }
    if (result.kind === 'same') {
      setSpoken('The app already looks like that. No gems used.');
      return;
    }
    if (result.kind === 'reset') {
      onChange(() => ({}));
      setText('');
      setPictures([]);
      noteReset('Everything', {});
      return;
    }
    if (gems < COST.style) {
      setSpoken(`You need ${moreGems(COST.style - gems)} to apply this.`);
      onNeedGems();
      return;
    }
    setBusy(true);
    setSpoken('');
    applyTimer.current = window.setTimeout(() => {
      applyTimer.current = null;
      setBusy(false);
      setText('');
      // A picture still opening when Apply was pressed was not used, so it stays.
      setPictures((prev) => prev.filter((p) => !pictures.includes(p)));
      setSpoken(`Changed ${listParts(result.parts)}.`);
      onApply(cleanTheme(withRowsLast(draft, result.theme)));
    }, 520);
  };

  const section = TABS.find((t) => t.id === tab) ?? TABS[0];
  const allChanges = countChanges(draft);
  const sectionChanges = countChanges(draft, tab);
  const pickedChanges = countOwn(draft);

  const closeReset = () => {
    setResetOpen(false);
    resetButtonRef.current?.focus({ preventScroll: true });
  };
  useSheetOnTop(resetOpen, resetRef, closeReset);

  useEffect(() => {
    if (isLeaving) leaveFrom.current = document.activeElement;
  }, [isLeaving]);
  const stay = () => {
    onStay();
    const from = leaveFrom.current;
    // The question can come from the background's own dialog, or a page's, too.
    const back = from instanceof HTMLElement && from !== document.body ? from : sheetRef.current;
    back?.focus({ preventScroll: true });
  };
  useSheetOnTop(isLeaving, stayRef, stay);
  const chooseFont = (what: 'app' | 'names') => {
    fontOpener.current = document.activeElement;
    setFontFor(what);
  };
  const closeFonts = () => {
    setFontFor(null);
    if (fontOpener.current instanceof HTMLElement) fontOpener.current.focus({ preventScroll: true });
  };
  const setNamesFont = (id: Theme['font']) =>
    updateWith(({ looks }) => ({ looks: { ...looks, names: { ...looks?.names, font: id } } }));

  const handleReset = (next: Theme, what: string) => {
    onChange(() => cleanTheme(next));
    noteReset(what, next);
    setResetOpen(false);
    // The Reset button may have nothing left to do, so focus goes to the dialog.
    sheetRef.current?.focus({ preventScroll: true });
  };

  const handleTabKeys = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const at = TABS.findIndex((t) => t.id === tab);
    const next = TABS[(at + step + TABS.length) % TABS.length].id;
    setTab(next);
    document.getElementById(`cz-tab-${next}`)?.focus();
  };

  const rows = (section: ThemeSection) => (
    <ColourRows
      key={section}
      parts={SECTION_PARTS[section]}
      draft={draft}
      kept={kept}
      character={character}
      silhouette={silhouette}
      visit={visit}
      dropPlace={dropPlace}
      openPart={openPart}
      onOpenPart={setOpenPart}
      onUpdate={updateWith}
      onGenerateBackground={onGenerateBackground}
      onChooseNamesFont={() => chooseFont('names')}
    />
  );

  const slider = (key: SizeKey, label: string, range = SIZE_RANGE[key], unit = '') => {
    const value = Math.min(range.max, Math.max(range.min, sizes[key]));
    const at = (value - range.min) / (range.max - range.min);
    return (
      <div className="cz-row" key={key}>
        <div className="cz-line">
          <label className="cz-name" htmlFor={`cz-${key}`}>
            {label}
          </label>
          <span className="cz-value">
            {value}
            {unit}
          </span>
        </div>
        <input
          id={`cz-${key}`}
          type="range"
          className="cz-range"
          min={range.min}
          max={range.max}
          value={value}
          // The middle of the thumb stops half a thumb short of each end.
          style={{ '--at': `calc(var(--thumb) / 2 + (100% - var(--thumb)) * ${at})` } as React.CSSProperties}
          onChange={(e) => update({ [key]: Number(e.target.value) })}
        />
      </div>
    );
  };

  const choice = <T extends string>(
    label: string,
    options: { id: T; label: string }[],
    value: T,
    onPick: (id: T) => void,
  ) => (
    <div className="cz-row beside" key={label}>
      <div className="cz-line">
        <span className="cz-name">{label}</span>
        <div className="cz-seg" role="group" aria-label={label}>
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              className={cn('cz-seg-btn', option.id === value && 'on')}
              aria-pressed={option.id === value}
              onClick={() => onPick(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const showChatBit = (id: ChatBit, label: string) => {
    const hidden = draft.hiddenChat ?? [];
    const shown = !hidden.includes(id);
    return (
      <div className="cz-row beside" key={id}>
        <div className="cz-line">
          <span className="cz-name">{label}</span>
          <button
            type="button"
            role="switch"
            className="cz-switch"
            aria-checked={shown}
            aria-label={label}
            onClick={() => update({ hiddenChat: shown ? [...hidden, id] : hidden.filter((x) => x !== id) })}
          >
            <span className={cn('tg', shown && 'on')} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  };

  const toggleItem = (id: HideableMenuItem) => {
    const hidden = draft.hiddenMenu ?? [];
    update({
      hiddenMenu: hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id],
    });
  };
  const menuSwitch = (id: HideableMenuItem, label: string) => {
    const shown = !isMenuItemHidden(draft, id);
    return (
      <button
        type="button"
        role="switch"
        className="cz-switch"
        aria-checked={shown}
        aria-label={`Show ${label}`}
        onClick={() => toggleItem(id)}
      >
        <span className={cn('tg', shown && 'on')} aria-hidden="true" />
      </button>
    );
  };

  return (
    <>
      <div
        className={cn('scrim', open && !isPicking && 'on')}
        style={{ zIndex: 33 }}
        aria-hidden="true"
        onClick={onCancel}
      />
      <section
        ref={sheetRef}
        className={cn(
          'sheet page cz default-look',
          open && !isPicking && 'open',
          openPart && SECTION_PARTS[tab]?.includes(openPart) && 'tall',
        )}
        style={{ zIndex: 34 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cz-title"
        aria-hidden={!open || isPicking}
        inert={!open || isPicking || isGenerating}
        tabIndex={-1}
        data-slot="customize-sheet"
        onKeyDown={(e) => trapTab(e, sheetRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="cz-head">
          <button type="button" className="nav-btn" onClick={onCancel}>
            Cancel
          </button>
          <h2 id="cz-title">Customize Anything</h2>
          <button type="button" className="nav-btn cz-pickbtn" aria-label="Pick on page" onClick={() => onPicking(true)}>
            <Icon name="pick" />
            <span>
              Pick<i> on page</i>
            </span>
          </button>
        </div>

        <div className="cz-body">
          <div className="cz-say">
            <div className="cz-well">
              <textarea
                className="cz-text"
                aria-label="Describe what you want to style"
                placeholder="Describe what you want to style"
                maxLength={400}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setSpoken('');
                }}
              />
              <p className="sr-only" role="status">
                {spoken}
              </p>
              <div className="cz-well-foot">
                {pictures.length > 0 && (
                  <PictureStrip
                    pictures={pictures}
                    disabled={busy}
                    onRemove={(id) => {
                      setPictures((prev) => prev.filter((p) => p.id !== id));
                      setSpoken('');
                      pictureButtonRef.current?.focus({ preventScroll: true });
                    }}
                  />
                )}
                <button
                  ref={pictureButtonRef}
                  type="button"
                  className="cz-picture"
                  disabled={busy}
                  onClick={() => pictureInputRef.current?.click()}
                >
                  <Icon name="image" />
                  Add image or video
                </button>
                <input
                  ref={pictureInputRef}
                  type="file"
                  accept={MEDIA_TYPES}
                  multiple
                  className="sr-only"
                  aria-label="Upload images or videos to take colours from"
                  tabIndex={-1}
                  onChange={(e) => {
                    const files = [...(e.target.files ?? [])];
                    e.target.value = '';
                    void addPictures(files);
                  }}
                />
              </div>
            </div>
            <button
              type="button"
              className={cn('btn-primary cz-btn', busy && 'loading')}
              aria-disabled={busy}
              onClick={handleApply}
            >
              {busy ? (
                <span className="spin" aria-label="Applying your style" />
              ) : (
                <>
                  Apply
                  <span className="cost" aria-label={`for ${COST.style} gems`}>
                    <GemIcon />
                    {COST.style}
                  </span>
                </>
              )}
            </button>
          </div>

          <div className="cz-panel">
            <div className="cz-tabs" role="tablist" aria-label="What to change" onKeyDown={handleTabKeys}>
              {TABS.map((t) => (
                <button
                  key={t.id}
                  id={`cz-tab-${t.id}`}
                  type="button"
                  role="tab"
                  className={cn('cz-tab', tab === t.id && 'on')}
                  aria-selected={tab === t.id}
                  aria-controls="cz-tabpanel"
                  tabIndex={tab === t.id ? 0 : -1}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div
              id="cz-tabpanel"
              role="tabpanel"
              aria-labelledby={`cz-tab-${tab}`}
              className={cn('cz-rows', tab === 'menu' && 'items')}
            >
              {SECTION_PARTS[tab] && rows(tab)}

              {tab === 'layout' && (
                <>
                  {slider('tileSize', 'Tile size', isDesktop ? { min: 160, max: 360 } : undefined)}
                  {slider('tileCorners', 'Tile corners')}
                  {slider('tileSpacing', 'Tile spacing')}
                  {slider('menuWidth', 'Menu width')}
                  {choice(
                    'Menu side',
                    [
                      { id: 'left', label: 'Left' },
                      { id: 'right', label: 'Right' },
                    ],
                    draft.menuSide ?? 'left',
                    (side) => update({ menuSide: side === 'right' ? 'right' : undefined }),
                  )}
                </>
              )}

              {tab === 'text' && (
                <>
                  {slider('textSize', 'Text size')}
                  {slider('tileNameSize', 'Tile name size')}
                  <div className="cz-row beside">
                    <div className="cz-line">
                      <span className="cz-name">Font</span>
                      <button
                        type="button"
                        className="cz-font-btn"
                        aria-haspopup="dialog"
                        aria-label={`Font: ${getFont(font).label}`}
                        onClick={() => chooseFont('app')}
                      >
                        <span style={{ fontFamily: fontStack(font) }}>{getFont(font).label}</span>
                        <Icon name="chev" />
                      </button>
                    </div>
                  </div>
                  {choice(
                    'Weight',
                    [
                      { id: 'normal', label: 'Normal' },
                      { id: 'bold', label: 'Bold' },
                    ],
                    draft.boldText ? 'bold' : 'normal',
                    (weight) => update({ boldText: weight === 'bold' ? true : undefined }),
                  )}
                  {choice(
                    'Tile names',
                    [
                      { id: 'show', label: 'Show' },
                      { id: 'hide', label: 'Hide' },
                    ],
                    draft.hideTileNames ? 'hide' : 'show',
                    (names) => update({ hideTileNames: names === 'hide' ? true : undefined }),
                  )}
                </>
              )}

              {tab === 'menu' && (
                <MenuRows
                  theme={draft}
                  onReorder={(rows) => update({ menuOrder: mergeOrder<MenuPart>(getMenuParts(draft), rows) })}
                  renderSwitch={menuSwitch}
                />
              )}

              {tab === 'chat' && (
                <>
                  {slider('messageSize', 'Message text size')}
                  {slider('messageWidth', 'Message width', undefined, '%')}
                  {slider('messageGap', 'Space between messages')}
                  {slider('faceSize', 'Face size')}
                  {choice(
                    'Face shape',
                    [
                      { id: 'round', label: 'Round' },
                      { id: 'soft', label: 'Soft' },
                      { id: 'square', label: 'Square' },
                    ],
                    draft.faceShape ?? 'round',
                    (shape) => update({ faceShape: shape === 'round' ? undefined : shape }),
                  )}
                  {showChatBit('faces', 'Show faces')}
                  {showChatBit('edit', 'Show Edit Chat')}
                </>
              )}
            </div>

            <div className="cz-foot">
              <div className="cz-back">
                <button
                  type="button"
                  className="cz-reset-btn"
                  disabled={!steps.canUndo}
                  onClick={() => {
                    steps.undo();
                    setSpoken('Went back one change.');
                  }}
                >
                  <Icon name="undo" />
                  Undo
                </button>
                <button
                  ref={resetButtonRef}
                  type="button"
                  className="cz-reset-btn"
                  aria-haspopup="dialog"
                  disabled={allChanges === 0}
                  onClick={() => setResetOpen(true)}
                >
                  <Icon name="replay" />
                  Reset
                </button>
              </div>
              <button
                type="button"
                className="btn-primary cz-btn cz-save"
                disabled={isSameTheme(draft, saved)}
                onClick={onSave}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Leaving with changes that were not saved */}
      <div className={cn('scrim', isLeaving && 'on')} style={{ zIndex: 50 }} aria-hidden="true" onClick={stay} />
      <div
        ref={leaveRef}
        className={cn('alert-dialog default-look', isLeaving && 'on')}
        style={{ zIndex: 51 }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cz-leave-title"
        aria-describedby="cz-leave-text"
        aria-hidden={!isLeaving}
        inert={!isLeaving}
        data-slot="unsaved-alert"
        onKeyDown={(e) => trapTab(e, leaveRef.current)}
      >
        <h3 id="cz-leave-title">You have unsaved changes</h3>
        <p id="cz-leave-text">If you leave now, they will be lost.</p>
        <div className="al-btns">
          <button ref={stayRef} type="button" onClick={stay}>
            Keep Editing
          </button>
          <button type="button" className="red" onClick={onDiscard}>
            Discard
          </button>
        </div>
      </div>

      {/* Reset: the tab that is open, or everything */}
      <div
        className={cn('scrim', resetOpen && 'on')}
        style={{ zIndex: 35 }}
        aria-hidden="true"
        onClick={closeReset}
      />
      <section
        ref={resetRef}
        className={cn('sheet default-look cz-pick', resetOpen && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cz-reset-title"
        aria-hidden={!resetOpen}
        inert={!resetOpen}
        tabIndex={-1}
        data-slot="reset-sheet"
        onKeyDown={(e) => trapTab(e, resetRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-pad">
          <div className="sheet-nav">
            <span />
            <h2 id="cz-reset-title">Reset</h2>
            <span />
          </div>

          <div className="src-list">
            <button
              type="button"
              className="src-row"
              disabled={sectionChanges === 0}
              onClick={() => handleReset(withoutSection(draft, tab), section.label)}
            >
              <span className="src-ic">
                <Icon name={section.icon} />
              </span>
              <span className="src-tx">
                <b>Reset {section.label}</b>
                <span>{section.covers}</span>
              </span>
              <span className="cz-count">{changeCount(sectionChanges)}</span>
            </button>

            {pickedChanges > 0 && (
              <button
                type="button"
                className="src-row"
                onClick={() => handleReset({ ...draft, own: undefined }, 'What you picked on the page')}
              >
                <span className="src-ic">
                  <Icon name="pick" />
                </span>
                <span className="src-tx">
                  <b>Reset Picked Parts</b>
                  <span>Everything changed with Pick on page</span>
                </span>
                <span className="cz-count">{changeCount(pickedChanges)}</span>
              </button>
            )}

            <button
              type="button"
              className="src-row"
              disabled={allChanges === 0}
              onClick={() => handleReset({}, 'Everything')}
            >
              <span className="src-ic">
                <Icon name="replay" />
              </span>
              <span className="src-tx">
                <b>Reset All</b>
                <span>Colours, layout, text, menu, chat and picked parts</span>
              </span>
              <span className="cz-count">{changeCount(allChanges)}</span>
            </button>
          </div>

          <button type="button" className="src-cancel" onClick={closeReset}>
            Cancel
          </button>
        </div>
      </section>

      <FontSheet
        open={fontFor !== null}
        isDesktop={isDesktop}
        title={fontFor === 'names' ? 'Font for names' : 'Font'}
        font={(fontFor === 'names' && draft.looks?.names?.font) || font}
        bold={!!draft.boldText}
        onPick={(id) => (fontFor === 'names' ? setNamesFont(id) : update({ font: id }))}
        onClear={fontFor === 'names' && draft.looks?.names?.font ? () => setNamesFont(undefined) : undefined}
        onClose={closeFonts}
      />

      {open && isPicking && (
        <PickLayer
          page={page}
          missing={missingPages}
          startsAt={picksFirst}
          isAway={isGenerating}
          onGo={onGo}
          onCancel={() => onPicking(false)}
          isDesktop={isDesktop}
          draft={draft}
          canSave={!isSameTheme(draft, saved)}
          kept={kept}
          looks={looks}
          steps={steps}
          character={character}
          silhouette={silhouette}
          visit={visit}
          dropPlace={dropPlace}
          onChange={(change) => onChange((now) => cleanTheme(change(now)))}
          onChangeLooks={onChangeLooks}
          onGenerateBackground={onGenerateBackground}
          onCompare={onCompare}
          onSave={onSave}
        />
      )}
    </>
  );
}
