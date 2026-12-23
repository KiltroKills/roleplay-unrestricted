import { useRef } from 'react';
import type { SilhouetteId, Theme } from '../types';
import { ColourRows } from './ColourRows';
import { CreateTile } from './CreateTile';
import { Icon } from './Icons';
import { ColourField } from './LookControls';
import { LookSheet } from './LookSheet';
import {
  CREATE_TEXT,
  CREATE_TEXT_LIMIT,
  createColors,
  createFrom,
  isCreateChanged,
  type CreateDraft,
} from '../lib/pages';
import { cleanTheme } from '../lib/theme';

interface CreateTileSheetProps {
  /** Null while closed. */
  draft: CreateDraft | null;
  /** Generate is open on top. */
  behind: boolean;
  silhouette: SilhouetteId;
  kept: Theme[];
  /** Given what is there at that moment: a file can still be loading while something else is picked. */
  onChange: (update: (draft: CreateDraft) => CreateDraft) => void;
  onGenerate: () => void;
  onCancel: () => void;
  onSave: () => void;
}

/** Changes the Create tile of one page: its text, its colours and what covers it. */
export function CreateTileSheet({
  draft,
  behind,
  silhouette,
  kept,
  onChange,
  onGenerate,
  onCancel,
  onSave,
}: CreateTileSheetProps) {
  /** Keeps the dialog filled while it closes. */
  const lastDraft = useRef(draft);
  if (draft) lastDraft.current = draft;
  const shown = lastDraft.current;
  const canSave = !!draft && isCreateChanged(draft);

  return (
    <LookSheet
      open={!!draft}
      behind={behind}
      name="create-tile"
      title="Edit Create tile"
      action="Save"
      canSave={canSave}
      onCancel={onCancel}
      onSave={onSave}
    >
      {(round, visit) =>
        shown && (
          <div className="bg-body page-body">
            <div className="ct-top">
              <CreateTile create={createFrom(shown)} base={shown.base} />
              <div className="ct-fields">
                <label className="label" htmlFor="create-tile-text">
                  Text
                </label>
                <input
                  id="create-tile-text"
                  type="text"
                  className="field-input"
                  placeholder={CREATE_TEXT}
                  autoComplete="off"
                  maxLength={CREATE_TEXT_LIMIT}
                  value={shown.text}
                  onChange={(e) => {
                    const text = e.target.value;
                    onChange((now) => ({ ...now, text }));
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && canSave && onSave()}
                />
                <div className="ct-ink">
                  <span className="label">Text colour</span>
                  <button
                    type="button"
                    className="cz-undo"
                    aria-label="Reset text colour"
                    title="Reset text colour"
                    disabled={!shown.ink}
                    onClick={() => onChange((now) => ({ ...now, ink: undefined }))}
                  >
                    <Icon name="replay" />
                  </button>
                </div>
                <ColourField
                  label="Text"
                  value={createColors(createFrom(shown), shown.base).ink}
                  onChange={(ink) => onChange((now) => ({ ...now, ink }))}
                />
              </div>
            </div>

            <ColourRows
              key={round}
              only="background"
              ids="cz-tile"
              base={shown.base}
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
          </div>
        )
      }
    </LookSheet>
  );
}
