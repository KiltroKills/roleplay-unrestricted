import { useEffect, useRef, useState } from 'react';
import type { Character, SilhouetteId } from '../types';
import { CharacterForm, emptyDraft, type CharacterDraft } from './CharacterForm';
import { GemIcon, Icon, SilhouetteSvg } from './Icons';
import { getImageDims } from '../data/assets';
import { COST } from '../data/seed';
import { cn } from '../lib/cn';
import { nextId } from '../lib/id';
import { drawPortrait, readPhoto } from '../lib/photo';

const MAX_REFERENCES = 4;

interface AddCharacterFlowProps {
  mode: 'closed' | 'source' | 'picker' | 'generate';
  isDesktop: boolean;
  gems: number;
  silhouette: SilhouetteId;
  onCloseAll: () => void;
  onChooseLibrary: () => void;
  onBackToSource: () => void;
  onChooseGenerate: () => void;
  onNeedGems: () => void;
  /** Called once the photo is there, so leaving early costs nothing. */
  onPayForPhoto: () => void;
  onCreateCharacter: (char: Character) => void;
}

export function AddCharacterFlow({
  mode,
  isDesktop,
  gems,
  silhouette,
  onCloseAll,
  onChooseLibrary,
  onBackToSource,
  onChooseGenerate,
  onNeedGems,
  onPayForPhoto,
  onCreateCharacter,
}: AddCharacterFlowProps) {
  const [selectedPhoto, setSelectedPhoto] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [draft, setDraft] = useState<CharacterDraft>(emptyDraft);
  const [description, setDescription] = useState('');
  const [references, setReferences] = useState<{ id: string; src: string }[]>([]);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  /** The photo in the form came from Generate, so Back returns there. */
  const [isGenerated, setIsGenerated] = useState(false);
  const generateTimer = useRef<number | null>(null);
  const referenceInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    if (mode === 'closed') {
      setDescription('');
      setReferences([]);
      setIsGenerated(false);
      setSelectedPhoto('');
      setPhotoError('');
      setDraft(emptyDraft());
    }
    // Leaving the page stops a photo that is still being made.
    return () => {
      if (generateTimer.current) window.clearTimeout(generateTimer.current);
      generateTimer.current = null;
      setGenerating(false);
      setGenError('');
    };
  }, [mode]);

  /** Going back for another photo keeps what was already typed. */
  const openDetails = (photo: string) => {
    setSelectedPhoto(photo);
    setPhotoError('');
    if (mode !== 'picker') onChooseLibrary();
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
    setIsGenerated(false);
    openDetails(photo);
  };

  const handleAddCharacter = () => {
    const name = draft.name.trim();
    if (!name || !selectedPhoto) return;
    const greetings = draft.greetings.map((g) => g.text.trim()).filter(Boolean);
    onCreateCharacter({
      id: `char-${Date.now()}`,
      name,
      photo: selectedPhoto,
      face: selectedPhoto,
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
      setIsGenerated(true);
      openDetails(photo);
    }, 1500);
  };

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

      {/* Source Selection Sheet */}
      <div
        className={cn('scrim', mode === 'source' && 'on')}
        style={{ zIndex: 37 }}
        aria-hidden="true"
        onClick={onCloseAll}
      />
      <section
        className={cn('sheet', mode === 'source' && 'open')}
        style={{ zIndex: 38 }}
        role="dialog"
        aria-modal="true"
        aria-label="Add a character"
        aria-hidden={mode !== 'source'}
        inert={mode !== 'source'}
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

            <button type="button" className="src-row" onClick={onChooseGenerate}>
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

          <button type="button" className="src-cancel" onClick={onCloseAll}>
            Cancel
          </button>
        </div>
      </section>

      {/* New character form */}
      <div
        className={cn('scrim', mode === 'picker' && 'on')}
        style={{ zIndex: 35 }}
        aria-hidden="true"
        onClick={onCloseAll}
      />
      <section
        className={cn('sheet page', mode === 'picker' && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-label="New character"
        aria-hidden={mode !== 'picker'}
        inert={mode !== 'picker'}
        data-slot="picker-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <CharacterForm
          key={mode === 'closed' ? 'closed' : 'open'}
          photo={selectedPhoto}
          silhouette={silhouette}
          draft={draft}
          photoError={mode === 'picker' ? photoError : ''}
          onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
          onBack={isGenerated ? onChooseGenerate : onBackToSource}
          onChangePhoto={handleOpenFileSelector}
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
        style={{ zIndex: 35 }}
        aria-hidden="true"
        onClick={onCloseAll}
      />
      <section
        className={cn('sheet page', mode === 'generate' && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-label="Upload Reference Photos"
        aria-hidden={mode !== 'generate'}
        inert={mode !== 'generate'}
        data-slot="generate-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={onBackToSource}>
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
