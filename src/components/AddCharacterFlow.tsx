import { useEffect, useRef, useState } from 'react';
import type { Character } from '../types';
import { Icon } from './Icons';
import { getImageDims, RECENTS_PHOTOS } from '../data/assets';
import { cn } from '../lib/cn';

interface AddCharacterFlowProps {
  mode: 'closed' | 'source' | 'picker' | 'uploads';
  isDesktop: boolean;
  previousUploads: Character[];
  onCloseAll: () => void;
  onChooseLibrary: () => void;
  onBackToSource: () => void;
  onChooseUploads: () => void;
  onCreateCharacter: (char: Character) => void;
  onPickUploads: (chars: Character[]) => void;
}

export function AddCharacterFlow({
  mode,
  isDesktop,
  previousUploads,
  onCloseAll,
  onChooseLibrary,
  onBackToSource,
  onChooseUploads,
  onCreateCharacter,
  onPickUploads,
}: AddCharacterFlowProps) {
  const [step, setStep] = useState<'recents' | 'details'>('recents');
  const [selectedPhoto, setSelectedPhoto] = useState<string>('');
  const [charName, setCharName] = useState('');
  const [charPersona, setCharPersona] = useState('');
  const [fadeTop, setFadeTop] = useState(false);
  const [fadeBottom, setFadeBottom] = useState(false);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  // The sheet is always in the page, so its photos wait for the first open.
  const [uploadsOpened, setUploadsOpened] = useState(false);
  const showUploads = uploadsOpened || mode === 'uploads';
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
    } else if (mode === 'uploads') {
      setUploadsOpened(true);
      setPickedIds([]);
    } else if (mode === 'closed') {
      directFileUploadRef.current = false;
      setStep('recents');
      setSelectedPhoto('');
      setCharName('');
      setCharPersona('');
      setFadeTop(false);
      setFadeBottom(false);
    }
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

  const handleSelectPhoto = (src: string) => {
    setSelectedPhoto(src);
    setStep('details');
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
        setSelectedPhoto(reader.result);
        setCharName('');
        setCharPersona('');
        setFadeTop(false);
        setFadeBottom(false);
        setStep('details');
        if (mode !== 'picker') {
          directFileUploadRef.current = true;
          onChooseLibrary();
        }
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

  const toggleUploadPick = (id: string) => {
    setPickedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleConfirmUploads = () => {
    const chosen = previousUploads.filter((c) => pickedIds.includes(c.id));
    if (chosen.length === 0) return;
    onPickUploads(chosen);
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

            <button type="button" className="src-row" onClick={onChooseUploads}>
              <span className="src-ic">
                <Icon name="users" />
              </span>
              <span className="src-tx">
                <b>Previous uploads</b>
                <span>Photos you have uploaded before</span>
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
                  {RECENTS_PHOTOS.map((p) => {
                    const dims = getImageDims(p.src);
                    const isSel = selectedPhoto === p.src;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={cn('photo', isSel && 'sel')}
                        aria-label={`Choose ${p.label}`}
                        onClick={() => handleSelectPhoto(p.src)}
                      >
                        <img
                          src={p.src}
                          alt={p.label}
                          width={dims.width}
                          height={dims.height}
                          decoding="async"
                        />
                        <span className="chk" aria-hidden="true">
                          <Icon name="check" />
                        </span>
                      </button>
                    );
                  })}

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
                  onClick={onBackToSource}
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

      {/* Previous Uploads Multi-Select Gallery */}
      <div
        className={cn('scrim', mode === 'uploads' && 'on')}
        style={{ zIndex: 35 }}
        aria-hidden="true"
        onClick={onCloseAll}
      />
      <section
        className={cn('sheet', mode === 'uploads' && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-label="Choose characters"
        aria-hidden={mode !== 'uploads'}
        inert={mode !== 'uploads'}
        data-slot="uploads-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={onCloseAll}>
            Cancel
          </button>
          <h2>Characters</h2>
          <span />
        </div>

        <div className="pop-scroll">
          <div className="pop-grid">
            {showUploads && previousUploads.map((ch) => {
              const dims = getImageDims(ch.photo);
              const isSel = pickedIds.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={cn('pop-tile', isSel && 'sel')}
                  aria-pressed={isSel}
                  onClick={() => toggleUploadPick(ch.id)}
                >
                  <img
                    src={ch.photo}
                    alt={ch.name}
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
        </div>

        <div className="sheet-foot">
          <button
            type="button"
            className={cn('btn-primary', pickedIds.length === 0 && 'off')}
            disabled={pickedIds.length === 0}
            onClick={handleConfirmUploads}
          >
            Done
          </button>
        </div>
      </section>
    </>
  );
}
