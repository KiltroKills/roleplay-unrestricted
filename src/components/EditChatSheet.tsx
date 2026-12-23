import { useEffect, useRef, useState } from 'react';
import type { Character, ChatThread, HomePage, SilhouetteId } from '../types';
import { Icon, SilhouetteSvg } from './Icons';
import { PlaceRow } from './PlaceRow';
import { Portrait } from './Portrait';
import { CHARACTER_LIMITS, MAX_CHAT_CHARACTERS, MAX_CHAT_TAGLINE } from '../data/seed';
import { greetingOf, keptTagline, plainName, type ChatEdit } from '../lib/cast';
import { cn } from '../lib/cn';
import { focusWhenShown, trapTab } from '../lib/dialog';
import { UNNAMED } from '../lib/format';
import type { PlaceDraft } from '../lib/places';

interface EditChatSheetProps {
  /** Null while closed. */
  chat: ChatThread | null;
  /** What it is called, in the quotes it is shown in. */
  name: string;
  behind: boolean;
  /** All pages, and the one this chat's tile is on. */
  pages: HomePage[];
  pageId: string;
  /** Who will be in the chat once it is saved. */
  characters: Character[];
  silhouette: SilhouetteId;
  /** The backgrounds it will have. */
  places: PlaceDraft[];
  onClose: () => void;
  onAddCharacter: () => void;
  onEditCharacter: (characterId: string) => void;
  onRemoveCharacter: (characterId: string) => void;
  /** Changes the background with this id, or adds one. */
  onOpenPlace: (id?: string, file?: File) => void;
  onChangePlaces: (update: (now: PlaceDraft[]) => PlaceDraft[]) => void;
  /** Both also hand over what was typed, so it is not lost. */
  onRestart: (chatId: string, edit: ChatEdit) => void;
  onDuplicate: (chatId: string, edit: ChatEdit) => void;
  onRemove: (chatId: string) => void;
  onSave: (chatId: string, edit: ChatEdit) => void;
}

/** Everything there is to change about one chat. */
export function EditChatSheet({
  chat,
  name: shownName,
  behind,
  pages,
  pageId,
  characters,
  silhouette,
  places,
  onClose,
  onAddCharacter,
  onEditCharacter,
  onRemoveCharacter,
  onOpenPlace,
  onChangePlaces,
  onRestart,
  onDuplicate,
  onRemove,
  onSave,
}: EditChatSheetProps) {
  const [name, setName] = useState('');
  /** Until it is typed in, the box shows the line the chat would be saved with. */
  const [tagline, setTagline] = useState<string>();
  const [greeting, setGreeting] = useState<string>();
  const [page, setPage] = useState(pageId);
  const sheetRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const isOpen = !!chat;
  const chatId = chat?.id;

  useEffect(() => {
    if (!chatId) return;
    setName(plainName(shownName));
    setTagline(undefined);
    setGreeting(undefined);
    setPage(pageId);
    openerRef.current = document.activeElement as HTMLElement | null;
    const stopFocus = focusWhenShown(() => sheetRef.current);
    return () => {
      stopFocus();
      if (openerRef.current?.isConnected) openerRef.current.focus({ preventScroll: true });
    };
  }, [chatId]);

  // A name made from the characters changes when one of them is renamed from
  // here. The box follows, unless another name was typed.
  const title = plainName(shownName);
  const givenName = useRef('');
  useEffect(() => {
    if (!chatId) return;
    const given = givenName.current;
    givenName.current = title;
    setName((now) => (now === given ? title : now));
  }, [chatId, title]);

  const edit = { name, tagline, greeting, characters, pageId: page, places };
  const submit = () => {
    if (chatId) onSave(chatId, edit);
  };

  return (
    <>
      <div
        className={cn('scrim', isOpen && 'on')}
        style={{ zIndex: 29 }}
        aria-hidden="true"
        onClick={onClose}
      />
      <section
        ref={sheetRef}
        className={cn('sheet', isOpen && 'open', behind && 'behind')}
        style={{ zIndex: 30 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-chat-title"
        aria-hidden={!isOpen}
        inert={!isOpen || behind}
        tabIndex={-1}
        data-slot="edit-chat-sheet"
        onKeyDown={(e) => trapTab(e, sheetRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={onClose}>
            Cancel
          </button>
          <h2 id="edit-chat-title">Edit chat</h2>
          <span />
        </div>

        <div className="ec-body">
          <label className="label" htmlFor="edit-chat-name">
            Chat name
          </label>
          <input
            id="edit-chat-name"
            type="text"
            className="field-input"
            placeholder={characters.map((c) => c.name).join(', ') || UNNAMED}
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />

          <label className="label" htmlFor="edit-chat-tagline">
            Tagline
          </label>
          <input
            id="edit-chat-tagline"
            type="text"
            className="field-input"
            placeholder="No tagline"
            autoComplete="off"
            maxLength={MAX_CHAT_TAGLINE}
            value={tagline ?? (chat && keptTagline(chat, characters)) ?? ''}
            onChange={(e) => setTagline(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />

          <label className="label" htmlFor="edit-chat-greeting">
            Greeting
          </label>
          <textarea
            id="edit-chat-greeting"
            className="field-textarea two-lines"
            placeholder="No greeting"
            maxLength={CHARACTER_LIMITS.greeting}
            value={greeting ?? (chat ? greetingOf(chat) : '')}
            onChange={(e) => setGreeting(e.target.value)}
          />

          {pages.length > 1 && chat?.homeTileId && (
            <div role="group" aria-labelledby="edit-chat-page">
              <span className="label ec-page" id="edit-chat-page">
                Page
              </span>
              <div className="ec-pages">
                {pages.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={cn('pg-pick', p.id === page && 'on')}
                    aria-pressed={p.id === page}
                    onClick={() => setPage(p.id)}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <ul className="ec-cast" aria-label="Characters">
            {characters.map((ch) => {
              return (
                <li key={ch.id}>
                  <div className="ec-pic">
                    <Portrait photo={ch.photo} videoId={ch.videoId} />
                    <button
                      type="button"
                      className="char-remove"
                      aria-label={`Take ${ch.name} out of this chat`}
                      onClick={() => onRemoveCharacter(ch.id)}
                    >
                      <Icon name="x" />
                    </button>
                    <button
                      type="button"
                      className="ec-pen"
                      aria-label={`Edit ${ch.name}`}
                      onClick={() => onEditCharacter(ch.id)}
                    >
                      <Icon name="pencil" />
                    </button>
                  </div>
                  <b>{ch.name}</b>
                  {ch.tagline && <span>{ch.tagline}</span>}
                </li>
              );
            })}
            {characters.length < MAX_CHAT_CHARACTERS && (
              <li>
                <button type="button" className="ec-add addf" aria-label="Add a character" onClick={onAddCharacter}>
                  <span className="sil">
                    <SilhouetteSvg id={silhouette} />
                  </span>
                  <span className="pen">
                    <Icon name="square-pen" />
                  </span>
                </button>
              </li>
            )}
          </ul>

          <span className="label" id="edit-chat-places">
            Backgrounds
          </span>
          <PlaceRow
            places={places}
            labelledBy="edit-chat-places"
            takesDrops={isOpen && !behind}
            onOpen={onOpenPlace}
            onChange={onChangePlaces}
          />
        </div>

        <div className="sheet-foot">
          <div className="ec-rows">
            <button type="button" className="ec-row" onClick={() => chatId && onRestart(chatId, edit)}>
              <Icon name="replay" />
              <span>Restart Chat</span>
              <Icon name="chev" />
            </button>
            <button type="button" className="ec-row" onClick={() => chatId && onDuplicate(chatId, edit)}>
              <Icon name="copy" />
              <span>Duplicate Chat</span>
              <Icon name="chev" />
            </button>
            <button type="button" className="ec-row red" onClick={() => chatId && onRemove(chatId)}>
              <Icon name="trash" />
              <span>Remove Chat</span>
              <Icon name="chev" />
            </button>
          </div>
          <button type="button" className="btn-primary" onClick={submit}>
            <span>Save</span>
          </button>
        </div>

        <div className="dim" aria-hidden="true" />
      </section>
    </>
  );
}
