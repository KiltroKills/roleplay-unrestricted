import { useContext, useEffect, useRef, useState } from 'react';
import { LookContext } from './Covers';
import { PickPanel, type Picked } from './PickPanel';
import { cn } from '../lib/cn';
import { emptiesSearch, trapTab } from '../lib/dialog';
import { elementsOf, firstScope, type Scope } from '../lib/own';
import { piecesWhere, previewCss } from '../lib/ownStyles';
import { insideOf, nameOfSpot, spotAt, type Part, type PickPage, type Spot } from '../lib/parts';

const PAGES: { id: PickPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'menu', label: 'Menu' },
  { id: 'chat', label: 'Chats' },
  { id: 'conversation', label: 'A chat' },
  { id: 'profile', label: 'Profile' },
  { id: 'shop', label: 'Shop' },
  { id: 'settings', label: 'Settings' },
  { id: 'new-chat', label: 'New chat' },
  { id: 'edit-chat', label: 'Edit chat' },
  { id: 'new-character', label: 'New character' },
  { id: 'get-gems', label: 'Get gems' },
];

const SCROLLS = '.sidebar, .home-scroll, .tab-layer, .msgs, .form-body, .ec-body, .cf, .sheet-pad';
/** Most outlines drawn at once. */
const MOST_BOXES = 60;

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

type PanelProps = Omit<Parameters<typeof PickPanel>[0], 'picked' | 'onPicked' | 'onOpen' | 'onPoint' | 'onPointScope'>;

interface PickLayerProps extends PanelProps {
  page: PickPage;
  /** Without these: a chat while there is none, or the menu while it is always in view. */
  missing: PickPage[];
  /** The part that is open from the start, when it was asked for by a right click. */
  startsAt?: Part;
  /** Generate is open, and takes its place for that long. */
  isAway: boolean;
  onGo: (page: PickPage) => void;
  onCancel: () => void;
}

/**
 * Whether nothing lies on top of it, since a page stays there under a chat or a
 * window. What is over it inside the same part does not count.
 */
function isInFront(part: Part, element: Element, { left, top, width, height } = toBox(element)): boolean {
  const whole = element.closest(part.where) ?? element;
  const hit = document
    .elementsFromPoint(left + width / 2, top + height / 2)
    .find((el) => !el.closest('.pick'));
  return !hit || whole.contains(hit) || hit.contains(whole);
}

/** All of a part, before the page says where it is. */
const fromList = (part: Part): Picked => ({ part, piece: part.pieces[0], element: null, state: 'normal', scope: 'all' });

/** Which one of several it is, and the page of Home it is on. */
const idsOf = (element: Element) => ({
  own: element.getAttribute('data-own') ?? undefined,
  page: element.getAttribute('data-page') ?? undefined,
});

const toBox = (element: Element): Box => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left, top, width, height };
};

/** Where these elements are, followed while the page scrolls and changes under them. */
function useBoxes(part: Part | undefined, find: () => Element[]): Box[] {
  const [boxes, setBoxes] = useState<Box[]>([]);
  const latest = useRef({ part, find });
  latest.current = { part, find };
  useEffect(() => {
    let frame = requestAnimationFrame(function follow() {
      const next: Box[] = [];
      const now = latest.current;
      for (const element of now.part ? now.find() : []) {
        const box = toBox(element);
        const isOnScreen = box.width > 0 && box.top < window.innerHeight && box.top + box.height > 0;
        const isSeen = isOnScreen && getComputedStyle(element).visibility !== 'hidden';
        if (now.part && isSeen && isInFront(now.part, element, box)) next.push(box);
        if (next.length === MOST_BOXES) break;
      }
      setBoxes((shown) => (JSON.stringify(shown) === JSON.stringify(next) ? shown : next));
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return boxes;
}

/** Every element a choice goes for: the piece itself, wherever that scope reaches. */
function elementsFor({ part, piece = part.pieces[0], scope }: Picked): Element[] {
  if (!piece) return elementsOf(part);
  const [where] = piecesWhere(part, piece, scope);
  return [...document.querySelectorAll(where.replace('::placeholder', ''))].filter((el) => !el.closest('.default-look'));
}

/** Brings a part into view: on a phone to the half the panel leaves free. */
function bringIntoView(element: Element, isDocked: boolean) {
  if (isDocked) {
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return;
  }
  const { top, height } = element.getBoundingClientRect();
  const middle = top + height / 2;
  if (middle > window.innerHeight * 0.42 || middle < 0) {
    element.closest(SCROLLS)?.scrollBy({ top: middle - window.innerHeight * 0.24 });
  }
}

/** The panel stands beside the page where there is room, and otherwise takes half of the screen. */
const isDocked = () => window.matchMedia('(min-width: 1100px) and (min-height: 520px)').matches;

/**
 * Lies over the app under Customize. Whatever is pointed at says its name, and
 * a click opens its own options in the panel, with the page still in view.
 */
export function PickLayer({ page, missing, startsAt, isAway, onGo, onCancel, ...panel }: PickLayerProps) {
  const { theme, moves } = useContext(LookContext);
  const [spot, setSpot] = useState<{ name: string; box: Box } | null>(null);
  const [picked, setPicked] = useState<Picked | null>(startsAt ? fromList(startsAt) : null);
  const [pointedScope, setPointedScope] = useState<Scope | null>(null);
  /** The panel is at the top, since the part it is about cannot leave the bottom of the screen. */
  const [isRaised, setIsRaised] = useState(false);
  const layerRef = useRef<HTMLDivElement>(null);
  const escape = useRef(() => {});
  escape.current = () => (picked ? setPicked(null) : onCancel());

  useEffect(() => {
    layerRef.current?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || emptiesSearch(e)) return;
      e.stopPropagation();
      escape.current();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);
  useEffect(() => setSpot(null), [page, picked]);
  // A window that opens takes the focus, which belongs here while things are picked.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const layer = layerRef.current;
      if (layer && !layer.contains(document.activeElement)) layer.focus({ preventScroll: true });
    }, 420);
    return () => window.clearTimeout(timer);
  }, [page]);

  const boxes = useBoxes(picked?.part, () =>
    picked ? elementsFor(pointedScope ? { ...picked, scope: pointedScope, piece: picked.part.pieces[0] } : picked) : [],
  );

  const settle = (element: Element) => {
    bringIntoView(element, isDocked());
    setIsRaised(!isDocked() && !element.closest(SCROLLS) && element.getBoundingClientRect().top > window.innerHeight * 0.48);
  };

  const pick = ({ part, piece, element }: Spot) => {
    const ids = idsOf(element);
    // Another one of the same kind keeps to how far the last choice went.
    let scope = picked?.part === part ? picked.scope : firstScope(theme, part, ids);
    if (scope.startsWith('one:')) scope = ids.own ? `one:${ids.own}` : 'all';
    if (scope.startsWith('page:')) scope = ids.page ? `page:${ids.page}` : 'all';
    setPicked({ part, piece, element, ...ids, state: 'normal', scope });
    settle(element);
  };

  /** Turning to another page leaves a part that is not on it. */
  const turnTo = (next: PickPage) => {
    const from = picked?.part.page;
    const isEverywhere = !from || missing.includes(from);
    if (from && !isEverywhere && from !== next) setPicked(null);
    setIsRaised(false);
    onGo(next);
  };

  /** From the list: the page it is on comes up first. */
  const open = (part: Part) => {
    const isHere = elementsOf(part).some((el) => isInFront(part, el));
    if (part.page && part.page !== page && !missing.includes(part.page) && !isHere) onGo(part.page);
    setIsRaised(false);
    setPicked(fromList(part));
  };

  // One opened from the list is found as soon as its page is there.
  useEffect(() => {
    if (!picked || picked.element?.isConnected) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      const there = elementsOf(picked.part);
      // Further down a window it is out of sight, and has to be scrolled to.
      const element = there.find((el) => isInFront(picked.part, el)) ?? (++tries > 9 ? there[0] : undefined);
      if (!element) return;
      window.clearInterval(timer);
      const ids = idsOf(element);
      setPicked((now) => {
        if (now?.part !== picked.part) return now;
        return { ...now, element, ...ids, scope: now.scope === 'all' ? firstScope(theme, now.part, ids) : now.scope };
      });
      settle(element);
    }, 60);
    return () => window.clearInterval(timer);
  }, [page, picked]);

  const point = (x: number, y: number) => {
    const hit = spotAt(x, y, picked?.element);
    setSpot(hit && { name: nameOfSpot(hit), box: toBox(hit.box) });
    return hit;
  };

  /** What is under the layer still scrolls, by wheel and by finger. */
  const scrollUnder = (x: number, y: number, by: number) => {
    document
      .elementsFromPoint(x, y)
      .map((el) => (el.closest('.pick') ? null : el.closest(SCROLLS)))
      .find(Boolean)
      ?.scrollBy({ top: by });
  };
  const finger = useRef<{ y: number; hasMoved: boolean } | null>(null);

  const preview = picked && previewCss(theme, moves, picked.part, picked.scope, picked.state);

  return (
    <div
      ref={layerRef}
      className={cn('pick', isAway && 'away', isRaised && picked && 'raised')}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Pick on page"
      data-slot="pick-layer"
      inert={isAway}
      onKeyDown={(e) => trapTab(e, layerRef.current)}
    >
      {preview && <style>{preview}</style>}
      <div
        className="pick-catch"
        onPointerDown={(e) => {
          finger.current = e.pointerType === 'mouse' ? null : { y: e.clientY, hasMoved: false };
          if (finger.current) point(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          const held = finger.current;
          if (!held) {
            point(e.clientX, e.clientY);
          } else if (held.hasMoved || Math.abs(held.y - e.clientY) > 8) {
            held.hasMoved = true;
            scrollUnder(e.clientX, e.clientY, held.y - e.clientY);
            held.y = e.clientY;
            setSpot(null);
          }
        }}
        onPointerLeave={() => setSpot(null)}
        onWheel={(e) => {
          scrollUnder(e.clientX, e.clientY, e.deltaY);
          point(e.clientX, e.clientY);
        }}
        onClick={(e) => {
          // The end of a scroll is not a pick.
          if (finger.current?.hasMoved) return;
          const hit = point(e.clientX, e.clientY);
          if (hit) pick(hit);
        }}
      />
      {boxes.map((box, i) => (
        <i key={i} className="pick-mark" style={box} aria-hidden="true" />
      ))}
      {spot && (
        <div
          className={cn('pick-box', spot.box.top < 34 && 'low', spot.box.left > window.innerWidth * 0.55 && 'end')}
          style={spot.box}
          aria-hidden="true"
        >
          <span>{spot.name}</span>
        </div>
      )}
      <div className={cn('pick-bar default-look', page === 'conversation' && 'high')}>
        <button type="button" className="pick-back" onClick={onCancel}>
          Back
        </button>
        <div className="pick-pages" role="group" aria-label="Page">
          {PAGES.filter((p) => !missing.includes(p.id)).map((p) => (
            <button
              key={p.id}
              type="button"
              className={cn('cz-seg-btn', p.id === page && 'on')}
              aria-pressed={p.id === page}
              onClick={() => turnTo(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <PickPanel
        {...panel}
        picked={picked}
        onPicked={(next) => {
          setPicked(next);
          setPointedScope(null);
          if (!next) setIsRaised(false);
        }}
        onOpen={open}
        onPoint={(part) => {
          const element = part && elementsOf(part).find((el) => isInFront(part, el));
          const first = element && part?.pieces[0] ? (insideOf(element, part.pieces[0])[0] ?? element) : element;
          setSpot(part && first ? { name: part.name, box: toBox(first) } : null);
        }}
        onPointScope={setPointedScope}
      />
    </div>
  );
}
