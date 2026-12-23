import { useEffect, useRef, useState } from 'react';
import type { Persona, SilhouetteId } from '../types';
import { ArtSource, useArt, type ArtStep } from './ArtSource';
import { Count } from './CharacterForm';
import { GemIcon, Icon, SilhouetteSvg } from './Icons';
import { Portrait } from './Portrait';
import { SearchField } from './SearchField';
import { CHARACTER_LIMITS as LIMITS, COST } from '../data/seed';
import { cn } from '../lib/cn';
import { focusWhenShown, onEnter, trapTab } from '../lib/dialog';
import { pickMedia, useFileDrop } from '../lib/fileDrop';
import { INCOGNITO, MAX_PERSONAS, PERSONA_PHOTO_SIDE } from '../lib/personas';
import { drawPortrait } from '../lib/photo';
import { nameMatches } from '../lib/search';

/** What the window is open for. */
export type PersonaAsk =
  /** The last step of a new chat, which is made once someone or Incognito is picked. */
  | { for: 'start'; start: (personaId: string) => void }
  /** Another one, or Incognito, for a chat there already is. */
  | { for: 'chat'; chatId: string }
  /** The one for all chats, when that is turned on. */
  | { for: 'default' }
  /** Only the form: for a new one, or to change this one. */
  | { for: 'form'; personaId?: string };

/** `pick` lists them, and the form is one step to its right in the same window. */
export type PersonaStep = 'closed' | 'pick' | ArtStep;

interface PersonaSheetProps {
  ask: PersonaAsk | null;
  step: PersonaStep;
  personas: Persona[];
  defaultId?: string;
  /** Who is picked as it opens. Empty for nobody yet. */
  startId: string;
  isDesktop: boolean;
  gems: number;
  silhouette: SilhouetteId;
  onStep: (step: PersonaStep) => void;
  /** Leaves the form, the list, or the photo steps, whichever is on top. */
  onBack: () => void;
  onClose: () => void;
  onPick: (personaId: string) => void;
  onSave: (persona: Persona, isDefault: boolean) => void;
  onRemove: (personaId: string) => void;
  onNeedGems: () => void;
  onPay: (cost: number) => void;
}

/** Who the visitor plays as: a list to pick from, and the form that makes and changes them. */
export function PersonaSheet({
  ask,
  step,
  personas,
  defaultId,
  startId,
  isDesktop,
  gems,
  silhouette,
  onStep,
  onBack,
  onClose,
  onPick,
  onSave,
  onRemove,
  onNeedGems,
  onPay,
}: PersonaSheetProps) {
  const form = useArt(step, onStep, PERSONA_PHOTO_SIDE);
  const { art, isReading } = form;
  const [lastPickedId, setPickedId] = useState('');
  const [query, setQuery] = useState('');
  /** The one the form changes. Missing for a new one. */
  const [editingId, setEditingId] = useState<string>();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  // Without a default it is Incognito already, so only a chat has that to pick.
  const pickable = ask?.for === 'default' ? personas : [INCOGNITO, ...personas];
  // One that was removed since is not picked any more.
  const pickedId = !lastPickedId || pickable.some((p) => p.id === lastPickedId) ? lastPickedId : startId;

  const isOpen = step !== 'closed';
  const isForm = step === 'form' || step === 'source' || step === 'generate';
  const isOnlyForm = ask?.for === 'form';
  const isFull = personas.length >= MAX_PERSONAS;

  const openForm = (persona?: Persona) => {
    setEditingId(persona?.id);
    setName(persona?.name ?? '');
    setDescription(persona?.description ?? '');
    setIsDefault(persona ? persona.id === defaultId : ask?.for === 'default');
    form.start(persona ? { photo: persona.photo, videoId: persona.videoId } : null);
    onStep('form');
  };

  // The keyboard starts in the panel that is on show, and goes back to what opened
  // the window at the end. The photo sheets look after their own.
  const previousStep = useRef(step);
  useEffect(() => {
    const from = previousStep.current;
    previousStep.current = step;
    if (from === step) return;
    if (from === 'closed') {
      openerRef.current = document.activeElement as HTMLElement | null;
      setPickedId(startId);
      setQuery('');
      if (ask?.for === 'form') openForm(personas.find((p) => p.id === ask.personaId));
    }
    if (step === 'closed') {
      form.start(null);
      if (openerRef.current?.isConnected) openerRef.current.focus({ preventScroll: true });
      return;
    }
    if (step === 'source' || step === 'generate' || from === 'source' || from === 'generate') return;
    return focusWhenShown(() => (from === 'closed' ? sheetRef.current : step === 'form' ? formRef.current : listRef.current));
  }, [step]);

  useFileDrop(isOpen && step !== 'generate' && !(step === 'pick' && isFull), (files) => {
    if (step === 'pick') openForm();
    void form.takeFile(pickMedia(files));
  });

  const canSave = name.trim().length > 0 && !isReading;
  const handleSave = () => {
    if (!canSave) return;
    // With no photo they keep the silhouette the form shows.
    const photo = art?.photo ?? drawPortrait(silhouette);
    if (!photo) {
      form.say('Add a photo first.');
      return;
    }
    const id = editingId ?? `persona-${Date.now()}`;
    onSave(
      { id, name: name.trim(), photo, videoId: art?.videoId, description: description.trim() || undefined },
      isDefault,
    );
    // Back in the list, a new one is the one that was wanted.
    if (!editingId) setPickedId(id);
  };

  const q = query.trim().toLowerCase();
  const found = pickable.filter((p) => !q || nameMatches(p.name, 'description' in p ? (p.description ?? '') : '', q));
  const picked = pickable.find((p) => p.id === pickedId);

  const tile = (one: Persona | typeof INCOGNITO) => {
    const { id, name } = one;
    const persona = 'photo' in one ? one : undefined;
    return (
      <div key={id} className="ps-tile">
        <button
          type="button"
          className={cn('pick-tile', !persona && 'ps-incognito', pickedId === id && 'sel')}
          aria-pressed={pickedId === id}
          onClick={() => setPickedId(id)}
          onDoubleClick={() => onPick(id)}
        >
          {persona ? <Portrait photo={persona.photo} videoId={persona.videoId} /> : <Icon name="incognito" />}
          <span className="nm">{name}</span>
          <span className="chk" aria-hidden="true">
            <Icon name="check" />
          </span>
        </button>
        {persona && (
          <button type="button" className="ps-pen" aria-label={`Edit ${name}`} onClick={() => openForm(persona)}>
            <Icon name="pencil" />
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <div className={cn('scrim', isOpen && 'on')} style={{ zIndex: 35 }} aria-hidden="true" onClick={onClose} />
      <section
        ref={sheetRef}
        className={cn('sheet page', isOpen && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-label={isForm ? (editingId ? 'Edit persona' : 'New persona') : 'Who do you play as?'}
        aria-hidden={!isOpen}
        inert={!isOpen || step === 'source' || step === 'generate'}
        tabIndex={-1}
        data-slot="persona-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="picker-viewport">
          <div className={cn('picker-track', (isForm || isOnlyForm) && 'step2', isOnlyForm && 'still')}>
            <div
              ref={listRef}
              className="picker-panel"
              tabIndex={-1}
              inert={isForm || isOnlyForm}
              onKeyDown={(e) => trapTab(e, listRef.current)}
            >
              <div className="sheet-nav">
                <button type="button" className="nav-btn" onClick={onClose}>
                  {ask?.for === 'start' ? 'Back' : 'Cancel'}
                </button>
                <h2>Who do you play as?</h2>
                <span />
              </div>

              {personas.length > 1 && (
                <SearchField className="pick-find" label="Search personas" value={query} onChange={setQuery} />
              )}

              <div className="pick-scroll ps-scroll">
                {q && found.length === 0 && (
                  <div className="empty-state">
                    <p>No personas match "{query.trim()}".</p>
                    <button type="button" className="empty-action" onClick={() => setQuery('')}>
                      Clear search
                    </button>
                  </div>
                )}
                <div className="pick-grid">
                  {!q && !isFull && (
                    <div className="ps-tile">
                      <button type="button" className="pick-tile ps-new" onClick={() => openForm()}>
                        <SilhouetteSvg id={silhouette} />
                        <Icon name="plus" />
                        <span className="nm">New persona</span>
                      </button>
                    </div>
                  )}
                  {isOpen && found.map(tile)}
                </div>
                <p className="cf-hint">
                  {isFull
                    ? `You have ${MAX_PERSONAS} personas, the most there can be. Remove one to make another.`
                    : personas.length > 0 && `${personas.length} of ${MAX_PERSONAS} personas`}
                </p>
              </div>

              <div className="sheet-foot">
                <button
                  type="button"
                  className={cn('btn-primary', !picked && 'off')}
                  disabled={!picked}
                  onClick={() => onPick(pickedId)}
                >
                  {ask?.for === 'start' ? (
                    <span className="with-cost">
                      Create chat
                      <span className="cost">
                        <GemIcon />
                        {COST.create}
                      </span>
                    </span>
                  ) : (
                    <span>{ask?.for === 'default' ? 'Use in all chats' : `Play as ${(picked ?? INCOGNITO).name}`}</span>
                  )}
                </button>
              </div>
            </div>

            <div
              ref={formRef}
              className="picker-panel"
              tabIndex={-1}
              inert={!isForm}
              onKeyDown={(e) => trapTab(e, formRef.current)}
            >
              <div className="sheet-nav">
                <button type="button" className="nav-btn" onClick={onBack}>
                  {isOnlyForm ? 'Cancel' : 'Back'}
                </button>
                <h2>{editingId ? 'Edit persona' : 'New persona'}</h2>
                <span />
              </div>

              <div className="cf">
                <button
                  type="button"
                  className="cf-photo addf"
                  aria-label={art ? 'Change photo or video' : 'Add a photo or video'}
                  aria-busy={isReading}
                  onClick={() => {
                    form.clearProblem();
                    onStep('source');
                  }}
                >
                  <span className="sil">
                    {art ? <Portrait {...art} /> : <SilhouetteSvg id={silhouette} />}
                    {isReading && (
                      <span className="cf-busy">
                        <span className="spin lt" aria-label="Opening the file" />
                      </span>
                    )}
                  </span>
                  <span className="pen">
                    <Icon name="square-pen" />
                  </span>
                </button>
                <div role="status">
                  {step === 'form' && form.problemAt('form') && <p className="gen-error">{form.problemAt('form')}</p>}
                </div>

                <div className="cf-panel">
                  <div className="cf-head">
                    <label htmlFor="persona-name">Name</label>
                    <Count value={name} max={LIMITS.name} />
                  </div>
                  <input
                    id="persona-name"
                    type="text"
                    className="field-input"
                    placeholder="What are you called?"
                    autoComplete="off"
                    maxLength={LIMITS.name}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={onEnter(handleSave)}
                  />

                  <div className="cf-head">
                    <label htmlFor="persona-description">Description</label>
                    <Count value={description} max={LIMITS.description} />
                  </div>
                  <textarea
                    id="persona-description"
                    className="field-textarea cf-description"
                    placeholder="Describe who you are and how you act"
                    maxLength={LIMITS.description}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />

                  <button
                    type="button"
                    role="switch"
                    className="cf-row set"
                    aria-checked={isDefault}
                    aria-describedby="persona-default-hint"
                    onClick={() => setIsDefault((on) => !on)}
                  >
                    <span>Default for all chats</span>
                    <span className={cn('tg', isDefault && 'on')} aria-hidden="true" />
                  </button>
                  <p className="cf-hint" id="persona-default-hint">
                    Each new chat asks who you play as, with this one picked.
                  </p>
                </div>
              </div>

              <div className="sheet-foot">
                <button
                  type="button"
                  className={cn('btn-primary', !canSave && 'off')}
                  disabled={!canSave}
                  onClick={handleSave}
                >
                  <span>{editingId ? 'Save persona' : 'Add persona'}</span>
                </button>
                {editingId && (
                  <button type="button" className="src-cancel red" onClick={() => onRemove(editingId)}>
                    Remove persona
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <ArtSource
        key={isForm ? 'photo-open' : 'photo-closed'}
        name="persona"
        title="Add a photo or video"
        step={step === 'source' || step === 'generate' ? step : 'closed'}
        form={form}
        silhouette={silhouette}
        isDesktop={isDesktop}
        gems={gems}
        describeLabel="Describe yourself"
        maxSide={PERSONA_PHOTO_SIDE}
        onStep={onStep}
        onNeedGems={onNeedGems}
        onPay={onPay}
      />
    </>
  );
}
