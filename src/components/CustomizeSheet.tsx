import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { HideableMenuItem, TabId, Theme, ThemeFont } from '../types';
import { GemIcon, Icon } from './Icons';
import { MENU_ITEMS } from './Sidebar';
import { COST } from '../data/seed';
import { cn } from '../lib/cn';
import { describeStyle, type CurrentSizes } from '../lib/describeStyle';
import {
  cleanTheme,
  fadedTextOn,
  getMenuOrder,
  HIDEABLE,
  isMenuItemHidden,
  resolveColors,
  SIZE_RANGE,
  type ColorKey,
  type SizeKey,
} from '../lib/theme';

interface CustomizeSheetProps {
  open: boolean;
  isDesktop: boolean;
  gems: number;
  /** The look being worn right now: edits show behind the dialog as they are made. */
  draft: Theme;
  onChange: (theme: Theme) => void;
  onCancel: () => void;
  onSave: () => void;
  /** Pays for a described style and keeps it. */
  onApply: (theme: Theme) => void;
  onNeedGems: () => void;
}

type Tab = 'colours' | 'layout' | 'text' | 'menu';

const TABS: { id: Tab; label: string }[] = [
  { id: 'colours', label: 'Colours' },
  { id: 'layout', label: 'Layout' },
  { id: 'text', label: 'Text' },
  { id: 'menu', label: 'Menu' },
];

const COLOR_ROWS: { key: ColorKey; label: string }[] = [
  { key: 'background', label: 'Background' },
  { key: 'menu', label: 'Menu' },
  { key: 'cards', label: 'Cards' },
  { key: 'text', label: 'Text' },
  { key: 'buttons', label: 'Buttons' },
];

const FONTS: { id: ThemeFont; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'onest', label: 'Modern' },
  { id: 'serif', label: 'Serif' },
  { id: 'mono', label: 'Mono' },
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

function listParts(parts: string[]): string {
  if (parts.length < 2) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

export function CustomizeSheet({
  open,
  isDesktop,
  gems,
  draft,
  onChange,
  onCancel,
  onSave,
  onApply,
  onNeedGems,
}: CustomizeSheetProps) {
  const [tab, setTab] = useState<Tab>('layout');
  const [text, setText] = useState('');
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
  const sheetRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const applyTimer = useRef<number | null>(null);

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
    // The sheet is hidden until its opening transition has started.
    let frame = requestAnimationFrame(function takeFocus() {
      const sheet = sheetRef.current;
      if (!sheet) return;
      sheet.focus({ preventScroll: true });
      if (document.activeElement !== sheet) frame = requestAnimationFrame(takeFocus);
    });
    return () => {
      cancelAnimationFrame(frame);
      if (applyTimer.current) window.clearTimeout(applyTimer.current);
      applyTimer.current = null;
      setBusy(false);
      setText('');
      setNote(null);
      if (openerRef.current?.isConnected) openerRef.current.focus({ preventScroll: true });
    };
  }, [open]);

  const sizes = Object.fromEntries(
    (Object.keys(measured) as SizeKey[]).map((k) => [k, draft[k] ?? measured[k]]),
  ) as CurrentSizes;
  const colors = resolveColors(draft);
  const faded = fadedTextOn(draft);

  const update = (patch: Partial<Theme>) => {
    setNote(null);
    onChange(cleanTheme({ ...draft, ...patch }));
  };

  const handleApply = () => {
    if (busy) return;
    if (!text.trim()) {
      sheetRef.current?.querySelector('textarea')?.focus();
      return;
    }
    const result = describeStyle(text, draft, sizes);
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
      setNote({ text: 'Back to the original look. Press Save to keep it. No gems used.' });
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
      setNote({ text: `Changed ${listParts(result.parts)}.` });
      onApply(result.theme);
    }, 520);
  };

  // Keep Tab inside the dialog while it is open.
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !sheetRef.current) return;
    const stops = [
      ...sheetRef.current.querySelectorAll<HTMLElement>('button, input, textarea'),
    ].filter((el) => !el.matches(':disabled, [tabindex="-1"]'));
    const first = stops[0];
    const last = stops[stops.length - 1];
    const at = document.activeElement;
    if (e.shiftKey && (at === first || at === sheetRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && at === last) {
      e.preventDefault();
      first.focus();
    }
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
          // The thumb is 20px wide, so its middle runs from 10px to width - 10px.
          style={{ '--at': `calc(10px + (100% - 20px) * ${at})` } as React.CSSProperties}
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
        inert={!open}
        tabIndex={-1}
        data-slot="customize-sheet"
        onKeyDown={handleKeyDown}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="cz-head">
          <button type="button" className="nav-btn" onClick={onCancel}>
            Cancel
          </button>
          <h2 id="cz-title">Customize Anything</h2>
          <button type="button" className="nav-btn" onClick={() => {
            setNote(null);
            onChange({});
          }}>
            Reset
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
                  setNote(null);
                }}
              />
              <div role="status">
                {note && <p className={cn('cz-note', note.bad && 'bad')}>{note.text}</p>}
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
                        <label className="cz-name" htmlFor={`cz-${key}`}>
                          {label}
                        </label>
                        {key === 'text' && faded.length > 0 && (
                          <p className="cz-hint">
                            Too faint on {listParts(faded.map((k) => PLACE_NAMES[k] ?? k))}, so black
                            or white shows there.
                          </p>
                        )}
                      </div>
                      <div className="cz-color">
                        <span className="cz-value">{colors[key].slice(1).toUpperCase()}</span>
                        <input
                          id={`cz-${key}`}
                          type="color"
                          className="cz-swatch"
                          value={colors[key]}
                          onChange={(e) => update({ [key]: e.target.value })}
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
                  {choice('Font', FONTS, draft.font ?? 'system', (font) =>
                    update({ font: font === 'system' ? undefined : font }),
                  )}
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

            <div className="cz-save">
              <button type="button" className="btn-primary cz-btn" onClick={onSave}>
                Save
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
