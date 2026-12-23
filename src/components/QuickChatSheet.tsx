import { useEffect, useRef, useState } from 'react';
import type { Character, SilhouetteId } from '../types';
import { GemIcon, Icon, SilhouetteSvg } from './Icons';
import { Portrait } from './Portrait';
import { SearchField } from './SearchField';
import { COST, MAX_CHAT_CHARACTERS } from '../data/seed';
import { cn } from '../lib/cn';
import { cutAtWord } from '../lib/format';
import { useLater } from '../lib/later';
import { characterMatches } from '../lib/search';

interface QuickChatSheetProps {
  open: boolean;
  /** The character form is open on top. */
  behind: boolean;
  initialCharacterId: string | null;
  characters: Character[];
  currentSceneSummary: string;
  silhouette: SilhouetteId;
  onClose: () => void;
  onAddCharacter: () => void;
  onStartChat: (characterIds: string[], scene: string, isSameScene: boolean) => void;
}

export function QuickChatSheet({
  open,
  behind,
  initialCharacterId,
  characters,
  currentSceneSummary,
  silhouette,
  onClose,
  onAddCharacter,
  onStartChat,
}: QuickChatSheetProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sceneMode, setSceneMode] = useState<'same' | 'new'>('same');
  const [customScene, setCustomScene] = useState('');
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const rowRef = useRef<HTMLDivElement>(null);
  const later = useLater(open);
  // With no scene to carry over from an open chat, there is only a new one.
  const canReuseScene = currentSceneSummary.length > 0;
  const reuseScene = canReuseScene && sceneMode === 'same';

  const wasOpenRef = useRef(false);
  const prevCharIdsRef = useRef<string[]>(characters.map((c) => c.id));

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setSelectedIds(initialCharacterId ? [initialCharacterId] : characters.slice(0, 1).map((c) => c.id));
      setSceneMode('same');
      setCustomScene('');
      setLoading(false);
      setQuery('');
    }
    wasOpenRef.current = open;
  }, [open, initialCharacterId, characters]);

  useEffect(() => {
    const prevSet = new Set(prevCharIdsRef.current);
    const added = characters.filter((c) => !prevSet.has(c.id)).map((c) => c.id);
    prevCharIdsRef.current = characters.map((c) => c.id);
    if (open && added.length > 0) {
      setSelectedIds((prev) => [...new Set([...prev, ...added])].slice(0, MAX_CHAT_CHARACTERS));
    }
  }, [open, characters]);

  const isFull = selectedIds.length >= MAX_CHAT_CHARACTERS;
  const toggleChar = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < MAX_CHAT_CHARACTERS
          ? [...prev, id]
          : prev,
    );
  };

  const q = query.trim().toLowerCase();
  const found = q ? characters.filter((c) => characterMatches(c, q)) : characters;
  // Whoever is in the chat stays in view, after the ones that were found.
  const shown = q ? [...found, ...characters.filter((c) => selectedIds.includes(c.id) && !found.includes(c))] : characters;

  const handleStart = () => {
    if (selectedIds.length === 0 || loading) return;
    setLoading(true);
    later(() => {
      setLoading(false);
      onStartChat(selectedIds, reuseScene ? currentSceneSummary : customScene.trim(), reuseScene);
    }, 520);
  };

  return (
    <>
      <div
        className={cn('scrim', open && 'on')}
        style={{ zIndex: 31 }}
        aria-hidden="true"
        onClick={onClose}
      />
      <section
        className={cn('sheet', open && 'open')}
        style={{ zIndex: 32 }}
        role="dialog"
        aria-modal="true"
        aria-label="New chat"
        aria-hidden={!open}
        inert={!open || behind}
        data-slot="quick-chat-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-pad">
          <div className="sheet-nav">
            <button type="button" className="nav-btn" onClick={onClose}>
              Cancel
            </button>
            <h2>New chat</h2>
            <span />
          </div>

          <div className="qs-head">
            <span className="label">Characters</span>
            <span className="label" role="status">
              {found.length === 0 && q
                ? 'No characters match'
                : isFull && `A chat has up to ${MAX_CHAT_CHARACTERS} characters.`}
            </span>
          </div>

          {characters.length > 1 && (
            <SearchField
              className="qs-find"
              label="Search characters"
              value={query}
              onChange={(next) => {
                rowRef.current?.scrollTo({ left: 0 });
                setQuery(next);
              }}
            />
          )}

          <div ref={rowRef} className="qs-row">
            {shown.map((ch) => {
              const isSel = selectedIds.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={cn('qs-card', isSel && 'sel')}
                  aria-pressed={isSel}
                  disabled={isFull && !isSel}
                  onClick={() => toggleChar(ch.id)}
                >
                  <Portrait photo={ch.photo} videoId={ch.videoId} alt={ch.name} />
                  <span className="nm">{ch.name}</span>
                  <span className="chk" aria-hidden="true">
                    <Icon name="check" />
                  </span>
                </button>
              );
            })}

            {!isFull && (
              <button
                type="button"
                className="qs-card add addf sm"
                aria-label="Add a character"
                onClick={onAddCharacter}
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

          <div className="qs-head">
            <span className="label">Scene</span>
          </div>

          {canReuseScene && (
            <div className={cn('seg', sceneMode === 'new' && 'right')} role="tablist">
              <i className="seg-indicator" aria-hidden="true" />
              <button
                type="button"
                role="tab"
                aria-selected={sceneMode === 'same'}
                className={cn('seg-btn', sceneMode === 'same' && 'on')}
                onClick={() => setSceneMode('same')}
              >
                Same scene
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sceneMode === 'new'}
                className={cn('seg-btn', sceneMode === 'new' && 'on')}
                onClick={() => setSceneMode('new')}
              >
                New scene
              </button>
            </div>
          )}

          {reuseScene ? (
            <div className="qs-same">
              {cutAtWord(currentSceneSummary, 82)}
            </div>
          ) : (
            <textarea
              className="field-textarea short"
              aria-label="Describe the new scene"
              placeholder="Describe the new scene"
              value={customScene}
              onChange={(e) => setCustomScene(e.target.value)}
            />
          )}

          <button
            type="button"
            className={cn(
              'btn-primary qs-start',
              selectedIds.length === 0 && 'off',
              loading && 'loading',
            )}
            disabled={selectedIds.length === 0 || loading}
            onClick={handleStart}
          >
            {loading ? (
              <span className="spin" aria-label="Starting chat" />
            ) : (
              <span className="with-cost">
                Start chat
                <span className="cost">
                  <GemIcon />
                  {COST.create}
                </span>
              </span>
            )}
          </button>
        </div>
      </section>
    </>
  );
}
