import { useEffect, useRef, useState } from 'react';
import type { Character, SilhouetteId } from '../types';
import { GemIcon, Icon, SilhouetteSvg } from './Icons';
import { getImageDims } from '../data/assets';
import { COST } from '../data/seed';
import { cn } from '../lib/cn';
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
  const [step, setStep] = useState<'recents' | 'details'>('recents');
  const [selectedPhoto, setSelectedPhoto] = useState<string>('');
  const [charName, setCharName] = useState('');
  const [charPersona, setCharPersona] = useState('');
  const [fadeTop, setFadeTop] = useState(false);
  const [fadeBottom, setFadeBottom] = useState(false);
  const [description, setDescription] = useState('');
  const [references, setReferences] = useState<{ id: string; src: string }[]>([]);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  /** The photo in the form came from Generate, so Back returns there. */
  const [isGenerated, setIsGenerated] = useState(false);
  const generateTimer = useRef<number | null>(null);
  const referenceInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const personaRef = useRef<HTMLTextAreaElement>(null);
  const directFileUploadRef = useRef(false);

  useEffect(() => {
    if (mode === 'picker') {
      if (directFileUploadRef.current) {
        directFileUploadRef.current = false;
      } else {
        setStep('recents');
        setSelectedPhoto('');
        setCharName('');
        setCharPersona('');
        setFadeTop(false);
        setFadeBottom(false);
      }
    } else if (mode === 'closed') {
      directFileUploadRef.current = false;
      setDescription('');
      setReferences([]);
      setIsGenerated(false);
      setStep('recents');
      setSelectedPhoto('');
      setCharName('');
      setCharPersona('');
      setFadeTop(false);
      setFadeBottom(false);
    }
    // Leaving the page stops a photo that is still being made.
    return () => {
      if (generateTimer.current) window.clearTimeout(generateTimer.current);
      generateTimer.current = null;
      setGenerating(false);
      setGenError('');
    };
  }, [mode]);

  const updateScrollFades = () => {
    const el = personaRef.current;
    if (!el) return;
    const over = el.scrollHeight - el.clientHeight;
    setFadeTop(over > 2 && el.scrollTop > 2);
    setFadeBottom(over > 2 && el.scrollTop < over - 2);
  };

  useEffect(() => {
    updateScrollFades();
  }, [charPersona, step]);

  const openDetails = (photo: string) => {
    setSelectedPhoto(photo);
    setCharName('');
    setCharPersona('');
    setFadeTop(false);
    setFadeBottom(false);
    setStep('details');
    if (mode !== 'picker') {
      directFileUploadRef.current = true;
      onChooseLibrary();
    }
  };

  const handleOpenFileSelector = () => {
    fileInputRef.current?.click();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIsGenerated(false);
        openDetails(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddCharacter = () => {
    const trimmed = charName.trim();
    if (!trimmed || !selectedPhoto) return;
    const newChar: Character = {
      id: `char-${Date.now()}`,
      name: trimmed,
      photo: selectedPhoto,
      face: selectedPhoto,
      persona: charPersona.trim() || `Expressive, distinct character named ${trimmed}.`,
      isUserCreated: true,
    };
    onCreateCharacter(newChar);
  };

  const handleAddReferences = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, MAX_REFERENCES - references.length);
    e.target.value = '';
    setGenError('');
    const photos = await Promise.all(files.map((file) => readPhoto(file).catch(() => null)));
    const added = photos.flatMap((src) => (src ? [{ id: crypto.randomUUID(), src }] : []));
    if (added.length < files.length) setGenError('That file could not be opened. Try a JPG or PNG.');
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

  const previewDims = getImageDims(selectedPhoto);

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

          <button type="button" className="src-cancel" onClick={onCloseAll}>
            Cancel
          </button>
        </div>
      </section>

      {/* Photo Picker + New Character Two-Step Sheet */}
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
        aria-label={step === 'recents' ? 'Choose a photo' : 'New character'}
        aria-hidden={mode !== 'picker'}
        inert={mode !== 'picker'}
        data-slot="picker-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="picker-viewport">
          <div className={cn('picker-track', step === 'details' && 'step2')}>
            {/* Panel 1: Recents Photo Grid */}
            <div className="picker-panel">
              <div className="sheet-nav">
                <button type="button" className="nav-btn" onClick={onCloseAll}>
                  Cancel
                </button>
                <h2>Recents</h2>
                <span />
              </div>

              <div className="photos-scroll">
                <div className="photos">
                  <button
                    type="button"
                    className="photo-upload-tile"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Icon name="image-plus" />
                    <span>Upload file</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Panel 2: New Character Form */}
            <div className="picker-panel">
              <div className="sheet-nav">
                <button
                  type="button"
                  className="nav-btn"
                  onClick={isGenerated ? onChooseGenerate : onBackToSource}
                >
                  Back
                </button>
                <h2>New character</h2>
                <span />
              </div>

              {selectedPhoto && (
                <div className="char-preview">
                  <img
                    src={selectedPhoto}
                    alt={charName || 'Selected character portrait'}
                    width={previewDims.width}
                    height={previewDims.height}
                  />
                </div>
              )}

              <div className="name-form">
                <label className="label" htmlFor="new-char-name">
                  Name
                </label>
                <input
                  id="new-char-name"
                  type="text"
                  className="field-input name-field"
                  placeholder="What should we call them?"
                  value={charName}
                  onChange={(e) => setCharName(e.target.value)}
                />

                <label className="label" htmlFor="new-char-persona">
                  Personality
                </label>
                <div className="grow-wrap">
                  <textarea
                    id="new-char-persona"
                    ref={personaRef}
                    className={cn(
                      'grow-textarea',
                      fadeTop && 'fade-t',
                      fadeBottom && 'fade-b',
                    )}
                    placeholder="Describe their personality"
                    value={charPersona}
                    onChange={(e) => setCharPersona(e.target.value)}
                    onScroll={updateScrollFades}
                  />
                </div>
              </div>

              <div className="sheet-foot">
                <button
                  type="button"
                  className={cn('btn-primary', charName.trim().length === 0 && 'off')}
                  disabled={charName.trim().length === 0}
                  onClick={handleAddCharacter}
                >
                  Add character
                </button>
              </div>
            </div>
          </div>
        </div>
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
