import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { Character, ChatBit, OwnLook, SavedLook, SilhouetteId, Theme } from '../types';
import { ColourRows, type DropPlace } from './ColourRows';
import { Icon } from './Icons';
import { Segments, Slider } from './LookControls';
import { LooksStrip } from './LooksStrip';
import { OwnControls, Section } from './OwnControls';
import { cn } from '../lib/cn';
import { NOT_LIVE, readLive, type Live } from '../lib/live';
import {
  canBeTall,
  canHide,
  countOwn,
  lookOfScope,
  moveScope,
  ownKey,
  pasteLook,
  pieceElement,
  usesUpload,
  withOwn,
  withoutOwn,
  withoutUpload,
  type PartState,
  type Scope,
} from '../lib/own';
import { PARTS, PLACES, type Part, type Piece } from '../lib/parts';
import { DEFAULT_MENU_ORDER, getMenuOrder, SIZE_RANGE } from '../lib/theme';

/** What is being changed: a part, which one of it was pointed at, and how far the changes go. */
export interface Picked {
  part: Part;
  element: Element | null;
  own?: string;
  /** The page of Home it is on. */
  page?: string;
  piece?: Piece;
  state: PartState;
  scope: Scope;
}

const STATES: { id: PartState; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'open', label: 'Open' },
  { id: 'hover', label: 'Pointed at' },
  { id: 'pressed', label: 'Pressed' },
];

/** Parts of a chat that already have a switch of their own under Customize. */
const CHAT_BITS: Record<string, ChatBit | undefined> = { face: 'faces', 'edit-chat': 'edit' };

const changes = (n: number) => (n === 1 ? '1 change' : `${n} changes`);

export interface Steps {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
}

interface PickPanelProps {
  picked: Picked | null;
  isDesktop: boolean;
  draft: Theme;
  canSave: boolean;
  /** Every look that is saved. Their images and videos cannot be deleted. */
  kept: Theme[];
  looks: SavedLook[];
  steps: Steps;
  character?: Character;
  silhouette: SilhouetteId;
  visit: RefObject<number>;
  dropPlace: DropPlace;
  onChange: (update: (now: Theme) => Theme) => void;
  onChangeLooks: (update: (looks: SavedLook[]) => SavedLook[]) => void;
  onPicked: (picked: Picked | null) => void;
  onOpen: (part: Part) => void;
  /** Outlines a part, or the ones a scope goes for, while the pointer is on its name. */
  onPoint: (part: Part | null) => void;
  onPointScope: (scope: Scope | null) => void;
  onGenerateBackground: (kind: 'image' | 'video') => void;
  onCompare: (isComparing: boolean) => void;
  onSave: () => void;
}

/** Beside the page: a list of everything on it, or the options of the part that is picked. */
export function PickPanel(props: PickPanelProps) {
  const { picked, steps, canSave, onCompare, onSave } = props;
  return (
    <aside className="pp default-look cz" aria-label={picked ? picked.part.name : 'Everything'} data-slot="pick-panel">
      {picked ? <PartOptions key={picked.part.id} {...props} picked={picked} /> : <Everything {...props} />}
      <div className="pp-foot">
        <button type="button" className="pp-button" aria-label="Undo" title="Undo" disabled={!steps.canUndo} onClick={steps.undo}>
          <Icon name="undo" />
        </button>
        <button type="button" className="pp-button redo" aria-label="Redo" title="Redo" disabled={!steps.canRedo} onClick={steps.redo}>
          <Icon name="undo" />
        </button>
        <CompareButton isOff={!canSave} onCompare={onCompare} />
        <button type="button" className="btn-primary" disabled={!canSave} onClick={onSave}>
          Save
        </button>
      </div>
    </aside>
  );
}

/** Shows the saved look for as long as it is held, by finger, mouse or key. */
function CompareButton({ isOff, onCompare }: { isOff: boolean; onCompare: (isComparing: boolean) => void }) {
  const end = () => onCompare(false);
  const isKey = (key: string) => key === ' ' || key === 'Enter';
  return (
    <button
      type="button"
      className="pp-button"
      disabled={isOff}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onCompare(true);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!isKey(e.key)) return;
        e.preventDefault();
        onCompare(true);
      }}
      onKeyUp={(e) => isKey(e.key) && end()}
      onBlur={end}
    >
      Hold to compare
    </button>
  );
}

/* ---------- The list ---------- */

function Everything({ isDesktop, draft, looks, onChange, onChangeLooks, onOpen, onPoint }: PickPanelProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const isShown = (part: Part) =>
    part.only !== (isDesktop ? 'phone' : 'desktop') &&
    (!q || [part.name, ...part.pieces.map((p) => p.label)].join(' ').toLowerCase().includes(q));
  const places = PLACES.map((place) => ({ place, parts: PARTS.filter((p) => p.place === place && isShown(p)) })).filter(
    ({ parts }) => parts.length > 0,
  );
  return (
    <>
      <div className="pp-head">
        <span />
        <h2>Everything</h2>
        <span />
      </div>
      <div className="pp-body">
        <label className="dr-search pp-find">
          <Icon name="search" />
          <span className="sr-only">Find anything</span>
          <input
            type="search"
            className="dr-search-input"
            placeholder="Find anything"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {!q && <LooksStrip draft={draft} looks={looks} onWear={(look) => onChange(() => look)} onChangeLooks={onChangeLooks} />}
        {places.map(({ place, parts }) => (
          <section key={place} className="pp-list" aria-label={place}>
            <h3>{place}</h3>
            {parts.map((part) => {
              const count = countOwn(draft, part.id);
              return (
                <button
                  key={part.id}
                  type="button"
                  className="pp-row"
                  onClick={() => onOpen(part)}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && onPoint(part)}
                  onPointerLeave={() => onPoint(null)}
                >
                  <span>{part.name}</span>
                  {count > 0 && <em>{changes(count)}</em>}
                  <Icon name="chev" />
                </button>
              );
            })}
          </section>
        ))}
        {places.length === 0 && (
          <div className="pp-none">
            <p>Nothing has that name.</p>
            <button type="button" className="pp-button" onClick={() => setQuery('')}>
              Show everything
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/* ---------- One part ---------- */

/** The words of an element itself, or the hint in a box to type in. */
function wordsOf(element: Element | null): string {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) return element.placeholder;
  return element?.textContent?.trim() ?? '';
}

/** What was copied from one part, to put on another. Kept while the page is open. */
let copied: Record<string, OwnLook> | null = null;

function PartOptions(props: PickPanelProps & { picked: Picked }) {
  const { picked, draft, kept, visit, dropPlace, onChange, onPicked, onPointScope } = props;
  const { part, element, own, page, state, scope } = picked;
  const piece = picked.piece ?? part.pieces[0];
  const bodyRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<Live>(NOT_LIVE);
  const [words, setWords] = useState('');
  const [iconName, setIconName] = useState('');
  const [, setCopies] = useState(0);

  const one: Scope | undefined = part.one && own ? `one:${own}` : undefined;
  const place = { part: part.id, piece: piece?.id ?? '', state };
  const look = draft.own?.[ownKey({ ...place, scope })] ?? {};
  const plain = draft.own?.[ownKey({ ...place, scope, state: 'normal' })] ?? {};
  /** Words and icons belong to one of several, so they are kept with that one. */
  const single = { ...place, state: 'normal' as const, scope: one ?? ('all' as const) };
  const singleLook = draft.own?.[ownKey(single)] ?? {};

  useLayoutEffect(() => {
    const at = piece ? pieceElement(part, piece, element) : null;
    setLive(readLive(at, piece?.inside.includes('::') ? '::placeholder' : undefined));
    setWords(wordsOf(at));
    setIconName(at?.querySelector('use')?.getAttribute('href')?.slice(3) ?? '');
  }, [draft, element, part, piece, scope, state]);

  // Another piece starts from its first option.
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [piece?.id]);

  const go = (patch: Partial<Picked>) => onPicked({ ...picked, ...patch });

  const scopes: { id: Scope; label: string }[] = [
    ...(one ? [{ id: one, label: 'Only this one' }] : []),
    ...(part.isOnPages && page ? [{ id: `page:${page}` as Scope, label: `All ${part.name.toLowerCase()} in page` }] : []),
    { id: 'all', label: part.one ? `All ${part.name.toLowerCase()}` : 'Only this' },
    ...(part.likes ?? []).map(({ label }, i) => ({ id: `like${i}` as Scope, label })),
  ];
  const states = STATES.filter(({ id }) => {
    if (id === 'open') return !!part.open;
    // Nothing can be pointed at with a finger.
    if (id === 'hover' && !window.matchMedia('(hover: hover)').matches) return false;
    return id === 'normal' || !!part.isPressed;
  });

  const hasChanges = part.row
    ? !!draft[part.row] || !!draft.looks?.[part.row] || (part.row === 'background' && !!draft.backgroundImage)
    : countOwn(draft, part.id) > 0;
  const reset = () => {
    const { row } = part;
    onChange((now) => {
      if (!row) return withoutOwn(now, part.id);
      const looks = { ...now.looks, [row]: undefined };
      return { ...now, [row]: undefined, looks, ...(row === 'background' && { backgroundImage: undefined }) };
    });
  };

  return (
    <>
      <div className="pp-head">
        <button type="button" className="pp-back" aria-label="Everything" title="Everything" onClick={() => onPicked(null)}>
          <Icon name="chev" />
        </button>
        <h2>{part.name}</h2>
        <button
          type="button"
          className="cz-undo"
          aria-label={`Reset ${part.name.toLowerCase()}`}
          title={`Reset ${part.name.toLowerCase()}`}
          disabled={!hasChanges}
          onClick={reset}
        >
          <Icon name="replay" />
        </button>
      </div>

      {part.pieces.length > 1 && (
        <div className="pp-pieces" role="group" aria-label="Which piece">
          {part.pieces.map((p) => (
            <button
              key={p.id}
              type="button"
              className={cn('cz-tab', p === piece && 'on')}
              aria-pressed={p === piece}
              onClick={() => go({ piece: p, state: 'normal' })}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      <div ref={bodyRef} className="pp-body">
        {part.row || !piece ? (
          <RowOptions {...props} part={part} />
        ) : (
          <>
            {scopes.length > 1 && (
              <Section title="Change">
                <div className="pp-scopes" onPointerLeave={() => onPointScope(null)}>
                  <Segments
                    label="Change"
                    options={scopes.map(({ id, label }) => ({
                      id,
                      label: <span onPointerEnter={(e) => e.pointerType === 'mouse' && onPointScope(id)}>{label}</span>,
                    }))}
                    value={scope}
                    onPick={(id) => {
                      // What was picked so far goes along to the new choice.
                      onChange((now) => moveScope(now, part.id, scope, id as Scope));
                      onPointScope(null);
                      go({ scope: id as Scope });
                    }}
                  />
                </div>
              </Section>
            )}
            {states.length > 1 && (
              <Section title="When it is">
                <Segments label="When it is" options={states} value={state} onPick={(id) => go({ state: id as PartState })} />
              </Section>
            )}
            <OwnControls
              key={ownKey({ ...place, scope })}
              part={part}
              piece={piece}
              look={look}
              shown={state === 'normal' ? look : { ...plain, ...look }}
              live={live}
              isNormal={state === 'normal'}
              canBeTall={canBeTall(part, scope)}
              words={piece.says && (one || !part.one) ? words : undefined}
              says={singleLook.says}
              iconName={piece.swaps && (one || !part.one) ? iconName : undefined}
              icon={singleLook.icon}
              onChange={(patch) => onChange((now) => withOwn(now, { ...place, scope }, patch))}
              onChangeOne={(patch) => onChange((now) => withOwn(now, single, patch))}
              visit={visit}
              dropPlace={dropPlace}
              isKept={(id) => kept.some((l) => usesUpload(l, id))}
              onForget={(id) => onChange((now) => ({ ...now, ...withoutUpload(now, id) }))}
            />
            {state === 'normal' && <OnThePage {...props} part={part} piece={piece} scope={scope} own={own} look={look} />}
            <div className="pp-copy">
              <button
                type="button"
                className="pp-button"
                disabled={Object.keys(lookOfScope(draft, part.id, scope)).length === 0}
                onClick={() => {
                  copied = lookOfScope(draft, part.id, scope);
                  setCopies((n) => n + 1);
                }}
              >
                <Icon name="copy" />
                Copy look
              </button>
              <button
                type="button"
                className="pp-button"
                disabled={!copied}
                onClick={() => copied && onChange((now) => pasteLook(now, part, scope, copied ?? {}))}
              >
                Paste look
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

/** The menu and the page have a row under Customize that is all about them, so that is what they show here. */
function RowOptions({
  part,
  draft,
  kept,
  character,
  silhouette,
  visit,
  dropPlace,
  onChange,
  onGenerateBackground,
}: PickPanelProps & { part: Part }) {
  if (!part.row) return null;
  const width = draft.menuWidth ?? document.querySelector<HTMLElement>('.sidebar')?.offsetWidth ?? SIZE_RANGE.menuWidth.min;
  return (
    <>
      <div className="pp-colours">
        <ColourRows
          only={part.row}
          ids="pp"
          draft={draft}
          kept={kept}
          character={character}
          silhouette={silhouette}
          visit={visit}
          dropPlace={dropPlace}
          openPart={part.row}
          onUpdate={(change) => onChange((now) => ({ ...now, ...change(now) }))}
          onGenerateBackground={onGenerateBackground}
        />
      </div>
      {part.row === 'menu' && (
        <Section title="Size" isChanged={draft.menuWidth !== undefined} onReset={() => onChange((now) => ({ ...now, menuWidth: undefined }))}>
          <Slider
            id="pp-menu-width"
            label="Width"
            {...SIZE_RANGE.menuWidth}
            value={Math.min(SIZE_RANGE.menuWidth.max, Math.max(SIZE_RANGE.menuWidth.min, width))}
            onChange={(menuWidth) => onChange((now) => ({ ...now, menuWidth }))}
          />
          <Segments
            label="Menu side"
            options={[
              { id: 'left', label: 'Left' },
              { id: 'right', label: 'Right' },
            ]}
            value={draft.menuSide ?? 'left'}
            onPick={(side) => onChange((now) => ({ ...now, menuSide: side === 'right' ? 'right' : undefined }))}
          />
        </Section>
      )}
    </>
  );
}

const CUSTOMIZE = { part: 'customize', scope: 'all', piece: 'box', state: 'normal' } as const;
const isCustomizeFirst = (theme: Theme) => theme.own?.[ownKey(CUSTOMIZE)]?.order === -1;

/** Whether it shows at all, and where it stands among its neighbours. */
function OnThePage({
  part,
  piece,
  scope,
  own,
  look,
  draft,
  onChange,
}: PickPanelProps & { part: Part; piece: Piece; scope: Scope; own?: string; look: OwnLook }) {
  const isMain = piece === part.pieces[0];
  // The menu's own list of rows says which show, and in what order.
  const id = part.id === 'menu-search' ? 'search' : own;
  const menuItem = isMain && (part.id === 'menu-search' || (part.id === 'rows' && scope.startsWith('one:'))) ? DEFAULT_MENU_ORDER.find((i) => i === id) : undefined;
  const chatBit = isMain ? CHAT_BITS[part.id] : undefined;
  const hasSwitch = !!menuItem || canHide(part, piece, scope);

  const { hiddenMenu = [], hiddenChat = [] } = draft;
  const isShown = menuItem ? !hiddenMenu.includes(menuItem) : chatBit ? !hiddenChat.includes(chatBit) : !look.hide;
  const toggle = () =>
    onChange((now) => {
      const flip = <T,>(list: T[] = [], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
      if (menuItem) return { ...now, hiddenMenu: flip(now.hiddenMenu, menuItem) };
      if (chatBit) return { ...now, hiddenChat: flip(now.hiddenChat, chatBit) };
      return withOwn(now, { part: part.id, scope, piece: piece.id, state: 'normal' }, { hide: look.hide ? undefined : true });
    });

  const order = getMenuOrder(draft);
  const at = menuItem ? order.indexOf(menuItem) : -1;
  // Create and Customize only have each other to change places with.
  const isButton = isMain && part.id !== 'rows' && !!part.moves;
  const isFirst = menuItem ? at === 0 : isCustomizeFirst(draft) === (part.id === 'customize');
  const isLast = menuItem ? at === order.length - 1 : !isFirst;
  const move = (by: -1 | 1) =>
    onChange((now) => {
      if (!menuItem) return withOwn(now, CUSTOMIZE, { order: isCustomizeFirst(now) ? undefined : -1 });
      const next = [...getMenuOrder(now)];
      next.splice(at + by, 0, ...next.splice(at, 1));
      return { ...now, menuOrder: next };
    });
  const canMove = !!menuItem || isButton;
  if (!hasSwitch && !canMove) return null;

  const line = (label: string, control: ReactNode) => (
    <div className="lk-line">
      <span className="cz-name">{label}</span>
      {control}
    </div>
  );
  return (
    <Section title="On the page">
      {hasSwitch &&
        line(
          'Show',
          <button type="button" role="switch" className="cz-switch" aria-checked={isShown} aria-label="Show" onClick={toggle}>
            <span className={cn('tg', isShown && 'on')} aria-hidden="true" />
          </button>,
        )}
      {canMove &&
        line(
          'Order',
          <div className="pp-order">
            <button type="button" className="lk-tool up" aria-label="Move up" disabled={isFirst} onClick={() => move(-1)}>
              <Icon name="chev" />
            </button>
            <button type="button" className="lk-tool" aria-label="Move down" disabled={isLast} onClick={() => move(1)}>
              <Icon name="chev" />
            </button>
          </div>,
        )}
    </Section>
  );
}
