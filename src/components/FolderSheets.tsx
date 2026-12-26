import { useEffect, useRef, useState } from 'react';
import type { Character, HomeTile } from '../types';
import { Icon } from './Icons';
import { Portrait } from './Portrait';
import { SearchField } from './SearchField';
import { cn } from '../lib/cn';
import { focusWhenShown, onEnter, trapTab } from '../lib/dialog';
import { chatsIn, namesOf, type FilledFolder } from '../lib/folders';
import { plainName } from '../lib/format';
import { PAGE_NAME_LIMIT } from '../lib/pages';

/**
 * Which window about folders is open. `move` asks which folder a chat goes to, `new` makes one that starts with this
 * chat, `edit` changes one, and `remove` asks before one is taken apart.
 */
export type FolderAsk = { what: 'move' | 'new'; tileId: string } | { what: 'edit' | 'remove'; folderId: string };

/** With fewer there is nothing to collapse. */
const LEAST = 2;
/** From this many on the chats can be searched. */
const MANY = 9;

interface FolderSheetsProps {
  ask: FolderAsk | null;
  /** The chats of the open page, and its folders. */
  tiles: HomeTile[];
  folders: FilledFolder[];
  charactersById: Record<string, Character>;
  onAsk: (next: FolderAsk | null) => void;
  /** Without a folder it comes out of the one it is in. */
  onMove: (tileId: string, folder?: FilledFolder) => void;
  /** Without an id it is a new one. */
  onSave: (folder: { id?: string; name?: string }, tileIds: string[]) => void;
  onRemove: (folderId: string) => void;
}

/** The windows about folders on Home. */
export function FolderSheets({ ask, tiles, folders, charactersById, onAsk, onMove, onSave, onRemove }: FolderSheetsProps) {
  /** Keeps a window filled while it closes. */
  const last = useRef<{ ask?: FolderAsk; visit: number; tiles: HomeTile[]; move?: HomeTile; form?: FormOf; remove?: FilledFolder }>({ visit: 0, tiles });
  const folderOf = (id: string | undefined) => folders.find((f) => f.id === id);
  const tileOf = (id: string) => tiles.find((t) => t.id === id);
  if ((ask?.what === 'new' || ask?.what === 'edit') && ask !== last.current.ask) {
    last.current.ask = ask;
    last.current.visit += 1;
  }
  if (ask?.what === 'move') last.current.move = tileOf(ask.tileId) ?? last.current.move;
  if (ask?.what === 'new') last.current.form = { start: [ask.tileId] };
  if (ask?.what === 'edit') {
    const folder = folderOf(ask.folderId);
    if (folder) last.current.form = { folder, start: folder.tiles.map((t) => t.id) };
  }
  if (ask?.what === 'remove') last.current.remove = folderOf(ask.folderId) ?? last.current.remove;
  const isForm = ask?.what === 'new' || ask?.what === 'edit';
  // Once it is saved they are in the folder, and would be gone from the list.
  if (isForm) last.current.tiles = tiles;
  const { move, form, remove, visit } = last.current;

  const moveRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLElement>(null);
  const askRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const what = ask?.what;
  useEffect(() => {
    if (!what) {
      // A card that went into a folder took its button along.
      if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
      opener.current = null;
      return;
    }
    opener.current ??= document.activeElement as HTMLElement | null;
    return focusWhenShown(() => (what === 'move' ? moveRef.current : what === 'remove' ? askRef.current : formRef.current));
  }, [what]);

  const close = () => onAsk(null);
  const from = folderOf(move?.folderId);

  return (
    <>
      <div className={cn('scrim', (what === 'move' || isForm) && 'on')} style={{ zIndex: 35 }} aria-hidden="true" onClick={close} />

      {/* Which folder a chat goes to */}
      <section
        ref={moveRef}
        className={cn('sheet', what === 'move' && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="folder-move-title"
        aria-hidden={what !== 'move'}
        inert={what !== 'move'}
        tabIndex={-1}
        data-slot="folder-move-sheet"
        onKeyDown={(e) => trapTab(e, moveRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-pad fd-move">
          <div className="sheet-nav">
            <span />
            <h2 id="folder-move-title">Move {move && plainName(move.label)}</h2>
            <span />
          </div>
          <div className="src-list">
            {folders
              .filter((f) => f !== from)
              .map((f) => (
                <button key={f.id} type="button" className="src-row" onClick={() => move && onMove(move.id, f)}>
                  <span className="src-ic">
                    <Icon name="folder" />
                  </span>
                  <span className="src-tx">
                    <b>{f.title}</b>
                    <span>{chatsIn(f)}</span>
                  </span>
                  <Icon name="chev" />
                </button>
              ))}
            {from && (
              <button type="button" className="src-row" onClick={() => move && onMove(move.id)}>
                <span className="src-ic">
                  <Icon name="circle-minus" />
                </span>
                <span className="src-tx">
                  <b>Take out of {from.title}</b>
                  <span>Back on the page</span>
                </span>
                <Icon name="chev" />
              </button>
            )}
            <button type="button" className="src-row" onClick={() => move && onAsk({ what: 'new', tileId: move.id })}>
              <span className="src-ic">
                <Icon name="plus" />
              </span>
              <span className="src-tx">
                <b>New folder</b>
                <span>Pick who else goes in it</span>
              </span>
              <Icon name="chev" />
            </button>
          </div>
          <button type="button" className="src-cancel" onClick={close}>
            Cancel
          </button>
        </div>
      </section>

      <section
        ref={formRef}
        className={cn('sheet', isForm && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="folder-form-title"
        aria-hidden={!isForm}
        inert={!isForm}
        tabIndex={-1}
        data-slot="folder-sheet"
        onKeyDown={(e) => trapTab(e, formRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={close}>
            Cancel
          </button>
          <h2 id="folder-form-title">{form?.folder ? 'Edit folder' : 'New folder'}</h2>
          <span />
        </div>
        {form && (
          <FolderForm
            // Each visit starts from what the folder is then, and it stays as it was left while the window closes.
            key={visit}
            {...form}
            tiles={last.current.tiles}
            charactersById={charactersById}
            onSave={onSave}
            onRemove={() => form.folder && onAsk({ what: 'remove', folderId: form.folder.id })}
          />
        )}
      </section>

      <div className={cn('scrim', what === 'remove' && 'on')} style={{ zIndex: 50 }} aria-hidden="true" onClick={close} />
      <div
        ref={askRef}
        className={cn('alert-dialog', what === 'remove' && 'on')}
        style={{ zIndex: 51 }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="rm-folder-title"
        aria-describedby="rm-folder-text"
        aria-hidden={what !== 'remove'}
        inert={what !== 'remove'}
        tabIndex={-1}
        data-slot="remove-folder-alert"
        onKeyDown={(e) => trapTab(e, askRef.current)}
      >
        <h3 id="rm-folder-title">Remove {remove?.title}?</h3>
        <p id="rm-folder-text">Only the folder goes. {remove?.tiles.length === 1 ? 'The chat in it stays' : 'The chats in it stay'} on the page.</p>
        <div className="al-btns">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button type="button" className="red" onClick={() => remove && onRemove(remove.id)}>
            Remove
          </button>
        </div>
      </div>
    </>
  );
}

interface FormOf {
  /** Missing for a new one. */
  folder?: FilledFolder;
  /** Who is in it as the window opens. */
  start: string[];
}

interface FolderFormProps extends FormOf {
  tiles: HomeTile[];
  charactersById: Record<string, Character>;
  onSave: FolderSheetsProps['onSave'];
  onRemove: () => void;
}

/** The name of a folder, and who of the page is in it. */
function FolderForm({ folder, start, tiles, charactersById, onSave, onRemove }: FolderFormProps) {
  const [name, setName] = useState(folder?.name ?? '');
  const [pickedIds, setPickedIds] = useState(start);
  const [query, setQuery] = useState('');
  // Those that are in it come first, and then whoever is in no folder.
  const listed = [...tiles.filter((t) => start.includes(t.id)), ...tiles.filter((t) => !start.includes(t.id) && !t.folderId)];
  const q = query.trim().toLowerCase();
  const found = q ? listed.filter((t) => t.label.toLowerCase().includes(q)) : listed;
  const picked = listed.filter((t) => pickedIds.includes(t.id));
  const least = folder ? 1 : LEAST;
  const isEnough = picked.length >= least;

  const toggle = (id: string) => setPickedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const save = () => {
    if (isEnough) onSave({ id: folder?.id, name: name.trim() || undefined }, picked.map((t) => t.id));
  };

  return (
    <>
      <div className="fd-name">
        <label className="label" htmlFor="folder-name">
          Folder name
        </label>
        <input
          id="folder-name"
          type="text"
          className="field-input"
          // What it is called when nothing is typed.
          placeholder={namesOf(folder ? picked : tiles.filter((t) => pickedIds.includes(t.id)))}
          autoComplete="off"
          maxLength={PAGE_NAME_LIMIT}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={onEnter(save)}
        />
        <span className="label" id="folder-who">
          In this folder
        </span>
      </div>

      {listed.length >= MANY && <SearchField className="pick-find" label="Search this page" value={query} onChange={setQuery} />}

      <div className="pick-scroll">
        {found.length === 0 && (
          <div className="empty-state">
            <p>Nobody on this page matches "{query.trim()}".</p>
            <button type="button" className="empty-action" onClick={() => setQuery('')}>
              Clear search
            </button>
          </div>
        )}
        <div className="pick-grid" role="group" aria-labelledby="folder-who">
          {found.map((tile) => {
            const isPicked = pickedIds.includes(tile.id);
            return (
              <button
                key={tile.id}
                type="button"
                className={cn('pick-tile', isPicked && 'sel')}
                aria-pressed={isPicked}
                onClick={() => toggle(tile.id)}
              >
                {tile.photos[0] && <Portrait photo={tile.photos[0]} videoId={charactersById[tile.characterIds[0]]?.videoId} />}
                <span className="nm">{plainName(tile.label)}</span>
                <span className="chk" aria-hidden="true">
                  <Icon name="check" />
                </span>
              </button>
            );
          })}
        </div>
        <p className="cf-hint" role="status">
          {!isEnough &&
            (listed.length < least ? 'Everyone else on this page is in a folder already, or there is nobody else.' : folder ? 'Pick at least one.' : 'Pick at least two.')}
        </p>
      </div>

      <div className="sheet-foot">
        {folder && (
          <div className="ec-rows">
            <button type="button" className="ec-row red" onClick={onRemove}>
              <Icon name="trash" />
              <span>Remove Folder</span>
              <Icon name="chev" />
            </button>
          </div>
        )}
        <button type="button" className={cn('btn-primary', !isEnough && 'off')} disabled={!isEnough} onClick={save}>
          <span>{folder ? 'Save' : 'Create folder'}</span>
        </button>
      </div>
    </>
  );
}
