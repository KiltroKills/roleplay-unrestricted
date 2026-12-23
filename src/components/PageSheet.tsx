import { useEffect, useRef, useState } from 'react';
import type { HomeTile, SilhouetteId, Theme } from '../types';
import { ColourRows } from './ColourRows';
import { Icon } from './Icons';
import { getImageDims } from '../data/assets';
import { plainName } from '../lib/cast';
import { cn } from '../lib/cn';
import { focusWhenShown, trapTab } from '../lib/dialog';
import { isPageChanged, PAGE_NAME_LIMIT, type PageDraft } from '../lib/pages';
import { cleanTheme } from '../lib/theme';

interface PageSheetProps {
  /** Null while closed. */
  draft: PageDraft | null;
  /** Generate is open on top. */
  behind: boolean;
  /** What the page is called when no name is typed. */
  spareName: string;
  /** Every tile there is, on whichever page. */
  tiles: HomeTile[];
  silhouette: SilhouetteId;
  kept: Theme[];
  /** Given what is there at that moment: a file can still be loading while a name is typed. */
  onChange: (update: (draft: PageDraft) => PageDraft) => void;
  onGenerate: () => void;
  onCancel: () => void;
  onRemove: (pageId: string) => void;
  onSave: () => void;
}

/** Makes a page, or changes one: its name, who is on it and its background. */
export function PageSheet({
  draft,
  behind,
  spareName,
  tiles,
  silhouette,
  kept,
  onChange,
  onGenerate,
  onCancel,
  onRemove,
  onSave,
}: PageSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const visit = useRef(0);
  const [round, setRound] = useState(0);
  /** Keeps the dialog filled while it closes. */
  const lastDraft = useRef(draft);
  if (draft) lastDraft.current = draft;
  const shown = lastDraft.current;
  /** The order they are listed in, with this page's own first. It holds while tiles are picked. */
  const [listed, setListed] = useState<HomeTile[]>([]);

  const isOpen = !!draft;
  useEffect(() => {
    if (!isOpen) return;
    setRound((n) => n + 1);
    const isHere = (t: HomeTile) => !!lastDraft.current?.tileIds.includes(t.id);
    setListed([...tiles.filter(isHere), ...tiles.filter((t) => !isHere(t))]);
    const opener = document.activeElement as HTMLElement | null;
    const stopFocus = focusWhenShown(() => sheetRef.current);
    return () => {
      stopFocus();
      visit.current += 1;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [isOpen]);

  const togglePick = (id: string) =>
    onChange((now) => ({
      ...now,
      tileIds: now.tileIds.includes(id) ? now.tileIds.filter((x) => x !== id) : [...now.tileIds, id],
    }));

  const canSave = !!draft && (draft.isNew || (isPageChanged(draft) && !!draft.name.trim()));

  return (
    <>
      <div
        className={cn('scrim', isOpen && 'on')}
        style={{ zIndex: 33 }}
        aria-hidden="true"
        onClick={onCancel}
      />
      <section
        ref={sheetRef}
        className={cn('sheet cz bg-sheet default-look', isOpen && 'open')}
        style={{ zIndex: 34 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="page-sheet-title"
        aria-hidden={!isOpen}
        inert={!isOpen || behind}
        tabIndex={-1}
        data-slot="page-sheet"
        onKeyDown={(e) => trapTab(e, sheetRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={onCancel}>
            Cancel
          </button>
          <h2 id="page-sheet-title">{shown?.isNew === false ? 'Edit page' : 'New page'}</h2>
          <span />
        </div>

        {shown && (
          <div className="bg-body page-body">
            <label className="label" htmlFor="page-name">
              Page name
            </label>
            <input
              id="page-name"
              type="text"
              className="field-input"
              placeholder={shown.isNew ? spareName : 'Name this page'}
              autoComplete="off"
              maxLength={PAGE_NAME_LIMIT}
              value={shown.name}
              onChange={(e) => {
                const name = e.target.value;
                onChange((now) => ({ ...now, name }));
              }}
              onKeyDown={(e) => e.key === 'Enter' && canSave && onSave()}
            />

            {listed.length > 0 && (
              <div role="group" aria-labelledby="page-cast" aria-describedby="page-cast-hint">
                <span className="label" id="page-cast">
                  Characters
                </span>
                <div className="page-cast">
                  {listed.map((tile) => {
                    const isPicked = shown.tileIds.includes(tile.id);
                    const dims = getImageDims(tile.photos[0]);
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        className={cn('pick-tile', isPicked && 'sel')}
                        aria-pressed={isPicked}
                        onClick={() => togglePick(tile.id)}
                      >
                        <img src={tile.photos[0]} alt="" width={dims.width} height={dims.height} decoding="async" />
                        <span className="nm">{plainName(tile.label)}</span>
                        <span className="chk" aria-hidden="true">
                          <Icon name="check" />
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="page-hint" id="page-cast-hint">
                  The ones you pick move here from the page they are on.
                </p>
              </div>
            )}

            <ColourRows
              key={round}
              only="background"
              ids="cz-page"
              draft={shown.look}
              kept={kept}
              silhouette={silhouette}
              visit={visit}
              openPart="background"
              onUpdate={(change) =>
                onChange((now) => ({ ...now, look: cleanTheme({ ...now.look, ...change(now.look) }) }))
              }
              onGenerateBackground={onGenerate}
            />

            {!shown.isNew && (
              <div className="ec-rows">
                <button type="button" className="ec-row red" onClick={() => onRemove(shown.id)}>
                  <Icon name="trash" />
                  <span>Remove Page</span>
                  <Icon name="chev" />
                </button>
              </div>
            )}
          </div>
        )}

        <div className="sheet-foot">
          <button type="button" className="btn-primary" disabled={!canSave} onClick={onSave}>
            {shown?.isNew === false ? 'Save' : 'Create page'}
          </button>
        </div>
      </section>
    </>
  );
}
