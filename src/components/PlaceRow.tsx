import { useEffect, useRef, type CSSProperties } from 'react';
import { Icon, ScenerySvg } from './Icons';
import { Portrait } from './Portrait';
import { cn } from '../lib/cn';
import { pickMedia, useFileDrop } from '../lib/fileDrop';
import { gradientCss } from '../lib/looks';
import { startOf, withStart, type PlaceDraft } from '../lib/places';
import { findUpload } from '../lib/uploads';

interface PlaceRowProps {
  places: PlaceDraft[];
  /** The id of the words above it. */
  labelledBy: string;
  /** The one whose options are open beside the row. Left out where each opens a dialog. */
  pickedId?: string;
  /** A file dropped on it goes to the place it lands on, or to a new one. */
  takesDrops?: boolean;
  /** Changes the background with this id, or adds one. */
  onOpen: (id?: string, file?: File) => void;
  onChange: (update: (now: PlaceDraft[]) => PlaceDraft[]) => void;
}

/** A chat's backgrounds, each in the shape of its picture, and a slot to add one. The star is on the one it starts with. */
export function PlaceRow({ places, labelledBy, pickedId, takesDrops = false, onOpen, onChange }: PlaceRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const start = startOf(places);

  // Where the row scrolls sideways, the picked one comes into view.
  useEffect(() => {
    const row = rowRef.current;
    const tile = row?.querySelector<HTMLElement>('.place.on');
    if (row && tile) row.scrollLeft = tile.offsetLeft - (row.clientWidth - tile.offsetWidth) / 2;
  }, [pickedId]);

  useFileDrop(takesDrops, (files, at) => {
    if (!at?.closest('.place-row')) return;
    onOpen(at.closest<HTMLElement>('[data-place]')?.dataset.place, pickMedia(files));
  });

  return (
    <div ref={rowRef} className="char-row place-row" role="group" aria-labelledby={labelledBy}>
      {places.map(({ id, name, color, look, ratio = 4 / 3 }, i) => {
        const called = name.trim() || `background ${i + 1}`;
        const upload = findUpload(look?.fill);
        const paint = look?.fill?.kind === 'gradient' ? gradientCss(look.fill) : color;
        return (
          <div key={id} className={cn('place', id === pickedId && 'on')} data-place={id}>
            <div className="place-pic addf sm" style={{ '--ratio': ratio } as CSSProperties}>
              <button
                type="button"
                className="place-change"
                aria-label={`Change ${called}`}
                aria-pressed={pickedId === undefined ? undefined : id === pickedId}
                onClick={() => onOpen(id)}
              >
                <span className="sil" style={{ background: paint }}>
                  {upload?.kind === 'video' ? (
                    <Portrait photo={upload.still} videoId={upload.id} />
                  ) : (
                    upload && <img src={upload.still} alt="" decoding="sync" />
                  )}
                </span>
                <span className="pen">
                  <Icon name="square-pen" />
                </span>
              </button>
              <button
                type="button"
                className={cn('place-star', i === start && 'on')}
                aria-label={`Start the chat with ${called}`}
                aria-pressed={i === start}
                title={i === start ? 'The chat starts with this one' : 'Start the chat with this one'}
                onClick={() => onChange((now) => withStart(now, id))}
              >
                <Icon name="star" />
              </button>
              <button
                type="button"
                className="char-remove"
                aria-label={`Remove ${called}`}
                onClick={() => onChange((now) => now.filter((p) => p.id !== id))}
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
              value={name}
              onChange={(e) => {
                const typed = e.target.value;
                onChange((now) => now.map((p) => (p.id === id ? { ...p, name: typed } : p)));
              }}
            />
          </div>
        );
      })}

      <button type="button" className="place-add addf" aria-label="Add a background" onClick={() => onOpen()}>
        <span className="sil">
          <ScenerySvg turn={places.length} />
        </span>
        <span className="pen">
          <Icon name="square-pen" />
        </span>
      </button>
    </div>
  );
}
