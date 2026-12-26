import { useEffect, useRef, useState } from 'react';
import type { Character } from '../types';
import { Icon, SilhouetteSvg } from './Icons';
import { Portrait } from './Portrait';
import { MAX_CHAT_CHARACTERS, SILHOUETTES } from '../data/seed';
import { cn } from '../lib/cn';
import { focusWhenShown, trapTab } from '../lib/dialog';
import { formatTileLabel } from '../lib/format';
import { introOf, PULL_COUNT, pullCharacters } from '../lib/ideas';

interface IdeasSheetProps {
  open: boolean;
  /** Those of the characters the visitor has. */
  names: string[];
  /** How many more the chat has room for that they are added to. Without one, each gets a chat of their own. */
  room?: number;
  /** To the other ways to add a character. */
  onBack: () => void;
  onClose: () => void;
  onCreate: (picked: Character[]) => void;
}

/** How long after one another the cards turn over, in ms. */
const DEAL = 260;

/** Get some ideas: three characters are dealt, and the ones that are picked are kept. */
export function IdeasSheet({ open, names, room, onBack, onClose, onCreate }: IdeasSheetProps) {
  const [ideas, setIdeas] = useState<Character[]>([]);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const sheetRef = useRef<HTMLElement>(null);

  // Each time it opens three others are dealt.
  useEffect(() => {
    if (!open) return;
    const stopFocus = focusWhenShown(() => sheetRef.current);
    let isOn = true;
    const deal = async () => {
      const pulled = pullCharacters(names);
      // A card only turns over once its photo can be shown.
      await Promise.allSettled(pulled.map(({ photo }) => Object.assign(new Image(), { src: photo }).decode()));
      const pause = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DEAL;
      for (const one of pulled) {
        await new Promise((resolve) => window.setTimeout(resolve, pause));
        if (!isOn) return;
        setIdeas((prev) => [...prev, one]);
      }
    };
    setIdeas([]);
    setPickedIds([]);
    void deal();
    return () => {
      isOn = false;
      stopFocus();
    };
  }, [open]);

  const count = pickedIds.length;
  const isFull = room !== undefined && count >= room;
  const toggle = (id: string) =>
    setPickedIds((prev) => (prev.includes(id) ? prev.filter((other) => other !== id) : [...prev, id]));

  return (
    <>
      <div className={cn('scrim', open && 'on')} style={{ zIndex: 35 }} aria-hidden="true" onClick={onClose} />

      <section
        ref={sheetRef}
        className={cn('sheet ideas-sheet', open && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ideas-title"
        aria-hidden={!open}
        inert={!open}
        tabIndex={-1}
        data-slot="ideas-sheet"
        onKeyDown={(e) => trapTab(e, sheetRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={onBack}>
            Back
          </button>
          <h2 id="ideas-title">Get some ideas</h2>
          <span />
        </div>

        {/* A grid of Home, so that the cards wear here what they will wear there. */}
        <div className="home-grid ideas-row" role="group" aria-label="Characters to pick from">
          {Array.from({ length: PULL_COUNT }, (_, i) => {
            const one = ideas[i];
            const isPicked = !!one && pickedIds.includes(one.id);
            return (
              <button
                key={i}
                type="button"
                className={cn('idea', one && 'is-here', isPicked && 'sel')}
                aria-pressed={isPicked}
                aria-label={one ? `${one.name}. ${one.tagline} ${introOf(one)}` : 'Not here yet'}
                disabled={!one || (isFull && !isPicked)}
                onClick={() => one && toggle(one.id)}
              >
                <span className="idea-card">
                  <span className="tile idea-front">
                    <span className="tile-nobody">
                      <SilhouetteSvg id={SILHOUETTES[i * 2]} />
                    </span>
                  </span>
                  <span className="tile idea-face">
                    {one && (
                      <>
                        <span className="tile-open">
                          <Portrait photo={one.photo} loading="eager" />
                          <span className="tile-foot">
                            <span className="tile-name">{formatTileLabel([one.name])}</span>
                            <span className="tile-tag">{one.tagline}</span>
                          </span>
                        </span>
                        <span className="idea-chk">
                          <Icon name="check" />
                        </span>
                      </>
                    )}
                  </span>
                </span>
                <span className="idea-about">
                  {one ? (
                    <>
                      <b>{one.name}</b>
                      <span>{introOf(one)}</span>
                    </>
                  ) : (
                    <>
                      <i />
                      <i />
                      <i />
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="sheet-foot">
          <p className="ideas-hint">
            {isFull && room < PULL_COUNT ? `A chat has up to ${MAX_CHAT_CHARACTERS} characters.` : 'Pick the ones you want. The others are not kept.'}
          </p>
          <button
            type="button"
            className={cn('btn-primary', count === 0 && 'off')}
            disabled={count === 0}
            onClick={() => onCreate(ideas.filter((one) => pickedIds.includes(one.id)))}
          >
            {room !== undefined
              ? count > 1
                ? `Add ${count} to chat`
                : 'Add to chat'
              : count === 0
                ? 'Create'
                : `Create ${count} ${count === 1 ? 'character' : 'characters'}`}
          </button>
        </div>
      </section>
    </>
  );
}
