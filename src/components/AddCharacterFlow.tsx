import { useEffect, useRef, useState } from 'react';
import type { Character, SilhouetteId } from '../types';
import {
  CharacterForm,
  draftOf,
  emptyDraft,
  plainPersona,
  type CharacterDraft,
} from './CharacterForm';
import { Icon, SilhouetteSvg } from './Icons';
import { PhotoSource } from './PhotoSource';
import { getImageDims } from '../data/assets';
import { MAX_CHAT_CHARACTERS } from '../data/seed';
import { cn } from '../lib/cn';
import { focusWhenShown } from '../lib/dialog';
import { drawPortrait } from '../lib/photo';

/**
 * `choose` offers a new or an existing character, `existing` lists the ones
 * there are, and `form` makes a new one. `source` and `generate` open on top
 * of the form to give it a photo.
 */
export type AddCharacterMode = 'closed' | 'choose' | 'existing' | 'form' | 'source' | 'generate';

interface AddCharacterFlowProps {
  mode: AddCharacterMode;
  isDesktop: boolean;
  gems: number;
  silhouette: SilhouetteId;
  /** The character the form changes. Without one it makes a new one. */
  editing?: Character;
  /** Opened for a chat, so the form goes back to the new-or-existing choice. */
  offersExisting: boolean;
  /** Characters that can still join the chat, and how many of them it has room for. */
  existing: Character[];
  room: number;
  onModeChange: (mode: AddCharacterMode) => void;
  onNeedGems: () => void;
  /** Called once the photo is there, so leaving early costs nothing. */
  onPayForPhoto: () => void;
  onCreateCharacter: (char: Character) => void;
  onSaveCharacter: (char: Character) => void;
  onPickExisting: (chars: Character[]) => void;
}

export function AddCharacterFlow({
  mode,
  isDesktop,
  gems,
  silhouette,
  editing,
  offersExisting,
  existing,
  room,
  onModeChange,
  onNeedGems,
  onPayForPhoto,
  onCreateCharacter,
  onSaveCharacter,
  onPickExisting,
}: AddCharacterFlowProps) {
  const [selectedPhoto, setSelectedPhoto] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [draft, setDraft] = useState<CharacterDraft>(emptyDraft);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const chooseRef = useRef<HTMLElement>(null);
  const existingRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLElement>(null);
  /** What opened the flow, to give the focus back to. */
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (mode !== 'closed') return;
    setSelectedPhoto('');
    setPhotoError('');
    setDraft(emptyDraft());
    setPickedIds([]);
  }, [mode]);

  // The keyboard starts in whichever sheet is on top, and goes back to what
  // opened the flow at the end. The photo sheets look after their own.
  const previousMode = useRef(mode);
  useEffect(() => {
    const from = previousMode.current;
    previousMode.current = mode;
    if (from === mode) return;
    if (from === 'closed') {
      openerRef.current = document.activeElement as HTMLElement | null;
      if (editing) {
        setSelectedPhoto(editing.photo);
        setDraft(draftOf(editing));
      }
    }
    if (mode === 'closed') {
      openerRef.current?.focus({ preventScroll: true });
      return;
    }
    if (mode === 'source' || mode === 'generate' || from === 'source' || from === 'generate') return;
    return focusWhenShown(() =>
      mode === 'choose' ? chooseRef.current : mode === 'existing' ? existingRef.current : formRef.current,
    );
  }, [mode]);

  const close = () => onModeChange('closed');

  const handleAddCharacter = () => {
    const name = draft.name.trim();
    if (!name) return;
    // With no photo the character keeps the silhouette the form shows.
    const photo = selectedPhoto || drawPortrait(silhouette);
    if (!photo) {
      setPhotoError('Add a photo first.');
      return;
    }
    const greetings = draft.greetings.map((g) => g.text.trim()).filter(Boolean);
    const fields = {
      name,
      photo,
      persona: draft.description.trim() || plainPersona(name),
      tagline: draft.tagline.trim() || undefined,
      greetings: greetings.length > 0 ? [...new Set(greetings)] : undefined,
      aiGreeting: draft.aiGreeting || undefined,
      voiceId: draft.voiceId,
      tags: draft.tags.length > 0 ? draft.tags : undefined,
    };
    if (editing) {
      onSaveCharacter({ ...editing, ...fields, face: photo === editing.photo ? editing.face : photo });
    } else {
      onCreateCharacter({ ...fields, id: `char-${Date.now()}`, face: photo, isUserCreated: true });
    }
  };

  const togglePick = (id: string) => {
    setPickedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < room ? [...prev, id] : prev,
    );
  };

  const handlePickExisting = () => {
    const chosen = pickedIds.flatMap((id) => existing.find((c) => c.id === id) ?? []);
    if (chosen.length > 0) onPickExisting(chosen);
  };

  const isFormOpen = mode === 'form' || mode === 'source' || mode === 'generate';
  const isFull = pickedIds.length >= room;

  return (
    <>
      {/* New chat: a new character or one there already is */}
      <div
        className={cn('scrim', mode === 'choose' && 'on')}
        style={{ zIndex: 35 }}
        aria-hidden="true"
        onClick={close}
      />
      <section
        ref={chooseRef}
        className={cn('sheet', mode === 'choose' && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-choose-title"
        aria-hidden={mode !== 'choose'}
        inert={mode !== 'choose'}
        tabIndex={-1}
        data-slot="choose-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-pad">
          <div className="sheet-nav">
            <span />
            <h2 id="add-choose-title">Add a character</h2>
            <span />
          </div>

          <div className="src-list">
            <button type="button" className="src-row" onClick={() => onModeChange('form')}>
              <span className="src-ic">
                <Icon name="plus" />
              </span>
              <span className="src-tx">
                <b>Make new</b>
                <span>Give them a photo, a name and a story</span>
              </span>
              <Icon name="chev" />
            </button>

            <button
              type="button"
              className="src-row"
              disabled={existing.length === 0}
              onClick={() => onModeChange('existing')}
            >
              <span className="src-ic">
                <Icon name="users" />
              </span>
              <span className="src-tx">
                <b>Choose existing</b>
                <span>
                  {existing.length > 0
                    ? 'Pick from the characters you have made'
                    : room < MAX_CHAT_CHARACTERS
                      ? 'All your characters are in this chat'
                      : 'You have not made any yet'}
                </span>
              </span>
              <Icon name="chev" />
            </button>
          </div>

          <button type="button" className="src-cancel" onClick={close}>
            Cancel
          </button>
        </div>
      </section>

      {/* The characters there already are */}
      <div
        className={cn('scrim', mode === 'existing' && 'on')}
        style={{ zIndex: 35 }}
        aria-hidden="true"
        onClick={close}
      />
      <section
        ref={existingRef}
        className={cn('sheet', mode === 'existing' && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-existing-title"
        aria-hidden={mode !== 'existing'}
        inert={mode !== 'existing'}
        tabIndex={-1}
        data-slot="existing-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={() => onModeChange('choose')}>
            Back
          </button>
          <h2 id="add-existing-title">Choose existing</h2>
          <span />
        </div>

        <div className="pick-scroll">
          <div className="pick-grid">
            {(mode === 'choose' || mode === 'existing') &&
              existing.map((ch) => {
                const dims = getImageDims(ch.photo);
                const isPicked = pickedIds.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    className={cn('pick-tile', isPicked && 'sel')}
                    aria-pressed={isPicked}
                    disabled={isFull && !isPicked}
                    onClick={() => togglePick(ch.id)}
                  >
                    <img
                      src={ch.photo}
                      alt=""
                      width={dims.width}
                      height={dims.height}
                      decoding="async"
                    />
                    <span className="nm">{ch.name}</span>
                    <span className="chk" aria-hidden="true">
                      <Icon name="check" />
                    </span>
                  </button>
                );
              })}
          </div>
          <p className="cf-hint" role="status">
            {isFull && existing.length > room && `A chat has up to ${MAX_CHAT_CHARACTERS} characters.`}
          </p>
        </div>

        <div className="sheet-foot">
          <button
            type="button"
            className={cn('btn-primary', pickedIds.length === 0 && 'off')}
            disabled={pickedIds.length === 0}
            onClick={handlePickExisting}
          >
            {pickedIds.length > 1 ? `Add ${pickedIds.length} to chat` : 'Add to chat'}
          </button>
        </div>
      </section>

      {/* New character form */}
      <div
        className={cn('scrim', isFormOpen && 'on')}
        style={{ zIndex: 35 }}
        aria-hidden="true"
        onClick={close}
      />
      <section
        ref={formRef}
        className={cn('sheet page', isFormOpen && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? 'Edit character' : 'New character'}
        aria-hidden={mode !== 'form'}
        inert={mode !== 'form'}
        tabIndex={-1}
        data-slot="character-form-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <CharacterForm
          key={mode === 'closed' ? 'closed' : 'open'}
          isEditing={!!editing}
          photo={selectedPhoto}
          silhouette={silhouette}
          draft={draft}
          photoError={mode === 'form' ? photoError : ''}
          onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
          onBack={() => onModeChange(offersExisting ? 'choose' : 'closed')}
          onChangePhoto={() => {
            setPhotoError('');
            onModeChange('source');
          }}
          onSubmit={handleAddCharacter}
        />
      </section>

      {/* Where its photo comes from. Starts afresh for each new character. */}
      <PhotoSource
        key={mode === 'closed' ? 'photo-closed' : 'photo-open'}
        step={mode === 'source' || mode === 'generate' ? mode : 'closed'}
        name="character"
        title="Add a character"
        isDesktop={isDesktop}
        gems={gems}
        describeLabel="Describe them"
        placeholder="Woman in her late 20s, short black bob, leather jacket, rooftop bar at night"
        slotArt={<SilhouetteSvg id={silhouette} />}
        draw={() => drawPortrait(silhouette)}
        onStepChange={(step) => onModeChange(step === 'closed' ? 'form' : step)}
        onNeedGems={onNeedGems}
        onPay={onPayForPhoto}
        onPhoto={(src) => {
          setSelectedPhoto(src);
          setPhotoError('');
          onModeChange('form');
        }}
      />
    </>
  );
}
