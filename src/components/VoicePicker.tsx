import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';
import { SearchField } from './SearchField';
import { nameMatches } from '../lib/search';
import { CAN_PREVIEW, suggestVoice, useVoice, VOICES, type CharacterVoice } from '../lib/voice';

const GROUPS = [
  { id: 'women', label: 'Women' },
  { id: 'men', label: 'Men' },
  { id: 'fantasy', label: 'Fantasy' },
] as const;

interface VoicePickerProps {
  isOpen: boolean;
  /** What the form says about the character so far. */
  about: string;
  voiceId?: string;
  onPick: (voiceId: string) => void;
}

/** One voice that goes with the character, then all the others. */
export function VoicePicker({ isOpen, about, voiceId, onPick }: VoicePickerProps) {
  const { heard, isLoading, preview, stop } = useVoice();
  // A form with nothing in it yet still gets a pick of its own.
  const [blank] = useState(() => String(Math.random()));
  const suggested = suggestVoice(about || blank);
  const [query, setQuery] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase();

  useEffect(() => {
    if (isOpen) setQuery('');
    else stop();
  }, [isOpen, stop]);

  const groups = [
    { id: 'suggested', label: 'Suggested', voices: [suggested] },
    ...GROUPS.map((g) => ({
      ...g,
      voices: VOICES.filter((v) => v.group === g.id && v !== suggested),
    })),
  ]
    .map((g) => ({ ...g, voices: q ? g.voices.filter((v) => nameMatches(v.name, `${v.note} ${v.group}`, q)) : g.voices }))
    .filter((g) => g.voices.length > 0);

  const row = (v: CharacterVoice) => {
    const isHeard = heard === v.id;
    return (
      <li className="cv-row" key={v.id}>
        {CAN_PREVIEW && (
          <button
            type="button"
            className="cv-play"
            aria-label={isHeard ? `Stop ${v.name}` : `Hear ${v.name}`}
            aria-busy={isHeard && isLoading}
            onClick={() => (isHeard ? stop() : preview(v))}
          >
            {isHeard && isLoading ? (
              <span className="spin lt" />
            ) : (
              <Icon name={isHeard ? 'stop' : 'play'} />
            )}
          </button>
        )}
        <button
          type="button"
          className="cv-pick"
          aria-pressed={v.id === voiceId}
          onClick={() => onPick(v.id)}
        >
          <span className="src-tx">
            <b>{v.name}</b>
            <span>{v.note}</span>
          </span>
          {v.id === voiceId && <Icon name="check" />}
        </button>
      </li>
    );
  };

  return (
    <>
      <SearchField
        className="cv-find"
        label="Search voices"
        value={query}
        onChange={(next) => {
          listRef.current?.scrollTo({ top: 0 });
          setQuery(next);
        }}
      />
      <div ref={listRef} className="cf" data-slot="voice-picker">
        {groups.map((g) => (
          <section className="cv-group" key={g.id} aria-labelledby={`cv-${g.id}`}>
            <h3 className="cf-head" id={`cv-${g.id}`}>
              {g.label}
            </h3>
            <ul className="cv-list">{g.voices.map(row)}</ul>
          </section>
        ))}
        {groups.length === 0 && (
          <div className="empty-state">
            <p>No voices match "{query.trim()}".</p>
            <button type="button" className="empty-action" onClick={() => setQuery('')}>
              Clear search
            </button>
          </div>
        )}
      </div>
    </>
  );
}
