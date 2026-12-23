import type { CSSProperties } from 'react';
import { Icon, ScenerySvg } from './Icons';
import { Portrait } from './Portrait';
import { pickMedia, useFileDrop } from '../lib/fileDrop';
import { gradientCss } from '../lib/looks';
import type { PlaceDraft } from '../lib/places';
import { findUpload } from '../lib/uploads';

interface PlaceRowProps {
  places: PlaceDraft[];
  /** The id of the words above it. */
  labelledBy: string;
  /** A file dropped on it goes to the place it lands on, or to a new one. */
  takesDrops: boolean;
  /** Changes the background with this id, or adds one. */
  onOpen: (id?: string, file?: File) => void;
  onChange: (update: (now: PlaceDraft[]) => PlaceDraft[]) => void;
}

/** A chat's backgrounds, each in the shape of its picture, and a slot to add one. */
export function PlaceRow({ places, labelledBy, takesDrops, onOpen, onChange }: PlaceRowProps) {
  useFileDrop(takesDrops, (files, at) => {
    if (!at?.closest('.place-row')) return;
    onOpen(at.closest<HTMLElement>('[data-place]')?.dataset.place, pickMedia(files));
  });

  return (
    <div className="char-row place-row" role="group" aria-labelledby={labelledBy}>
      {places.map(({ id, name, color, look, ratio = 4 / 3 }, i) => {
        const called = name.trim() || `background ${i + 1}`;
        const upload = findUpload(look?.fill);
        const paint = look?.fill?.kind === 'gradient' ? gradientCss(look.fill) : color;
        return (
          <div key={id} className="place" data-place={id}>
            <div className="place-pic addf sm" style={{ '--ratio': ratio } as CSSProperties}>
              <button
                type="button"
                className="place-change"
                aria-label={`Change ${called}`}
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
