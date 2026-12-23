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
import { Portrait } from './Portrait';
import { SearchField } from './SearchField';
import { MAX_CHAT_CHARACTERS } from '../data/seed';
import { makeArt, readArt, type Art, type ReadArt } from '../lib/art';
import { cn } from '../lib/cn';
import { focusWhenShown } from '../lib/dialog';
import { pickMedia, useFileDrop } from '../lib/fileDrop';
import { drawPortrait } from '../lib/photo';
import { characterMatches } from '../lib/search';

/**
 * `choose` offers a new or an existing character, `existing` lists the ones
 * there are, and `form` makes a new one. `source` and `generate` open on top
 * of the form to give it a photo or a video.
 */
export type AddCharacterMode = 'closed' | 'choose' | 'existing' | 'form' | 'source' | 'generate';

const NOT_KEPT =
  'This browser has no room to keep the video. Once you close the page, only a photo from it is left.';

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
  /** Off while the form is only up to be picked from. */
  takesDrops: boolean;
  /** While closed, opens the form for a file that was dropped. Left out where there is no room for a character. */
  onDropOpen?: () => void;
  onNeedGems: () => void;
  /** Called once the photo or video is there, so leaving early costs nothing. */
  onPay: (cost: number) => void;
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
  takesDrops,
  onDropOpen,
  onNeedGems,
  onPay,
  onCreateCharacter,
  onSaveCharacter,
  onPickExisting,
}: AddCharacterFlowProps) {
  const [art, setArt] = useState<Art | null>(null);
  const [isReading, setIsReading] = useState(false);
  /** What is wrong with a photo or video, and the sheet that says so. */
  const [problem, setProblem] = useState<{ at: AddCharacterMode; text: string } | null>(null);
  const [generates, setGenerates] = useState<'image' | 'video'>('image');
  const [draft, setDraft] = useState<CharacterDraft>(emptyDraft);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  /** How tall the list is with everyone in it. It stays that tall while they search, so the window does not jump. */
  const [listHeight, setListHeight] = useState<number>();
  const listRef = useRef<HTMLDivElement>(null);
  const chooseRef = useRef<HTMLElement>(null);
  const existingRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLElement>(null);
  /** What opened the flow, to give the focus back to. */
  const openerRef = useRef<HTMLElement | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  /** Goes up with each photo or video and when the flow closes, so a slow file cannot land after either. */
  const reading = useRef(0);

  useEffect(() => {
    if (mode !== 'closed') return;
    reading.current += 1;
    setIsReading(false);
    setArt(null);
    setProblem(null);
    setDraft(emptyDraft());
    setPickedIds([]);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'existing') setQuery('');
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
        setArt({ photo: editing.photo, videoId: editing.videoId });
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

  const wear = ({ art, isKept }: ReadArt) => {
    reading.current += 1;
    setIsReading(false);
    setArt(art);
    setProblem(isKept ? null : { at: 'form', text: NOT_KEPT });
  };

  const takeFile = async (file: File) => {
    const run = ++reading.current;
    setProblem(null);
    setIsReading(true);
    const read = await readArt(file);
    if (run !== reading.current) return;
    if ('problem' in read) {
      setIsReading(false);
      setProblem({ at: modeRef.current, text: read.problem });
      return;
    }
    wear(read);
    if (modeRef.current === 'source') onModeChange('form');
  };

  // A photo or video can be dropped on any step before Generate, which takes reference photos.
  // While closed, what lands on the backgrounds of the New chat sheet is theirs.
  useFileDrop(takesDrops && (mode === 'closed' ? !!onDropOpen : mode !== 'generate'), (files, at) => {
    if (mode === 'closed' && at?.closest('.place-row')) return;
    if (mode === 'closed') onDropOpen?.();
    else if (mode === 'choose' || mode === 'existing') onModeChange('form');
    void takeFile(pickMedia(files));
  });

  const handleAddCharacter = () => {
    const name = draft.name.trim();
    if (!name || isReading) return;
    // With no photo the character keeps the silhouette the form shows.
    const photo = art?.photo ?? drawPortrait(silhouette);
    if (!photo) {
      setProblem({ at: 'form', text: 'Add a photo first.' });
      return;
    }
    const greetings = draft.greetings.map((g) => g.text.trim()).filter(Boolean);
    const fields = {
      name,
      photo,
      videoId: art?.videoId,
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

  const q = query.trim().toLowerCase();
  const found = q ? existing.filter((c) => characterMatches(c, q)) : existing;
  const search = (next: string) => {
    if (!query) setListHeight(listRef.current?.offsetHeight);
    listRef.current?.scrollTo({ top: 0 });
    setQuery(next);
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
                <span>A photo or video, a name and a story</span>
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

        <SearchField className="pick-find" label="Search characters" value={query} onChange={search} />

        <div ref={listRef} className="pick-scroll" style={q ? { flexBasis: listHeight } : undefined}>
          {q && found.length === 0 && (
            <div className="empty-state">
              <p>No characters match "{query.trim()}".</p>
              <button type="button" className="empty-action" onClick={() => setQuery('')}>
                Clear search
              </button>
            </div>
          )}
          <div className="pick-grid">
            {(mode === 'choose' || mode === 'existing') &&
              found.map((ch) => {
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
                    <Portrait photo={ch.photo} videoId={ch.videoId} />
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
            <span>{pickedIds.length > 1 ? `Add ${pickedIds.length} to chat` : 'Add to chat'}</span>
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
          art={art}
          isReading={isReading}
          silhouette={silhouette}
          draft={draft}
          photoError={mode === 'form' && problem?.at === 'form' ? problem.text : ''}
          onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
          onBack={() => onModeChange(offersExisting ? 'choose' : 'closed')}
          onChangePhoto={() => {
            setProblem(null);
            onModeChange('source');
          }}
          onSubmit={handleAddCharacter}
        />
      </section>

      {/* Where its photo or video comes from. Starts afresh for each new character. */}
      <PhotoSource
        key={mode === 'closed' ? 'photo-closed' : 'photo-open'}
        step={mode === 'source' || mode === 'generate' ? mode : 'closed'}
        name="character"
        source={{
          title: 'Add a character',
          isDesktop,
          isReading,
          problem: problem?.at === 'source' ? problem.text : '',
          onFile: takeFile,
          onGenerate: (kind) => {
            setGenerates(kind);
            onModeChange('generate');
          },
        }}
        gems={gems}
        describeLabel="Describe them"
        placeholder="Woman in her late 20s, short black bob, leather jacket, rooftop bar at night"
        slotArt={<SilhouetteSvg id={silhouette} />}
        draw={() => drawPortrait(silhouette)}
        onStepChange={(step) => onModeChange(step === 'closed' ? 'form' : step)}
        onNeedGems={onNeedGems}
        onPay={onPay}
        onPhoto={(photo) => {
          wear({ art: { photo }, isKept: true });
          onModeChange('form');
        }}
        video={
          generates === 'video'
            ? {
                make: async (reference, _description, signal) => {
                  // Without a reference it films the photo the form has.
                  const src = art?.photo ?? drawPortrait(silhouette);
                  if (!reference && !src) throw new Error('nothing to film');
                  return makeArt(reference ?? (src ? { src } : undefined), [], signal);
                },
                onVideo: (made) => {
                  wear(made);
                  onModeChange('form');
                },
              }
            : undefined
        }
      />
    </>
  );
}
