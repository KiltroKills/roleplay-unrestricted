import { useState, type CSSProperties } from 'react';
import type { SavedLook, Theme } from '../types';
import { Icon } from './Icons';
import { READY_LOOKS } from '../data/looks';
import { cn } from '../lib/cn';
import { isSameTheme, resolveColors, START_SIZE, withoutLists } from '../lib/theme';

/** Longest name a look takes. */
const NAME_LIMIT = 20;

/** The ready ones and the visitor's own, by name. `q` is trimmed and in lower case, or empty for all. */
export const findLooks = (looks: SavedLook[], q: string): SavedLook[] =>
  [...READY_LOOKS, ...looks].filter((l) => l.name.toLowerCase().includes(q));

interface LooksStripProps {
  draft: Theme;
  /** What is searched for. Only the looks that have it are shown then. */
  q: string;
  /** The ones the visitor kept. */
  looks: SavedLook[];
  onWear: (look: Theme) => void;
  onChangeLooks: (update: (looks: SavedLook[]) => SavedLook[]) => void;
}

/** Whole looks to change between, and the button that keeps the one on show. */
export function LooksStrip({ draft: whole, q, looks, onWear, onChangeLooks }: LooksStripProps) {
  const draft = withoutLists(whole);
  /** The one that was put on or kept last. */
  const [lastId, setLastId] = useState<string | null>(null);
  const all = findLooks(looks, '');
  const shown = findLooks(looks, q);
  const worn = all.find((l) => l.id === lastId && isSameTheme(l.look, draft)) ?? all.find((l) => isSameTheme(l.look, draft));
  const last = looks.find((l) => l.id === lastId);
  const change = (id: string, patch: Partial<SavedLook>) =>
    onChangeLooks((now) => now.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  const keep = () => {
    let name = 'My look';
    for (let n = 2; all.some((l) => l.name === name); n++) name = `My look ${n}`;
    const id = `look-${Date.now()}`;
    onChangeLooks((now) => [...now, { id, name, look: draft }]);
    setLastId(id);
  };

  if (shown.length === 0) return null;
  return (
    <section className="pp-looks" aria-label="Looks">
      <h3>Looks</h3>
      <div className="pp-strip">
        {shown.map((l) => (
          <button
            key={l.id}
            type="button"
            className={cn('pp-look', l === worn && 'on')}
            aria-pressed={l === worn}
            onClick={() => {
              setLastId(l.id);
              onWear(l.look);
            }}
          >
            <Mini look={l.look} />
            <span>{l.name}</span>
          </button>
        ))}
        {!q && (
          <button type="button" className="pp-look" onClick={keep} disabled={!!worn}>
            <i>
              <Icon name="plus" />
            </i>
            <span>Keep this</span>
          </button>
        )}
      </div>
      {!q && last && (
        <div className="pp-kept">
          <input
            type="text"
            className="pp-says"
            aria-label="Name of this look"
            maxLength={NAME_LIMIT}
            value={last.name}
            onChange={(e) => change(last.id, { name: e.target.value })}
            onBlur={() => !last.name.trim() && change(last.id, { name: 'My look' })}
          />
          {last !== worn && (
            <button type="button" className="pp-button" onClick={() => change(last.id, { look: draft })}>
              Update
            </button>
          )}
          <button
            type="button"
            className="lk-tool"
            aria-label={`Delete ${last.name}`}
            title="Delete this look"
            onClick={() => {
              onChangeLooks((now) => now.filter((l) => l.id !== last.id));
              setLastId(null);
            }}
          >
            <Icon name="trash" />
          </button>
        </div>
      )}
    </section>
  );
}

/** A look the size of a stamp: its background, menu, button and two cards. */
function Mini({ look }: { look: Theme }) {
  const colors = resolveColors(look);
  return (
    <i
      className="pp-mini"
      style={
        {
          background: colors.background,
          '--menu': colors.menu,
          '--cards': colors.cards,
          '--buttons': colors.buttons,
          '--round': `${(look.tileCorners ?? START_SIZE.tileCorners) / 3}px`,
        } as CSSProperties
      }
    >
      <b />
      <u />
      <s />
      <s />
    </i>
  );
}
