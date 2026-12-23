import { useEffect, useState, type CSSProperties } from 'react';
import type { Character, SilhouetteId } from '../types';
import { GemIcon, Icon, ScenerySvg, SilhouetteSvg } from './Icons';
import { getImageDims } from '../data/assets';
import { COST, MAX_CHAT_CHARACTERS } from '../data/seed';
import { cn } from '../lib/cn';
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
  onAddPlace: () => void;
  onChangePlace: (id: string) => void;
  onRenamePlace: (id: string, name: string) => void;
  onRemovePlace: (id: string) => void;
  onCreateChat: (name: string, scene: string) => Promise<void>;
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
  onAddPlace,
  onChangePlace,
  onRenamePlace,
  onRemovePlace,
  onCreateChat,
}: CreateChatSheetProps) {
  const [name, setName] = useState('');
  const [scene, setScene] = useState('');
  const [creating, setCreating] = useState(false);
  const later = useLater(open);

  useEffect(() => {
    if (!open) {
      setName('');
      setScene('');
      setCreating(false);
    }
  }, [open]);

  const canCreate = selectedCharacters.length > 0 && !creating;

  const handleSubmit = () => {
    if (!canCreate) return;
    setCreating(true);
    later(async () => {
      await onCreateChat(name.trim(), scene.trim());
      setCreating(false);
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

        <div className="form-body">
          <div className="char-row">
            {selectedCharacters.map((ch) => {
              const dims = getImageDims(ch.photo);
              return (
                <div key={ch.id} className="char-card">
                  <img
                    src={ch.photo}
                    alt={ch.name}
                    width={dims.width}
                    height={dims.height}
                    decoding="async"
                  />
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

          <label className="label" htmlFor="create-scene-input">
            Scene
          </label>
          <textarea
            id="create-scene-input"
            className="field-textarea nc-scene"
            placeholder="Describe where they are and what is happening"
            value={scene}
            onChange={(e) => setScene(e.target.value)}
          />

          <span className="label" id="create-places-label">
            Backgrounds
          </span>
          <div className="char-row place-row" role="group" aria-labelledby="create-places-label">
            {places.map((place, i) => {
              const called = place.name.trim() || `background ${i + 1}`;
              return (
                <div key={place.id} className="place">
                  <div className="place-pic addf sm" style={{ '--ratio': place.ratio } as CSSProperties}>
                    <button
                      type="button"
                      className="place-change"
                      aria-label={`Change the picture of ${called}`}
                      onClick={() => onChangePlace(place.id)}
                    >
                      <span className="sil">
                        <img src={place.src} alt="" decoding="sync" />
                      </span>
                      <span className="pen">
                        <Icon name="square-pen" />
                      </span>
                    </button>
                    <button
                      type="button"
                      className="char-remove"
                      aria-label={`Remove ${called}`}
                      onClick={() => onRemovePlace(place.id)}
                    >
                      <Icon name="x" />
                    </button>
                  </div>
                  <input
                    type="text"
                    className="field-input"
                    aria-label={`Name of background ${i + 1}`}
                    placeholder="Place name"
                    autoComplete="off"
                    value={place.name}
                    onChange={(e) => onRenamePlace(place.id, e.target.value)}
                  />
                </div>
              );
            })}

            <button type="button" className="place-add addf" aria-label="Add a background" onClick={onAddPlace}>
              <span className="sil">
                <ScenerySvg turn={places.length} />
              </span>
              <span className="pen">
                <Icon name="square-pen" />
              </span>
            </button>
          </div>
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
