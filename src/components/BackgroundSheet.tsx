import { useRef, type ComponentProps } from 'react';
import type { SilhouetteId, Theme } from '../types';
import { ColourRows } from './ColourRows';
import { LookSheet } from './LookSheet';
import { PlaceRow } from './PlaceRow';
import { pickMedia } from '../lib/fileDrop';
import type { PlaceDraft, PlaceEdit, PlacesEdit } from '../lib/places';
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

type OptionsProps = Pick<SheetProps, 'silhouette' | 'kept' | 'onChange' | 'onGenerate'> &
  Pick<ComponentProps<typeof ColourRows>, 'draft' | 'visit' | 'dropPlace' | 'isPlace' | 'startFile'> & {
    /** Tells its controls from those of the other dialogs. */
    name: string;
  };

/** The Background options of Customize on their own. */
function BackgroundOptions({ name, onChange, onGenerate, ...rows }: OptionsProps) {
  return (
    <ColourRows
      {...rows}
      only="background"
      ids={`cz-only-${name}`}
      openPart="background"
      onUpdate={(change) => onChange((now) => cleanTheme({ ...now, ...change(now) }))}
      onGenerateBackground={onGenerate}
    />
  );
}

interface BackgroundSheetProps extends SheetProps {
  open: boolean;
  /** The look being worn right now: edits show behind the dialog as they are made. */
  draft: Theme;
  saved: Theme;
  /** One in New chat or Edit chat, which can be new. */
  place?: Pick<PlaceEdit, 'isNew' | 'file'>;
}

/** What a right click on the background of a page opens. */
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
          <BackgroundOptions
            key={round}
            name={name}
            isPlace={!!place}
            startFile={place?.file}
            draft={draft}
            kept={kept}
            silhouette={silhouette}
            visit={visit}
            dropPlace={dropPlace}
            onChange={onChange}
            onGenerate={onGenerate}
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

/** The same for one background in New chat or Edit chat. */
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

interface ChatPlacesSheetProps extends Omit<SheetProps, 'onChange'> {
  /** Null while closed. */
  edit: PlacesEdit | null;
  /** The look with the open background in it, which the chat behind wears. */
  draft: Theme;
  canSave: boolean;
  /** Opens the background with this id, or adds one. */
  onOpen: (id?: string, file?: File) => void;
  /** Changes the look of the background with this id. */
  onChange: (id: string, update: (now: Theme) => Theme) => void;
  onChangePlaces: (update: (now: PlaceDraft[]) => PlaceDraft[]) => void;
}

/** What a right click opens in a chat with backgrounds of its own: all of them, over the options of the open one. */
export function ChatPlacesSheet({
  edit,
  draft,
  behind,
  silhouette,
  kept,
  canSave,
  onOpen,
  onChange,
  onChangePlaces,
  onGenerate,
  onCancel,
  onSave,
}: ChatPlacesSheetProps) {
  /** Keeps the dialog filled while it closes. */
  const last = useRef({ edit, draft });
  if (edit) last.current = { edit, draft };
  const shown = last.current.edit;
  const at = shown?.at;

  /** One dropped on another background goes there, and one dropped beside them is a new one. */
  const takeDrop = (files: File[], on: Element | null) => {
    const id = on?.closest<HTMLElement>('[data-place]')?.dataset.place;
    if (at && (id === at || !on?.closest('.place-row'))) return false;
    onOpen(id, pickMedia(files));
    return true;
  };

  return (
    <LookSheet
      open={!!edit}
      behind={behind}
      name="places"
      title="Chat backgrounds"
      action="Save"
      canSave={canSave}
      onCancel={onCancel}
      onSave={onSave}
      onDrop={takeDrop}
    >
      {(round, visit, dropPlace) => (
        <div className="bg-body">
          <PlaceRow
            places={shown?.places ?? []}
            pickedId={at}
            labelledBy="places-sheet-title"
            onOpen={onOpen}
            onChange={onChangePlaces}
          />
          {at && (
            <BackgroundOptions
              // Each has its own, so a file that is still being read goes to the one it was added to.
              key={`${round}/${at}`}
              name="places"
              isPlace
              startFile={shown?.file}
              draft={last.current.draft}
              kept={kept}
              silhouette={silhouette}
              visit={visit}
              dropPlace={dropPlace}
              onChange={(update) => onChange(at, update)}
              onGenerate={onGenerate}
            />
          )}
        </div>
      )}
    </LookSheet>
  );
}
