import { useRef } from 'react';
import type { SilhouetteId, Theme } from '../types';
import { ColourRows } from './ColourRows';
import { LookSheet } from './LookSheet';
import type { PlaceEdit } from '../lib/places';
import { cleanTheme, isSameTheme } from '../lib/theme';

interface SheetProps {
  /** Generate is open on top. */
  behind: boolean;
  silhouette: SilhouetteId;
  /** Every look that is saved. Their images and videos cannot be deleted. */
  kept: Theme[];
  onChange: (update: (now: Theme) => Theme) => void;
  onGenerate: (kind: 'image' | 'video') => void;
  onCancel: () => void;
  onSave: () => void;
}

interface BackgroundSheetProps extends SheetProps {
  open: boolean;
  /** The look being worn right now: edits show behind the dialog as they are made. */
  draft: Theme;
  saved: Theme;
  /** The one of a chat, which can be new. */
  place?: Pick<PlaceEdit, 'isNew' | 'file'>;
}

/** What a right click on the background opens: the Background options of Customize on their own. */
export function BackgroundSheet({
  open,
  behind,
  silhouette,
  draft,
  saved,
  kept,
  place,
  onChange,
  onGenerate,
  onCancel,
  onSave,
}: BackgroundSheetProps) {
  const name = place ? 'place' : 'background';
  return (
    <LookSheet
      open={open}
      behind={behind}
      name={name}
      title={place?.isNew ? 'Add a background' : 'Change background'}
      action="Save"
      canSave={place?.isNew || !isSameTheme(draft, saved)}
      onCancel={onCancel}
      onSave={onSave}
    >
      {(round, visit, dropPlace) => (
        <div className="bg-body">
          <ColourRows
            key={round}
            only="background"
            ids={`cz-only-${name}`}
            isPlace={!!place}
            startFile={place?.file}
            draft={draft}
            kept={kept}
            silhouette={silhouette}
            visit={visit}
            dropPlace={dropPlace}
            openPart="background"
            onUpdate={(change) => onChange((now) => cleanTheme({ ...now, ...change(now) }))}
            onGenerateBackground={onGenerate}
          />
        </div>
      )}
    </LookSheet>
  );
}

interface PlaceSheetProps extends SheetProps {
  /** Null while closed. */
  edit: PlaceEdit | null;
}

/** The same for a background of a chat: one in New chat or Edit chat, or the one an open chat is at. */
export function PlaceSheet({ edit, ...sheet }: PlaceSheetProps) {
  /** Keeps the dialog filled while it closes. */
  const lastEdit = useRef(edit);
  if (edit) lastEdit.current = edit;
  const shown = lastEdit.current;
  return (
    <BackgroundSheet
      {...sheet}
      open={!!edit}
      draft={shown?.look ?? {}}
      saved={shown?.start ?? {}}
      place={shown ?? { isNew: false }}
    />
  );
}
