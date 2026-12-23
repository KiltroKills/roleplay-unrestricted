import { useEffect, useRef, useState } from 'react';
import type { TabId } from '../types';
import { cn } from '../lib/cn';
import { pickAt, type Pickable } from '../lib/onPage';

/** What can be brought up to pick from: a page, a chat, or the menu where it is a drawer. */
export type PickPage = TabId | 'conversation' | 'menu';

const PAGES: { id: PickPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'menu', label: 'Menu' },
  { id: 'chat', label: 'Chats' },
  { id: 'conversation', label: 'A chat' },
  { id: 'profile', label: 'Profile' },
  { id: 'shop', label: 'Shop' },
  { id: 'settings', label: 'Settings' },
];

interface PickLayerProps {
  page: PickPage;
  /** Home can be renamed. */
  homeName: string;
  /** Without these: a chat while there is none, or the menu while it is always in view. */
  missing: PickPage[];
  onGo: (page: PickPage) => void;
  onPick: (pick: Pickable) => void;
  onCancel: () => void;
}

/** Lies over the app while something on it is picked. Every row can also be found in its tab. */
export function PickLayer({ page, homeName, missing, onGo, onPick, onCancel }: PickLayerProps) {
  const [spot, setSpot] = useState<{ pick: Pickable; box: DOMRect } | null>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;

  useEffect(() => {
    layerRef.current?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      cancelRef.current();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);
  useEffect(() => setSpot(null), [page]);

  const find = (x: number, y: number) => {
    const hit = pickAt(x, y);
    setSpot(hit && { pick: hit.pick, box: hit.box.getBoundingClientRect() });
    return hit;
  };

  /** What is under the layer still scrolls, by wheel and by finger. */
  const scrollUnder = (x: number, y: number, by: number) => {
    document
      .elementsFromPoint(x, y)
      .map((el) => el.closest('.sidebar, .home-scroll, .tab-layer, .msgs'))
      .find(Boolean)
      ?.scrollBy({ top: by });
  };
  const finger = useRef<{ y: number; hasMoved: boolean } | null>(null);

  return (
    <div
      ref={layerRef}
      className="pick"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Pick on page"
      data-slot="pick-layer"
    >
      <div
        className="pick-catch"
        onPointerDown={(e) => {
          finger.current = e.pointerType === 'mouse' ? null : { y: e.clientY, hasMoved: false };
          if (finger.current) find(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          const held = finger.current;
          if (!held) {
            find(e.clientX, e.clientY);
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
          find(e.clientX, e.clientY);
        }}
        onClick={(e) => {
          // The end of a scroll is not a pick.
          if (finger.current?.hasMoved) return;
          const hit = find(e.clientX, e.clientY);
          if (hit) onPick(hit.pick);
        }}
      />
      {spot && (
        <div
          className={cn('pick-box', spot.box.top < 34 && 'low', spot.box.left > window.innerWidth - 200 && 'end')}
          style={{ left: spot.box.left, top: spot.box.top, width: spot.box.width, height: spot.box.height }}
          aria-hidden="true"
        >
          <span>{spot.pick.thing ? `${spot.pick.thing} (${spot.pick.label})` : spot.pick.label}</span>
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
              onClick={() => onGo(p.id)}
            >
              {p.id === 'home' ? homeName : p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
