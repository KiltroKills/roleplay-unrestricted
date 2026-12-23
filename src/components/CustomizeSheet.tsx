import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { HideableMenuItem, TabId, Theme } from '../types';
import { GemIcon, Icon } from './Icons';
import { FontSheet } from './FontSheet';
import { PictureStrip, type Picture } from './PictureStrip';
import { MENU_ITEMS } from './Sidebar';
import { DEFAULT_FONT, fontStack, getFont } from '../data/fonts';
import { COST } from '../data/seed';
import { cn } from '../lib/cn';
import { describeStyle, type CurrentSizes } from '../lib/describeStyle';
import { focusWhenShown, trapTab, useSheetOnTop } from '../lib/dialog';
import { nextId } from '../lib/id';
import { readPhoto, readPixels } from '../lib/photo';
import { colorsFromPixels } from '../lib/pictureColors';
import {
  cleanTheme,
  countChanges,
  fadedTextOn,
  getMenuOrder,
  HIDEABLE,
  isMenuItemHidden,
  isSameTheme,
  resolveColors,
  SIZE_RANGE,
  withoutSection,
  type ColorKey,
  type SizeKey,
  type ThemeSection,
} from '../lib/theme';

interface CustomizeSheetProps {
  open: boolean;
  isDesktop: boolean;
  gems: number;
  /** The look being worn right now: edits show behind the dialog as they are made. */
  draft: Theme;
  /** The look that is kept if the dialog is cancelled. */
  saved: Theme;
  onChange: (theme: Theme) => void;
  onCancel: () => void;
  onSave: () => void;
  /** Pays for a described style and keeps it. */
  onApply: (theme: Theme) => void;
  onNeedGems: () => void;
  /** The background picture sheet is open on top. */
  isChoosingBackground: boolean;
  onChooseBackground: () => void;
}

const TABS: { id: ThemeSection; label: string; icon: string; covers: string }[] = [
  { id: 'colours', label: 'Colours', icon: 'palette', covers: 'Background, menu, cards, text, buttons' },
  { id: 'layout', label: 'Layout', icon: 'layout', covers: 'Tile size, corners, spacing, menu' },
  { id: 'text', label: 'Text', icon: 'type', covers: 'Sizes, font, weight, tile names' },
  { id: 'menu', label: 'Menu', icon: 'menu', covers: 'Order and hidden items' },
];

const COLOR_ROWS: { key: ColorKey; label: string }[] = [
  { key: 'background', label: 'Background' },
  { key: 'menu', label: 'Menu' },
  { key: 'cards', label: 'Cards' },
  { key: 'text', label: 'Text' },
  { key: 'buttons', label: 'Buttons' },
];

const PLACE_NAMES: Partial<Record<ColorKey, string>> = {
  background: 'the background',
  menu: 'the menu',
  cards: 'cards',
};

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
  draft,
  saved,
  onChange,
  onCancel,
  onSave,
  onApply,
  onNeedGems,
  isChoosingBackground,
  onChooseBackground,
}: CustomizeSheetProps) {
  const [tab, setTab] = useState<ThemeSection>('layout');
  const [text, setText] = useState('');
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [measured, setMeasured] = useState<CurrentSizes>({
    tileSize: 230,
    tileCorners: 12,
    tileSpacing: 12,
    menuWidth: 248,
    textSize: 16,
    tileNameSize: 16,
  });
  const [resetOpen, setResetOpen] = useState(false);
  const [fontsOpen, setFontsOpen] = useState(false);
  const fontButtonRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const resetRef = useRef<HTMLElement>(null);
  const resetButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const applyTimer = useRef<number | null>(null);
  const pictureInputRef = useRef<HTMLInputElement>(null);
  const pictureButtonRef = useRef<HTMLButtonElement>(null);
  /** Goes up on closing, so a slow read cannot land in the next visit. */
  const visit = useRef(0);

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
      setFontsOpen(false);
      if (applyTimer.current) window.clearTimeout(applyTimer.current);
      applyTimer.current = null;
      setBusy(false);
      setText('');
      visit.current += 1;
      setPictures([]);
      setNote(null);
      if (openerRef.current?.isConnected) openerRef.current.focus({ preventScroll: true });
    };
  }, [open]);

  const sizes = Object.fromEntries(
    (Object.keys(measured) as SizeKey[]).map((k) => [k, draft[k] ?? measured[k]]),
  ) as CurrentSizes;
  const font = draft.font ?? DEFAULT_FONT;
  const colors = resolveColors(draft);
  const faded = fadedTextOn(draft);

  /** Says what went back, and mentions Save only when there is something to save. */
  const noteReset = (what: string, next: Theme) =>
    setNote({
      text: `${what} reset to the original look.${isSameTheme(next, saved) ? '' : ' Press Save to keep it.'}`,
    });

  const update = (patch: Partial<Theme>) => {
    setNote(null);
    onChange(cleanTheme({ ...draft, ...patch }));
  };

  const handleAddPictures = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    if (files.length === 0) return;
    const thisVisit = visit.current;
    setNote(null);
    let failed = 0;
    // One at a time: a phone can run out of memory opening many photos at once.
    for (const file of files) {
      try {
        const src = await readPhoto(file);
        const pixels = await readPixels(src);
        if (thisVisit !== visit.current) return;
        setPictures((prev) => [...prev, { id: nextId(), src, pixels }]);
      } catch {
        failed += 1;
      }
    }
    if (failed === 0 || thisVisit !== visit.current) return;
    const which = files.length === 1 ? 'That file' : `${failed} of ${files.length} files`;
    setNote({ text: `${which} could not be opened. Try a JPG or PNG.`, bad: true });
  };

  const handleApply = () => {
    if (busy) return;
    if (!text.trim() && pictures.length === 0) {
      sheetRef.current?.querySelector('textarea')?.focus();
      return;
    }
    const result = describeStyle(text, draft, sizes, colorsOf(pictures));
    if (result.kind === 'unknown') {
      setNote({
        text: 'No style found in that. Name a colour, size, font or mood, like "navy background with pink buttons".',
        bad: true,
      });
      return;
    }
    if (result.kind === 'same') {
      setNote({ text: 'The app already looks like that. No gems used.' });
      return;
    }
    if (result.kind === 'reset') {
      onChange({});
      setText('');
      setPictures([]);
      noteReset('Everything', {});
      return;
    }
    if (gems < COST.style) {
      setNote({ text: `You need ${COST.style - gems} more gems to apply this.`, bad: true });
      onNeedGems();
      return;
    }
    setBusy(true);
    setNote(null);
    applyTimer.current = window.setTimeout(() => {
      applyTimer.current = null;
      setBusy(false);
      setText('');
      // A picture still opening when Apply was pressed was not used, so it stays.
      setPictures((prev) => prev.filter((p) => !pictures.includes(p)));
      setNote({ text: `Changed ${listParts(result.parts)}.` });
      onApply(result.theme);
    }, 520);
  };

  const section = TABS.find((t) => t.id === tab) ?? TABS[0];
  const allChanges = countChanges(draft);
  const sectionChanges = countChanges(draft, tab);

  const closeReset = () => {
    setResetOpen(false);
    resetButtonRef.current?.focus({ preventScroll: true });
  };
  useSheetOnTop(resetOpen, resetRef, closeReset);
  const closeFonts = () => {
    setFontsOpen(false);
    fontButtonRef.current?.focus({ preventScroll: true });
  };
  const handleReset = (next: Theme, what: string) => {
    onChange(cleanTheme(next));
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

  const slider = (key: SizeKey, label: string, range = SIZE_RANGE[key]) => {
    const value = Math.min(range.max, Math.max(range.min, sizes[key]));
    const at = (value - range.min) / (range.max - range.min);
    return (
      <div className="cz-row" key={key}>
        <div className="cz-line">
          <label className="cz-name" htmlFor={`cz-${key}`}>
            {label}
          </label>
          <span className="cz-value">{value}</span>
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

  const order = getMenuOrder(draft);
  const moveItem = (id: TabId, by: number) => {
    const next = order.filter((x) => x !== id);
    next.splice(order.indexOf(id) + by, 0, id);
    update({ menuOrder: next });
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
        className={cn('scrim', open && 'on')}
        style={{ zIndex: 33 }}
        aria-hidden="true"
        onClick={onCancel}
      />
      <section
        ref={sheetRef}
        className={cn('sheet page cz default-look', open && 'open')}
        style={{ zIndex: 34 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cz-title"
        aria-hidden={!open}
        inert={!open || isChoosingBackground}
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
          <span />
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
                  setNote(null);
                }}
              />
              <div role="status">
                {note && <p className={cn('cz-note', note.bad && 'bad')}>{note.text}</p>}
              </div>
              <div className="cz-well-foot">
                {pictures.length > 0 && (
                  <PictureStrip
                    pictures={pictures}
                    disabled={busy}
                    onRemove={(id) => {
                      setPictures((prev) => prev.filter((p) => p.id !== id));
                      setNote(null);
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
                  Add image
                </button>
                <input
                  ref={pictureInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  aria-label="Upload images to take colours from"
                  tabIndex={-1}
                  onChange={handleAddPictures}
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
              {tab === 'colours' &&
                COLOR_ROWS.map(({ key, label }) => (
                  <div className="cz-row beside" key={key}>
                    <div className="cz-line">
                      <div>
                        <div className="cz-label">
                          <label className="cz-name" htmlFor={`cz-${key}`}>
                            {label}
                          </label>
                          <button
                            type="button"
                            className="cz-undo"
                            aria-label={`Reset ${label.toLowerCase()} colour`}
                            title={`Reset ${label.toLowerCase()} colour`}
                            disabled={
                              draft[key] === undefined && !(key === 'background' && draft.backgroundImage)
                            }
                            onClick={() => {
                              update(
                                key === 'background'
                                  ? { background: undefined, backgroundImage: undefined }
                                  : { [key]: undefined },
                              );
                              // This button turns off now, so focus stays in the row.
                              document.getElementById(`cz-${key}`)?.focus();
                            }}
                          >
                            <Icon name="replay" />
                          </button>
                        </div>
                        {key === 'text' && faded.length > 0 && (
                          <p className="cz-hint">
                            Too faint on {listParts(faded.map((k) => PLACE_NAMES[k] ?? k))}, so black
                            or white shows there.
                          </p>
                        )}
                      </div>
                      <div className="cz-color">
                        {key === 'background' && (
                          <button
                            type="button"
                            className="cz-wall"
                            aria-label={
                              draft.backgroundImage
                                ? 'Change the background picture'
                                : 'Use a picture as the background'
                            }
                            title={draft.backgroundImage ? 'Change picture' : 'Use a picture'}
                            aria-haspopup="dialog"
                            onClick={onChooseBackground}
                          >
                            {draft.backgroundImage ? (
                              <img src={draft.backgroundImage} alt="" />
                            ) : (
                              <Icon name="image" />
                            )}
                          </button>
                        )}
                        <span className="cz-value">
                          {key === 'background' && draft.backgroundImage
                            ? 'Picture'
                            : colors[key].slice(1).toUpperCase()}
                        </span>
                        <input
                          id={`cz-${key}`}
                          type="color"
                          className="cz-swatch"
                          value={colors[key]}
                          onChange={(e) =>
                            update(
                              // A colour takes the place of a picture.
                              key === 'background'
                                ? { background: e.target.value, backgroundImage: undefined }
                                : { [key]: e.target.value },
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}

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
                        ref={fontButtonRef}
                        type="button"
                        className="cz-font-btn"
                        aria-haspopup="dialog"
                        aria-label={`Font: ${getFont(font).label}`}
                        onClick={() => setFontsOpen(true)}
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
                <>
                  {order.map((id, i) => {
                    const { label, icon } = MENU_ITEMS[id];
                    const hideable = HIDEABLE.find((h) => h === id);
                    return (
                      <div className="cz-item" key={id}>
                        <Icon name={icon} />
                        <span className="cz-name">{label}</span>
                        <button
                          type="button"
                          className="cz-move up"
                          aria-label={`Move ${label} up`}
                          disabled={i === 0}
                          onClick={() => moveItem(id, -1)}
                        >
                          <Icon name="chev" />
                        </button>
                        <button
                          type="button"
                          className="cz-move"
                          aria-label={`Move ${label} down`}
                          disabled={i === order.length - 1}
                          onClick={() => moveItem(id, 1)}
                        >
                          <Icon name="chev" />
                        </button>
                        {hideable ? (
                          menuSwitch(hideable, label)
                        ) : (
                          <span className="cz-always">Always</span>
                        )}
                      </div>
                    );
                  })}
                  <div className="cz-item">
                    <Icon name="search" />
                    <span className="cz-name">Search chats</span>
                    {menuSwitch('search', 'Search chats')}
                  </div>
                </>
              )}
            </div>

            <div className="cz-foot">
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
                <span>Colours, layout, text and menu</span>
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
        open={fontsOpen}
        isDesktop={isDesktop}
        font={font}
        bold={!!draft.boldText}
        onPick={(id) => update({ font: id })}
        onClose={closeFonts}
      />
    </>
  );
}
