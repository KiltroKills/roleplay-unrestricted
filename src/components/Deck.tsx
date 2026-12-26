import { flushSync } from 'react-dom';
import { useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { LookContext } from './Covers';
import { Portrait } from './Portrait';
import { MAX_CHAT_CHARACTERS } from '../data/seed';
import { cn } from '../lib/cn';

/** How long going through everyone takes: with two characters, and with as many as a chat can have. */
const ROUND_MS = { two: 2400, most: 24_000 };
/** At its edge the cards move out from under a mouse and back. That soon, it never left. */
const BACK_MS = 400;
/** A card that came on top this short ago is still settling in (app.css), so it is the next one a mouse brings. */
const SETTLE_MS = 120;
/** Cards that show from under the one on top. */
const BEHIND = 2;

/** How long each character is on top, in a deck of this many. */
function showMs(count: number): number {
  const share = (count - 2) / (MAX_CHAT_CHARACTERS - 2);
  return (ROUND_MS.two + share * (ROUND_MS.most - ROUND_MS.two)) / count;
}

interface DeckCard {
  photo: string;
  videoId?: string;
  foot: ReactNode;
}

interface DeckProps {
  /** Of the folder it stands for. */
  id: string;
  label: string;
  pageId: string;
  cell: number;
  className?: string;
  isPinned?: boolean;
  isHeld: boolean;
  isOverTab: boolean;
  isOverFolder?: boolean;
  /** Something is held over it, which it waits for. */
  isDrop?: boolean;
  style: CSSProperties;
  eager: boolean;
  /** At least two. */
  cards: DeckCard[];
  /** The icons in the corner of the one on top. */
  actions: ReactNode;
  onOpen: () => void;
}

/**
 * Several characters on Home as one: a card for each, stacked. The next one
 * snaps over the one on top by itself, and at once when a mouse comes onto the deck.
 * It keeps still while it is pressed, has the keyboard or has its icons out. A click anywhere on it opens
 * what it stands for.
 *
 * Each card is a `.tile` like any other, so every look of the cards goes for them.
 */
export function Deck({ id, label, pageId, cell, className, isPinned, isHeld, isOverTab, isOverFolder, isDrop, style, eager, cards, actions, onOpen }: DeckProps) {
  const { front, moves } = useContext(LookContext);
  // An open chat and the other tabs lie on top of Home.
  const isCovered = front !== 'home';
  const count = cards.length;
  const ref = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState(0);
  /** A card that went under in the middle of a click would not get it. */
  const [isPressed, setIsPressed] = useState(false);
  /** The focus went from here to a window, which gives it back to the button that opened it. */
  const hasWindow = useRef(false);
  /** Each time a mouse comes onto the deck the wait for the next card starts anew. */
  const [visits, setVisits] = useState(0);
  const isMouseOn = useRef(false);
  const leftAt = useRef(-Infinity);
  const shownAt = useRef(-Infinity);

  const showNext = useCallback(() => {
    // A card that has the keyboard or its icons out, or is being picked on the page, stays where it is.
    const deck = ref.current;
    if (document.hidden || deck?.closest('[data-picking]') || deck?.querySelector(':focus-visible, .tile-act.open')) return;
    // So does one whose button opened a window, since that button goes along with the card.
    if (hasWindow.current && document.activeElement?.closest('[aria-modal]')) return;
    shownAt.current = performance.now();
    setTurn((t) => t + 1);
  }, []);

  const isPlaying = moves && !isCovered && !isHeld && !isDrop && !isPressed;
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(showNext, showMs(count));
    return () => window.clearInterval(timer);
  }, [isPlaying, count, visits, showNext]);

  const handleOver = (e: PointerEvent) => {
    // A finger is about to tap, and a mouse with its button down is dragging something past.
    if (isMouseOn.current || !isPlaying || e.pointerType === 'touch' || e.buttons > 0) return;
    // A button it came straight to must not go from under it. It counts once it is off that.
    if ((e.target as Element).closest('.tile-act')) return;
    isMouseOn.current = true;
    if (performance.now() - leftAt.current < BACK_MS) return;
    // Done before a click that comes along with the mouse, or that would begin on one card and end on the other.
    flushSync(() => {
      if (performance.now() - shownAt.current >= SETTLE_MS) showNext();
      setVisits((n) => n + 1);
    });
  };

  return (
    <div
      ref={ref}
      className={cn('deck', className, isHeld && 'held', isOverTab && 'over-tab', isOverFolder && 'over-folder', isDrop && 'drop')}
      style={style}
      role="group"
      aria-label={label}
      data-tile={id}
      data-own={id}
      data-page={pageId}
      data-cell={cell}
      // Not on each card: a click can begin on one that is still on its way and end on the next.
      onClick={onOpen}
      onPointerOver={handleOver}
      onPointerDown={(e) => setIsPressed(e.button === 0)}
      onPointerUp={() => setIsPressed(false)}
      onPointerLeave={() => {
        setIsPressed(false);
        isMouseOn.current = false;
        leftAt.current = performance.now();
      }}
      onBlur={(e) => {
        hasWindow.current = !!(e.relatedTarget as Element | null)?.closest('[aria-modal]');
      }}
    >
      {cards.map(({ photo, videoId, foot }, i) => {
        const depth = (i - (turn % count) + count) % count;
        const isFront = depth === 0;
        return (
          <div
            key={i}
            className={cn('tile', isFront && 'front', isPinned && 'pinned')}
            style={
              {
                '--back': Math.min(depth, BEHIND) / Math.min(count - 1, BEHIND),
                zIndex: count - depth,
                // The one that was on top just now is still on its way under the others.
                visibility: depth > BEHIND && depth < count - 1 ? 'hidden' : undefined,
              } as CSSProperties
            }
            aria-hidden={!isFront}
            data-own={id}
            data-page={pageId}
          >
            <button
              type="button"
              className="tile-open"
              tabIndex={isFront ? undefined : -1}
              aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown"
            >
              <Portrait
                photo={photo}
                videoId={videoId}
                isCovered={isCovered || !isFront}
                loading={eager ? 'eager' : 'lazy'}
              />
              <div className="tile-foot">{foot}</div>
            </button>

            {isFront && actions}
          </div>
        );
      })}
    </div>
  );
}
