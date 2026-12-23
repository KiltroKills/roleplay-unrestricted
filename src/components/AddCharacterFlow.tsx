import { useEffect, useRef, useState } from 'react';
import type { Character, SilhouetteId } from '../types';
import { CharacterForm, emptyDraft, type CharacterDraft } from './CharacterForm';
import { GemIcon, Icon, SilhouetteSvg } from './Icons';
import { getImageDims } from '../data/assets';
import { COST, MAX_CHAT_CHARACTERS } from '../data/seed';
import { cn } from '../lib/cn';
import { focusWhenShown } from '../lib/dialog';
import { nextId } from '../lib/id';
import { drawPortrait, readPhoto } from '../lib/photo';

const MAX_REFERENCES = 4;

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
  /** Opened from New chat, so the form goes back to the new-or-existing choice. */
  offersExisting: boolean;
  /** Characters that can still join the chat, and how many of them it has room for. */
  existing: Character[];
  room: number;
  onModeChange: (mode: AddCharacterMode) => void;
  onNeedGems: () => void;
  /** Called once the photo is there, so leaving early costs nothing. */
  onPayForPhoto: () => void;
  onCreateCharacter: (char: Character) => void;
  onPickExisting: (chars: Character[]) => void;
}

export function AddCharacterFlow({
  mode,
  isDesktop,
  gems,
  silhouette,
  offersExisting,
  existing,
  room,
  onModeChange,
  onNeedGems,
  onPayForPhoto,
  onCreateCharacter,
  onPickExisting,
}: AddCharacterFlowProps) {
  const [selectedPhoto, setSelectedPhoto] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [draft, setDraft] = useState<CharacterDraft>(emptyDraft);
  const [description, setDescription] = useState('');
  const [references, setReferences] = useState<{ id: string; src: string }[]>([]);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const generateTimer = useRef<number | null>(null);
  const referenceInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chooseRef = useRef<HTMLElement>(null);
  const existingRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLElement>(null);
  const sourceRef = useRef<HTMLElement>(null);
  const generateRef = useRef<HTMLElement>(null);
  /** What opened the flow, to give the focus back to. */
  const openerRef = useRef<HTMLElement | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    if (mode === 'closed') {
      setDescription('');
      setReferences([]);
      setSelectedPhoto('');
      setPhotoError('');
      setDraft(emptyDraft());
      setPickedIds([]);
    }
    // Leaving the page stops a photo that is still being made.
    return () => {
      if (generateTimer.current) window.clearTimeout(generateTimer.current);
      generateTimer.current = null;
      setGenerating(false);
      setGenError('');
    };
  }, [mode]);

  // The keyboard starts in whichever sheet is on top. After a photo is chosen it
  // goes back to the photo button, and at the end to what opened the flow.
  const previousMode = useRef(mode);
  useEffect(() => {
    const from = previousMode.current;
    previousMode.current = mode;
    if (from === mode) return;
    if (from === 'closed') openerRef.current = document.activeElement as HTMLElement | null;
    if (mode === 'closed') {
      openerRef.current?.focus({ preventScroll: true });
      return;
    }
    return focusWhenShown(() => {
      if (mode === 'choose') return chooseRef.current;
      if (mode === 'existing') return existingRef.current;
      if (mode === 'source') return sourceRef.current;
      if (mode === 'generate') return generateRef.current;
      const hadPhotoSheet = from === 'source' || from === 'generate';
      return hadPhotoSheet
        ? (formRef.current?.querySelector<HTMLElement>('.cf-photo') ?? null)
        : formRef.current;
    });
  }, [mode]);

  const close = () => onModeChange('closed');

  const showPhoto = (photo: string) => {
    setSelectedPhoto(photo);
    setPhotoError('');
    onModeChange('form');
  };

  const openSource = () => {
    setPhotoError('');
    onModeChange('source');
  };

  const handleOpenFileSelector = () => {
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError('');
    const photo = await readPhoto(file).catch(() => null);
    // Closed while the file was being read.
    if (modeRef.current === 'closed') return;
    if (!photo) {
      setPhotoError('That file could not be opened. Try a JPG or PNG.');
      return;
    }
    showPhoto(photo);
  };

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
    onCreateCharacter({
      id: `char-${Date.now()}`,
      name,
      photo,
      face: photo,
      persona: draft.description.trim() || `Expressive, distinct character named ${name}.`,
      tagline: draft.tagline.trim() || undefined,
      greetings: greetings.length > 0 ? [...new Set(greetings)] : undefined,
      aiGreeting: draft.aiGreeting || undefined,
      voiceId: draft.voiceId,
      tags: draft.tags.length > 0 ? draft.tags : undefined,
      isUserCreated: true,
    });
  };

  const handleAddReferences = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, MAX_REFERENCES - references.length);
    e.target.value = '';
    setGenError('');
    const photos = await Promise.all(files.map((file) => readPhoto(file).catch(() => null)));
    const added = photos.flatMap((src) => (src ? [{ id: nextId(), src }] : []));
    // Closed while the files were being read.
    if (modeRef.current === 'closed') return;
    const failed = files.length - added.length;
    if (failed > 0) {
      const which = files.length === 1 ? 'That file' : `${failed} of ${files.length} files`;
      setGenError(`${which} could not be opened. Try a JPG or PNG.`);
    }
    setReferences((prev) => [...prev, ...added].slice(0, MAX_REFERENCES));
  };

  const canGenerate = description.trim().length > 0 && !generating;

  // Runs in the page: a reference photo stands in for the result, or a drawn
  // portrait when there is none.
  const handleGenerate = () => {
    if (!canGenerate) return;
    if (gems < COST.generate) {
      setGenError(`You need ${COST.generate - gems} more gems to generate a photo.`);
      onNeedGems();
      return;
    }
    setGenError('');
    setGenerating(true);
    generateTimer.current = window.setTimeout(() => {
      generateTimer.current = null;
      setGenerating(false);
      const photo = references[0]?.src ?? drawPortrait(silhouette);
      if (!photo) {
        setGenError('Something went wrong. No gems were used. Try again.');
        return;
      }
      onPayForPhoto();
      showPhoto(photo);
    }, 1500);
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
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Upload a photo"
        onChange={handleFileUpload}
      />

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

      {/* New character: where its photo comes from */}
      <div
        className={cn('scrim', mode === 'source' && 'on')}
        style={{ zIndex: 37 }}
        aria-hidden="true"
        onClick={() => onModeChange('form')}
      />
      <section
        ref={sourceRef}
        className={cn('sheet', mode === 'source' && 'open')}
        style={{ zIndex: 38 }}
        role="dialog"
        aria-modal="true"
        aria-label="Add a character"
        aria-hidden={mode !== 'source'}
        inert={mode !== 'source'}
        tabIndex={-1}
        data-slot="source-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-pad">
          <div className="sheet-nav">
            <span />
            <h2>Add a character</h2>
            <span />
          </div>

          <div className="src-list">
            <button type="button" className="src-row" onClick={handleOpenFileSelector}>
              <span className="src-ic">
                <Icon name="image" />
              </span>
              <span className="src-tx">
                <b>Photo Library</b>
                <span>
                  {isDesktop
                    ? 'Upload a new photo from your computer'
                    : 'Upload a new photo from your iPhone'}
                </span>
              </span>
              <Icon name="chev" />
            </button>

            <button type="button" className="src-row" onClick={() => onModeChange('generate')}>
              <span className="src-ic">
                <Icon name="wand" className="wand" />
              </span>
              <span className="src-tx">
                <b>Generate</b>
                <span>Make a new photo with AI</span>
              </span>
              <span className="src-cost" aria-label={`${COST.generate} gems`}>
                <GemIcon />
                {COST.generate}
              </span>
              <Icon name="chev" />
            </button>
          </div>
          <div role="status">
            {mode === 'source' && photoError && <p className="gen-error">{photoError}</p>}
          </div>

          <button type="button" className="src-cancel" onClick={() => onModeChange('form')}>
            Cancel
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
        aria-label="New character"
        aria-hidden={mode !== 'form'}
        inert={mode !== 'form'}
        tabIndex={-1}
        data-slot="character-form-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <CharacterForm
          key={mode === 'closed' ? 'closed' : 'open'}
          photo={selectedPhoto}
          silhouette={silhouette}
          draft={draft}
          photoError={mode === 'form' ? photoError : ''}
          onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
          onBack={() => onModeChange(offersExisting ? 'choose' : 'closed')}
          onChangePhoto={openSource}
          onSubmit={handleAddCharacter}
        />
      </section>

      {/* Generate: reference photos and a description */}
      <input
        ref={referenceInputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        aria-label="Upload reference photos"
        tabIndex={-1}
        onChange={handleAddReferences}
      />
      <div
        className={cn('scrim', mode === 'generate' && 'on')}
        style={{ zIndex: 37 }}
        aria-hidden="true"
        onClick={() => onModeChange('form')}
      />
      <section
        ref={generateRef}
        className={cn('sheet page', mode === 'generate' && 'open')}
        style={{ zIndex: 38 }}
        role="dialog"
        aria-modal="true"
        aria-label="Upload Reference Photos"
        aria-hidden={mode !== 'generate'}
        inert={mode !== 'generate'}
        tabIndex={-1}
        data-slot="generate-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={openSource}>
            Back
          </button>
          <h2>Upload Reference Photos</h2>
          <span />
        </div>

        <div className="form-body gen-form">
          <div className="char-row">
            {references.map((photo, i) => {
              const dims = getImageDims(photo.src);
              return (
                <div key={photo.id} className="char-card">
                  <img
                    src={photo.src}
                    alt={`Reference photo ${i + 1}`}
                    width={dims.width}
                    height={dims.height}
                    decoding="async"
                  />
                  <button
                    type="button"
                    className="char-remove"
                    aria-label={`Remove reference photo ${i + 1}`}
                    disabled={generating}
                    onClick={() => setReferences((prev) => prev.filter((p) => p.id !== photo.id))}
                  >
                    <Icon name="x" />
                  </button>
                </div>
              );
            })}

            {references.length < MAX_REFERENCES && (
              <button
                type="button"
                className="char-slot add addf"
                aria-label="Add reference photos"
                disabled={generating}
                onClick={() => referenceInputRef.current?.click()}
              >
                <span className="sil">
                  <SilhouetteSvg id={silhouette} />
                </span>
                <span className="pen">
                  <Icon name="square-pen" />
                </span>
              </button>
            )}
          </div>

          <label className="label" htmlFor="generate-description">
            Describe them
          </label>
          <textarea
            id="generate-description"
            className="field-textarea"
            placeholder="Woman in her late 20s, short black bob, leather jacket, rooftop bar at night"
            maxLength={1000}
            value={description}
            readOnly={generating}
            onChange={(e) => {
              setDescription(e.target.value);
              setGenError('');
            }}
          />
          <div role="status">{genError && <p className="gen-error">{genError}</p>}</div>
        </div>

        <div className="sheet-foot">
          <button
            type="button"
            className={cn(
              'btn-primary gen-go',
              description.trim().length === 0 && 'off',
              generating && 'loading',
            )}
            disabled={!canGenerate}
            onClick={handleGenerate}
          >
            {generating ? (
              <span className="spin" aria-label="Generating the photo" />
            ) : (
              <>
                Generate
                <span className="cost">
                  <GemIcon />
                  {COST.generate}
                </span>
              </>
            )}
          </button>
        </div>
      </section>
    </>
  );
}
