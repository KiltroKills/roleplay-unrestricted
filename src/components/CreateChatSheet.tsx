import { useEffect, useRef, useState } from 'react';
import type { Character, SilhouetteId } from '../types';
import { GreetingList } from './GreetingList';
import { GemIcon, Icon, SilhouetteSvg } from './Icons';
import { PlaceRow } from './PlaceRow';
import { Portrait } from './Portrait';
import { COST, MAX_CHAT_CHARACTERS, MAX_CHAT_TAGLINE } from '../data/seed';
import { chatTagline } from '../lib/cast';
import { cn } from '../lib/cn';
import { CHAT_GREETINGS_HINT, newGreeting, textsOf } from '../lib/greetings';
import { useLater } from '../lib/later';
import type { PlaceDraft } from '../lib/places';

interface CreateChatSheetProps {
  open: boolean;
  behind: boolean;
  selectedCharacters: Character[];
  silhouette: SilhouetteId;
  places: PlaceDraft[];
  onClose: () => void;
  onOpenAddCharacter: () => void;
  onRemoveCharacter: (characterId: string) => void;
  /** Changes the background with this id, or adds one. */
  onOpenPlace: (id?: string, file?: File) => void;
  onChangePlaces: (update: (now: PlaceDraft[]) => PlaceDraft[]) => void;
  onCreateChat: (chat: { name: string; tagline: string; scene: string; greetings: string[] }) => void;
}

export function CreateChatSheet({
  open,
  behind,
  selectedCharacters,
  silhouette,
  places,
  onClose,
  onOpenAddCharacter,
  onRemoveCharacter,
  onOpenPlace,
  onChangePlaces,
  onCreateChat,
}: CreateChatSheetProps) {
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [scene, setScene] = useState('');
  const [greetings, setGreetings] = useState(() => [newGreeting()]);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [creating, setCreating] = useState(false);
  const later = useLater(open);

  useEffect(() => {
    if (!open) {
      setName('');
      setTagline('');
      setScene('');
      setGreetings([newGreeting()]);
      setCreating(false);
    }
  }, [open]);

  const canCreate = selectedCharacters.length > 0 && !creating;

  const handleSubmit = () => {
    if (!canCreate) return;
    setCreating(true);
    later(() => {
      setCreating(false);
      onCreateChat({
        name: name.trim(),
        tagline: tagline.trim(),
        scene: scene.trim(),
        greetings: textsOf(greetings),
      });
    }, 520);
  };

  return (
    <>
      <div
        className={cn('scrim', open && 'on')}
        style={{ zIndex: 29 }}
        aria-hidden="true"
        onClick={onClose}
      />
      <section
        className={cn('sheet page', open && 'open', behind && 'behind')}
        style={{ zIndex: 30 }}
        role="dialog"
        aria-modal="true"
        aria-label="New chat"
        aria-hidden={!open}
        inert={!open || behind}
        data-slot="create-chat-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={onClose}>
            Cancel
          </button>
          <h2>New chat</h2>
          <span />
        </div>

        <div ref={bodyRef} className="form-body">
          <div className="char-row">
            {selectedCharacters.map((ch) => {
              return (
                <div key={ch.id} className="char-card">
                  <Portrait photo={ch.photo} videoId={ch.videoId} alt={ch.name} />
                  <div className="nm">{ch.name}</div>
                  <button
                    type="button"
                    className="char-remove"
                    aria-label={`Remove ${ch.name}`}
                    onClick={() => onRemoveCharacter(ch.id)}
                  >
                    <Icon name="x" />
                  </button>
                </div>
              );
            })}

            {selectedCharacters.length < MAX_CHAT_CHARACTERS && (
              <button
                type="button"
                className="char-slot add addf"
                aria-label="Add a character"
                onClick={onOpenAddCharacter}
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

          <label className="label" htmlFor="create-name-input">
            Scene name
          </label>
          <input
            id="create-name-input"
            type="text"
            className="field-input"
            placeholder="New scene"
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <label className="label" htmlFor="create-tagline-input">
            Tagline
          </label>
          <input
            id="create-tagline-input"
            type="text"
            className="field-input"
            // What it will say when nothing is typed.
            placeholder={chatTagline(selectedCharacters, scene) ?? 'Shown under the name'}
            autoComplete="off"
            maxLength={MAX_CHAT_TAGLINE}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
          />

          <label className="label" htmlFor="create-scene-input">
            Scene
          </label>
          <textarea
            id="create-scene-input"
            className="field-textarea two-lines"
            placeholder="Describe where they are and what is happening"
            value={scene}
            onChange={(e) => setScene(e.target.value)}
          />

          <label className="label" htmlFor={`create-greeting-${greetings[0].id}`}>
            Greeting
          </label>
          <GreetingList
            ids="create-greeting"
            greetings={greetings}
            root={bodyRef}
            placeholder="The first thing they say to you"
            hint={CHAT_GREETINGS_HINT}
            onChange={setGreetings}
          />

          <span className="label" id="create-places-label">
            Backgrounds
          </span>
          <PlaceRow
            places={places}
            labelledBy="create-places-label"
            takesDrops={open && !behind}
            onOpen={onOpenPlace}
            onChange={onChangePlaces}
          />
        </div>

        <div className="sheet-foot">
          <button
            type="button"
            className={cn(
              'btn-primary',
              selectedCharacters.length === 0 && 'off',
              creating && 'loading',
            )}
            disabled={!canCreate}
            onClick={handleSubmit}
          >
            {creating ? (
              <span className="spin" aria-label="Creating chat" />
            ) : (
              <span className="with-cost">
                Create chat
                <span className="cost">
                  <GemIcon />
                  {COST.create}
                </span>
              </span>
            )}
          </button>
        </div>

        <div className="dim" aria-hidden="true" />
      </section>
    </>
  );
}
