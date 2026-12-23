import { useRef, type ComponentProps } from 'react';
import type { SilhouetteId, Theme } from '../types';
import { ColourRows } from './ColourRows';
import { LookSheet } from './LookSheet';
import { PlaceRow } from './PlaceRow';
import { pickMedia } from '../lib/fileDrop';
import { isPageChanged, withDraftLook, type PageDraft } from '../lib/pages';
import type { PlaceDraft, PlaceEdit, PlacesEdit } from '../lib/places';
import { cleanTheme, isSameTheme } from '../lib/theme';

interface SheetProps {
  /** Generate is open on top. */
  behind: boolean;
  silhouette: SilhouetteId;
  onChange: (update: (now: Theme) => Theme) => void;
  onGenerate: (kind: 'image' | 'video') => void;
  onCancel: () => void;
  onSave: () => void;
}

type OptionsProps = Pick<SheetProps, 'silhouette' | 'onChange' | 'onGenerate'> &
  Pick<ComponentProps<typeof ColourRows>, 'draft' | 'visit' | 'dropPlace' | 'isPlace' | 'follows' | 'startFile'> & {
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

interface PageBackgroundSheetProps extends Omit<SheetProps, 'onChange'> {
  /** Null while closed. The background shows behind the dialog as it is changed. */
  draft: PageDraft | null;
  onChange: (update: (now: PageDraft) => PageDraft) => void;
  /** Takes the background off again, so the page has the one of the app. */
  onFollowApp: () => void;
}

/** What a right click on the background of a page or a tab opens. */
export function PageBackgroundSheet({
  draft,
  behind,
  silhouette,
  onChange,
  onFollowApp,
  onGenerate,
  onCancel,
  onSave,
}: PageBackgroundSheetProps) {
  /** Keeps the dialog filled while it closes. */
  const lastDraft = useRef(draft);
  if (draft) lastDraft.current = draft;
  const shown = lastDraft.current;
  return (
    <LookSheet
      open={!!draft}
      behind={behind}
      name="background"
      title="Page background"
      action="Save"
      canSave={!!draft && isPageChanged(draft)}
      onCancel={onCancel}
      onSave={onSave}
    >
      {(round, visit, dropPlace) => (
        <div className="bg-body">
          <p className="page-note">Only this page changes. For the whole app, use Customize.</p>
          <BackgroundOptions
            key={round}
            name="background"
            follows={{ isOwn: !!shown?.isOwn, onFollow: onFollowApp }}
            draft={shown?.look ?? {}}
            silhouette={silhouette}
            visit={visit}
            dropPlace={dropPlace}
            onChange={(update) => onChange((now) => withDraftLook(now, update))}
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

/** The same for one background in New chat or Edit chat, which can be a new one. */
export function PlaceSheet({ edit, behind, silhouette, onChange, onGenerate, onCancel, onSave }: PlaceSheetProps) {
  /** Keeps the dialog filled while it closes. */
  const lastEdit = useRef(edit);
  if (edit) lastEdit.current = edit;
  const shown = lastEdit.current;
  return (
    <LookSheet
      open={!!edit}
      behind={behind}
      name="place"
      title={shown?.isNew ? 'Add a background' : 'Change background'}
      action="Save"
      canSave={!!shown && (shown.isNew || !isSameTheme(shown.look, shown.start))}
      onCancel={onCancel}
      onSave={onSave}
    >
      {(round, visit, dropPlace) => (
        <div className="bg-body">
          <BackgroundOptions
            key={round}
            name="place"
            isPlace
            startFile={shown?.file}
            draft={shown?.look ?? {}}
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

/** What a right click opens in a chat: all of its own backgrounds, over the options of the open one. */
export function ChatPlacesSheet({
  edit,
  draft,
  behind,
  silhouette,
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

  /** One dropped or pasted on another background goes there, and one beside them is a new one. */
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
