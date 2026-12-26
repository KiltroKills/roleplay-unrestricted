import { useContext, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { LookContext } from './Covers';
import { Icon } from './Icons';
import { Portrait } from './Portrait';
import { cn } from '../lib/cn';

/** One of those on a card: a character of a chat, or a chat of a folder. */
export interface SkimPart {
  id: string;
  name: string;
  line?: string;
  /** Missing for a chat with nobody in it. */
  photo?: string;
  videoId?: string;
}

interface SkimCardProps {
  /** Of the chat or the folder it stands for. */
  id: string;
  title: string;
  isFolder?: boolean;
  /** Under the title while no mouse is on it. */
  line?: string;
  /** That line is only who is in it, which is quieter than a tagline. */
  isNames?: boolean;
  parts: SkimPart[];
  pageId: string;
  cell: number;
  isPinned?: boolean;
  isHeld: boolean;
  isOverTab: boolean;
  isOverFolder?: boolean;
  /** Something that is held over it would go in. */
  isDrop?: boolean;
  style: CSSProperties;
  eager: boolean;
  /** The icons in its corner. */
  actions: ReactNode;
  onOpen: () => void;
}

/**
 * Several characters on Home as one card, or the chats of a folder: one photo that stays still, with a mark for each
 * of them on top. A mouse that moves along the card goes through them, and says who it is under the title. A click
 * opens what the card stands for, whoever is on it. It is a `.tile` like any other, so every look of the cards goes for it.
 */
export function SkimCard({ id, title, isFolder, line, isNames, parts, pageId, cell, isPinned, isHeld, isOverTab, isOverFolder, isDrop, style, eager, actions, onOpen }: SkimCardProps) {
  // An open chat and the other tabs lie on top of Home.
  const isCovered = useContext(LookContext).front !== 'home';
  /** The one the mouse is at. */
  const [pointed, setPointed] = useState<number | null>(null);
  const at = isHeld || pointed === null || pointed >= parts.length ? null : pointed;
  const who = at === null || parts.length < 2 ? undefined : parts[at];

  const handleMove = (e: PointerEvent) => {
    // A finger opens the card, a mouse with its button down is dragging something past, and one on the icons is there for those.
    if (e.pointerType === 'touch' || e.buttons > 0 || (e.target as Element).closest('.tile-act')) return;
    const box = e.currentTarget.getBoundingClientRect();
    const place = Math.floor(((e.clientX - box.left) / box.width) * parts.length);
    setPointed(Math.min(parts.length - 1, Math.max(0, place)));
  };

  return (
    <div
      className={cn('tile', isFolder && 'folder', isPinned && 'pinned', isHeld && 'held', isOverTab && 'over-tab', isOverFolder && 'over-folder', isDrop && 'drop')}
      style={style}
      data-tile={id}
      data-own={id}
      data-page={pageId}
      data-cell={cell}
      onPointerMove={handleMove}
      onPointerLeave={() => setPointed(null)}
    >
      <button
        type="button"
        className="tile-open"
        aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown"
        onClick={onOpen}
      >
        <span className="tile-skim">
          {parts.map(({ id: key, photo, videoId }, i) => {
            const isAt = i === (at ?? 0);
            return (
              <span key={key} className={cn('skim-one', isAt && 'at')}>
                {photo ? (
                  <Portrait photo={photo} videoId={videoId} isCovered={isCovered || !isAt} loading={eager ? 'eager' : 'lazy'} />
                ) : (
                  <span className="tile-empty" aria-hidden="true">
                    <Icon name="user" />
                  </span>
                )}
              </span>
            );
          })}
          {parts.length > 1 && (
            <span className="skim-marks" aria-hidden="true">
              {parts.map(({ id: key }, i) => (
                <i key={key} className={cn(i === (at ?? 0) && 'at')} />
              ))}
            </span>
          )}
        </span>
        <div className="tile-foot">
          <span className="tile-name" title={title}>
            {isFolder && <span className="sr-only">Folder: </span>}
            {title}
          </span>
          {who ? (
            <span className="tile-tag who">
              <b>{who.name}</b> {who.line}
            </span>
          ) : (
            line && (
              <span className={cn('tile-tag', isNames && 'names')} title={line}>
                {line}
              </span>
            )
          )}
        </div>
      </button>
      {/* The edges of what lies under it. */}
      {isFolder && (
        <span className="skim-under" aria-hidden="true">
          <i />
          <i />
        </span>
      )}
      {actions}
    </div>
  );
}
