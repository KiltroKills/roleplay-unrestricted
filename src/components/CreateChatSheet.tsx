import { useEffect, useState } from 'react';
import type { Character, SilhouetteId } from '../types';
import { GemIcon, Icon, SilhouetteSvg } from './Icons';
import { getImageDims } from '../data/assets';
import { COST } from '../data/seed';
import { cn } from '../lib/cn';

interface CreateChatSheetProps {
  open: boolean;
  behind: boolean;
  signedIn: boolean;
  /** The sign-up sheet is open on top. */
  signingUp: boolean;
  selectedCharacters: Character[];
  silhouette: SilhouetteId;
  onClose: () => void;
  onOpenAddCharacter: () => void;
  onRemoveCharacter: (characterId: string) => void;
  onCreateChat: (scene: string) => void;
}

export function CreateChatSheet({
  open,
  behind,
  signedIn,
  signingUp,
  selectedCharacters,
  silhouette,
  onClose,
  onOpenAddCharacter,
  onRemoveCharacter,
  onCreateChat,
}: CreateChatSheetProps) {
  const [scene, setScene] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) {
      setScene('');
      setCreating(false);
    }
  }, [open]);

  // Signed out, the button always answers: it opens sign-up.
  const canCreate = (selectedCharacters.length > 0 || !signedIn) && !creating;

  const handleSubmit = () => {
    if (!canCreate) return;
    if (!signedIn) {
      onCreateChat(scene.trim());
      return;
    }
    setCreating(true);
    window.setTimeout(() => {
      setCreating(false);
      onCreateChat(scene.trim());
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
        inert={!open || signingUp}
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

            {selectedCharacters.length < 4 && (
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

          <label className="label" htmlFor="create-scene-input">
            Scene
          </label>
          <textarea
            id="create-scene-input"
            className="field-textarea"
            placeholder="Describe where they are and what is happening"
            value={scene}
            onChange={(e) => setScene(e.target.value)}
          />
        </div>

        <div className="sheet-foot">
          <button
            type="button"
            className={cn(
              'btn-primary',
              selectedCharacters.length === 0 && signedIn && 'off',
              creating && 'loading',
            )}
            disabled={!canCreate}
            onClick={handleSubmit}
          >
            {creating ? (
              <span className="spin" aria-label="Creating chat" />
            ) : (
              <span>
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
