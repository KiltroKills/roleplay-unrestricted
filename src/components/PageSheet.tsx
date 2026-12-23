import { useRef } from 'react';
import type { SilhouetteId, Theme } from '../types';
import { ColourRows } from './ColourRows';
import { Icon } from './Icons';
import { LookSheet } from './LookSheet';
import { isPageChanged, PAGE_NAME_LIMIT, type PageDraft } from '../lib/pages';
import { cleanTheme } from '../lib/theme';

interface PageSheetProps {
  /** Null while closed. */
  draft: PageDraft | null;
  /** Generate is open on top. */
  behind: boolean;
  /** What a new page is called when no name is typed. */
  spareName: string;
  /** Said first, when there is something to know about a new page. */
  note?: string;
  silhouette: SilhouetteId;
  kept: Theme[];
  /** Given what is there at that moment: a file can still be loading while a name is typed. */
  onChange: (update: (draft: PageDraft) => PageDraft) => void;
  onGenerate: (kind: 'image' | 'video') => void;
  onCancel: () => void;
  onRemove: (pageId: string) => void;
  onSave: () => void;
}

/** Makes a page, or changes one: its name and its background. */
export function PageSheet({
  draft,
  behind,
  spareName,
  note,
  silhouette,
  kept,
  onChange,
  onGenerate,
  onCancel,
  onRemove,
  onSave,
}: PageSheetProps) {
  /** Keeps the dialog filled while it closes. */
  const lastDraft = useRef(draft);
  if (draft) lastDraft.current = draft;
  const shown = lastDraft.current;
  const canSave = !!draft && (draft.isNew || (isPageChanged(draft) && !!draft.name.trim()));

  return (
    <LookSheet
      open={!!draft}
      behind={behind}
      name="page"
      title={shown?.isNew === false ? 'Edit page' : 'New page'}
      action={shown?.isNew === false ? 'Save' : 'Create page'}
      canSave={canSave}
      onCancel={onCancel}
      onSave={onSave}
    >
      {(round, visit, dropPlace) =>
        shown && (
          <div className="bg-body page-body">
            {note && <p className="page-note">{note}</p>}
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

            <ColourRows
              key={round}
              only="background"
              ids="cz-page"
              draft={shown.look}
              kept={kept}
              silhouette={silhouette}
              visit={visit}
              dropPlace={dropPlace}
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
        )
      }
    </LookSheet>
  );
}
