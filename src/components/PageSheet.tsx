import { useEffect, useRef, useState } from 'react';
import type { SilhouetteId } from '../types';
import { Advanced } from './Advanced';
import { ColourRows } from './ColourRows';
import { Icon } from './Icons';
import { LookSheet } from './LookSheet';
import { onEnter } from '../lib/dialog';
import { pickMedia } from '../lib/fileDrop';
import { isPageChanged, PAGE_NAME_LIMIT, withDraftLook, type PageDraft } from '../lib/pages';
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
  /** Given what is there at that moment: a file can still be loading while a name is typed. */
  onChange: (update: (draft: PageDraft) => PageDraft) => void;
  /** Takes the background off again, so the page has the one of the app. */
  onFollowApp: () => void;
  onGenerate: (kind: 'image' | 'video') => void;
  onCancel: () => void;
  onRemove: (pageId: string) => void;
  onSave: () => void;
}

/** Makes a page, or changes one: its name and its background. A new one only asks for the name, and has the rest under Advanced. */
export function PageSheet({
  draft,
  behind,
  spareName,
  note,
  silhouette,
  onChange,
  onFollowApp,
  onGenerate,
  onCancel,
  onRemove,
  onSave,
}: PageSheetProps) {
  /** Keeps the dialog filled while it closes. */
  const lastDraft = useRef(draft);
  if (draft) lastDraft.current = draft;
  const shown = lastDraft.current;
  const isNew = shown?.isNew !== false;
  const [isAdvanced, setIsAdvanced] = useState(false);
  /** Dropped while its background was folded away, which it opens. */
  const [dropped, setDropped] = useState<File>();
  const isOpen = !!draft;
  useEffect(() => {
    if (!isOpen) return;
    setIsAdvanced(false);
    setDropped(undefined);
  }, [isOpen]);
  const canSave = !!draft && (draft.isNew || (isPageChanged(draft) && !!draft.name.trim()));

  return (
    <LookSheet
      open={isOpen}
      behind={behind}
      name="page"
      title={isNew ? 'New page' : 'Edit page'}
      action={isNew ? 'Create page' : 'Save'}
      canSave={canSave}
      onCancel={onCancel}
      onSave={onSave}
      onDrop={(files) => {
        if (!isNew || isAdvanced) return false;
        setDropped(pickMedia(files));
        setIsAdvanced(true);
        return true;
      }}
      aboveAction={
        !isNew && (
          <div className="ec-rows">
            <button type="button" className="ec-row red" onClick={() => shown && onRemove(shown.id)}>
              <Icon name="trash" />
              <span>Remove Page</span>
              <Icon name="chev" />
            </button>
          </div>
        )
      }
    >
      {(round, visit, dropPlace) => {
        if (!shown) return null;
        const background = (
          <ColourRows
            key={round}
            only="background"
            ids="cz-page"
            follows={{ isOwn: shown.isOwn, onFollow: onFollowApp }}
            startFile={dropped}
            draft={shown.look}
            silhouette={silhouette}
            visit={visit}
            dropPlace={dropPlace}
            openPart="background"
            onUpdate={(change) =>
              onChange((now) => withDraftLook(now, (look) => cleanTheme({ ...look, ...change(look) })))
            }
            onGenerateBackground={onGenerate}
          />
        );
        return (
          <div className="bg-body page-body">
            {note && <p className="page-note">{note}</p>}
            <label className="label" htmlFor="page-name">
              Page name
            </label>
            <input
              id="page-name"
              type="text"
              className="field-input"
              placeholder={isNew ? spareName : 'Name this page'}
              autoComplete="off"
              maxLength={PAGE_NAME_LIMIT}
              value={shown.name}
              onChange={(e) => {
                const name = e.target.value;
                onChange((now) => ({ ...now, name }));
              }}
              onKeyDown={onEnter(() => canSave && onSave())}
            />

            {isNew ? (
              <Advanced
                isOpen={isAdvanced}
                onToggle={() => {
                  // That file is on by now, and is not to be put on again.
                  setDropped(undefined);
                  setIsAdvanced((is) => !is);
                }}
              >
                {background}
              </Advanced>
            ) : (
              background
            )}
          </div>
        );
      }}
    </LookSheet>
  );
}
