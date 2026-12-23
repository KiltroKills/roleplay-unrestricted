import { useEffect, useRef, useState } from 'react';
import type { Character, SilhouetteId } from '../types';
import { Icon, SilhouetteSvg } from './Icons';
import { Portrait } from './Portrait';
import { TagField } from './TagField';
import { CHARACTER_LIMITS as LIMITS } from '../data/seed';
import type { CharacterArt } from '../lib/characterArt';
import { cn } from '../lib/cn';
import { nextId } from '../lib/id';
import { CAN_SPEAK, findVoice, useVoice, VOICES } from '../lib/voice';

export interface CharacterDraft {
  name: string;
  tagline: string;
  description: string;
  greetings: { id: string; text: string }[];
  aiGreeting: boolean;
  voiceId?: string;
  tags: string[];
}

const newGreeting = () => ({ id: nextId(), text: '' });

/** Stands in for a description that was left empty. */
export const plainPersona = (name: string) => `Expressive, distinct character named ${name}.`;

export function draftOf(char: Character): CharacterDraft {
  const greetings = (char.greetings ?? []).map((text) => ({ ...newGreeting(), text }));
  return {
    name: char.name,
    tagline: char.tagline ?? '',
    description: char.persona === plainPersona(char.name) ? '' : char.persona,
    greetings: greetings.length > 0 ? greetings : [newGreeting()],
    aiGreeting: !!char.aiGreeting,
    voiceId: char.voiceId,
    tags: char.tags ?? [],
  };
}

export function emptyDraft(): CharacterDraft {
  return {
    name: '',
    tagline: '',
    description: '',
    greetings: [newGreeting()],
    aiGreeting: false,
    tags: [],
  };
}

const TABS = [
  { id: 'character', label: 'Character' },
  { id: 'greeting', label: 'Greeting' },
] as const;

type FormTab = (typeof TABS)[number]['id'];

interface CharacterFormProps {
  /** Changing a character there already is. */
  isEditing: boolean;
  art: CharacterArt | null;
  /** Their photo or video is still being read. */
  isReading: boolean;
  silhouette: SilhouetteId;
  draft: CharacterDraft;
  photoError: string;
  onChange: (patch: Partial<CharacterDraft>) => void;
  onBack: () => void;
  onChangePhoto: () => void;
  onSubmit: () => void;
}

function Count({ value, max }: { value: string; max: number }) {
  return (
    <span className="cf-count">
      {value.length}/{max}
    </span>
  );
}

/** The New character form, with the voice list one step to its right. */
export function CharacterForm({
  isEditing,
  art,
  isReading,
  silhouette,
  draft,
  photoError,
  onChange,
  onBack,
  onChangePhoto,
  onSubmit,
}: CharacterFormProps) {
  const [tab, setTab] = useState<FormTab>('character');
  const [choosingVoice, setChoosingVoice] = useState(false);
  const { playing, play, stop } = useVoice();
  const voiceRowRef = useRef<HTMLButtonElement>(null);
  const voiceBackRef = useRef<HTMLButtonElement>(null);
  const addGreetingRef = useRef<HTMLButtonElement>(null);
  const newGreetingId = useRef<string | null>(null);

  // A greeting that was just added is ready to type in.
  useEffect(() => {
    if (!newGreetingId.current) return;
    document.getElementById(`cf-greeting-${newGreetingId.current}`)?.focus();
    newGreetingId.current = null;
  }, [draft.greetings]);

  // The panel that slides away is inert, so focus follows the one that comes in.
  const openVoices = () => {
    setChoosingVoice(true);
    requestAnimationFrame(() => voiceBackRef.current?.focus({ preventScroll: true }));
  };
  const closeVoices = () => {
    stop();
    setChoosingVoice(false);
    requestAnimationFrame(() => voiceRowRef.current?.focus({ preventScroll: true }));
  };

  const handleTabKeys = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = tab === 'character' ? 'greeting' : 'character';
    setTab(next);
    document.getElementById(`cf-tab-${next}`)?.focus();
  };

  const addGreeting = () => {
    const greeting = newGreeting();
    newGreetingId.current = greeting.id;
    onChange({ greetings: [...draft.greetings, greeting] });
  };

  const removeGreeting = (id: string) => {
    onChange({ greetings: draft.greetings.filter((g) => g.id !== id) });
    requestAnimationFrame(() => addGreetingRef.current?.focus());
  };

  const voice = findVoice(draft.voiceId);
  const canSubmit = draft.name.trim().length > 0 && !isReading;

  return (
    <div className="picker-viewport">
      <div className={cn('picker-track', choosingVoice && 'step2')}>
        <div className="picker-panel" inert={choosingVoice}>
          <div className="sheet-nav">
            <button type="button" className="nav-btn" onClick={onBack}>
              Back
            </button>
            <h2>{isEditing ? 'Edit character' : 'New character'}</h2>
            <span />
          </div>

          <div className="cf">
            <button
              type="button"
              className="cf-photo addf"
              aria-label={art ? 'Change photo or video' : 'Add a photo or video'}
              aria-busy={isReading}
              onClick={onChangePhoto}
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
            <div role="status">{photoError && <p className="gen-error">{photoError}</p>}</div>

            <div
              className="cf-tabs"
              role="tablist"
              aria-label="Character details"
              onKeyDown={handleTabKeys}
            >
              {TABS.map((t) => (
                <button
                  key={t.id}
                  id={`cf-tab-${t.id}`}
                  type="button"
                  role="tab"
                  className={cn('cf-tab', tab === t.id && 'on')}
                  aria-selected={tab === t.id}
                  aria-controls="cf-tabpanel"
                  tabIndex={tab === t.id ? 0 : -1}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div
              id="cf-tabpanel"
              className="cf-panel"
              role="tabpanel"
              aria-labelledby={`cf-tab-${tab}`}
            >
              {tab === 'character' ? (
                <>
                  <div className="cf-head">
                    <label htmlFor="cf-name">Character name</label>
                    <Count value={draft.name} max={LIMITS.name} />
                  </div>
                  <input
                    id="cf-name"
                    type="text"
                    className="field-input"
                    placeholder="What are they called?"
                    autoComplete="off"
                    maxLength={LIMITS.name}
                    value={draft.name}
                    onChange={(e) => onChange({ name: e.target.value })}
                  />

                  <div className="cf-head">
                    <label htmlFor="cf-tagline">Tagline</label>
                    <Count value={draft.tagline} max={LIMITS.tagline} />
                  </div>
                  <input
                    id="cf-tagline"
                    type="text"
                    className="field-input"
                    placeholder="One line about them"
                    autoComplete="off"
                    maxLength={LIMITS.tagline}
                    value={draft.tagline}
                    onChange={(e) => onChange({ tagline: e.target.value })}
                  />

                  <div className="cf-head">
                    <label htmlFor="cf-description">Description</label>
                    <Count value={draft.description} max={LIMITS.description} />
                  </div>
                  <textarea
                    id="cf-description"
                    className="field-textarea cf-description"
                    placeholder="Describe who they are and how they act"
                    maxLength={LIMITS.description}
                    value={draft.description}
                    onChange={(e) => onChange({ description: e.target.value })}
                  />

                  <div className="cf-pair">
                    <div>
                      <div className="cf-head">
                        <span id="cf-voice-label">Voice</span>
                      </div>
                      <button
                        ref={voiceRowRef}
                        type="button"
                        className={cn('cf-row', voice && 'set')}
                        aria-labelledby="cf-voice-label cf-voice-value"
                        onClick={openVoices}
                      >
                        <Icon name={voice ? 'vol' : 'plus'} />
                        <span id="cf-voice-value">{voice?.name ?? 'Add Character Voice'}</span>
                        <Icon name="chev" className="end" />
                      </button>
                    </div>
                    <TagField tags={draft.tags} onChange={(tags) => onChange({ tags })} />
                  </div>

                  {draft.tags.length > 0 && (
                    <ul className="cf-tags" aria-label="Tags added">
                      {draft.tags.map((tag) => (
                        <li key={tag}>
                          <button
                            type="button"
                            aria-label={`Remove tag ${tag}`}
                            onClick={() => onChange({ tags: draft.tags.filter((t) => t !== tag) })}
                          >
                            {tag}
                            <Icon name="x" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <>
                  {draft.greetings.map((greeting, i) => (
                    <div
                      className={cn('cf-greeting', draft.greetings.length > 1 && 'many')}
                      key={greeting.id}
                    >
                      <div className="cf-head">
                        <label htmlFor={`cf-greeting-${greeting.id}`}>
                          {i === 0 ? 'Greeting' : `Greeting ${i + 1}`}
                        </label>
                        <Count value={greeting.text} max={LIMITS.greeting} />
                        {draft.greetings.length > 1 && (
                          <button
                            type="button"
                            className="cf-remove"
                            aria-label={`Remove greeting ${i + 1}`}
                            onClick={() => removeGreeting(greeting.id)}
                          >
                            <Icon name="x" />
                          </button>
                        )}
                      </div>
                      <textarea
                        id={`cf-greeting-${greeting.id}`}
                        className="field-textarea"
                        placeholder="The first thing they say to you"
                        maxLength={LIMITS.greeting}
                        value={greeting.text}
                        onChange={(e) =>
                          onChange({
                            greetings: draft.greetings.map((g) =>
                              g.id === greeting.id ? { ...g, text: e.target.value } : g,
                            ),
                          })
                        }
                      />
                    </div>
                  ))}

                  <button
                    ref={addGreetingRef}
                    type="button"
                    className="cf-row"
                    aria-disabled={draft.greetings.length >= LIMITS.greetings}
                    onClick={() => draft.greetings.length < LIMITS.greetings && addGreeting()}
                  >
                    <Icon name="plus" />
                    <span>
                      Add a greeting ({draft.greetings.length}/{LIMITS.greetings})
                    </span>
                  </button>
                  {draft.greetings.length > 1 && !draft.aiGreeting && (
                    <p className="cf-hint">Each new chat opens with the next one.</p>
                  )}

                  <button
                    type="button"
                    role="switch"
                    className="cf-row set"
                    aria-checked={draft.aiGreeting}
                    aria-describedby="cf-ai-hint"
                    onClick={() => onChange({ aiGreeting: !draft.aiGreeting })}
                  >
                    <span>AI Greeting for New Chats</span>
                    <span className={cn('tg', draft.aiGreeting && 'on')} aria-hidden="true" />
                  </button>
                  <p className="cf-hint" id="cf-ai-hint">
                    Opens each chat with a different line instead of your own greetings.
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="sheet-foot">
            <button
              type="button"
              className={cn('btn-primary', !canSubmit && 'off')}
              disabled={!canSubmit}
              onClick={onSubmit}
            >
              <span>{isEditing ? 'Save character' : 'Add character'}</span>
            </button>
          </div>
        </div>

        <div
          className="picker-panel"
          inert={!choosingVoice}
          onKeyDown={(e) => {
            if (e.key !== 'Escape') return;
            e.stopPropagation();
            closeVoices();
          }}
        >
          <div className="sheet-nav">
            <button ref={voiceBackRef} type="button" className="nav-btn" onClick={closeVoices}>
              Back
            </button>
            <h2>Character voice</h2>
            <span />
          </div>

          <div className="cf">
            <ul className="cv-list">
              {VOICES.map((v) => {
                const isPlaying = playing === v.id;
                return (
                  <li className="cv-row" key={v.id}>
                    {CAN_SPEAK && (
                      <button
                        type="button"
                        className="cv-play"
                        aria-label={isPlaying ? `Stop ${v.name}` : `Hear ${v.name}`}
                        onClick={() =>
                          isPlaying
                            ? stop()
                            : play(v.id, v, 'There you are. Sit down and tell me how your day went.')
                        }
                      >
                        <Icon name={isPlaying ? 'stop' : 'play'} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="cv-pick"
                      aria-pressed={v.id === draft.voiceId}
                      onClick={() => {
                        onChange({ voiceId: v.id });
                        closeVoices();
                      }}
                    >
                      <span className="src-tx">
                        <b>{v.name}</b>
                        <span>{v.note}</span>
                      </span>
                      {v.id === draft.voiceId && <Icon name="check" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            {!CAN_SPEAK && (
              <p className="cf-hint">This browser cannot play voices, but the choice is saved.</p>
            )}
          </div>

          {voice && (
            <div className="sheet-foot">
              <button
                type="button"
                className="src-cancel"
                onClick={() => {
                  onChange({ voiceId: undefined });
                  closeVoices();
                }}
              >
                Remove voice
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
