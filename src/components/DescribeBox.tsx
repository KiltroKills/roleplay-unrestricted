import { useRef, type Ref } from 'react';
import { GemIcon, Icon } from './Icons';
import { PictureStrip, type Picture } from './PictureStrip';
import { COST } from '../data/seed';
import { MEDIA_TYPES } from '../lib/art';
import { cn } from '../lib/cn';

interface DescribeBoxProps {
  ref?: Ref<HTMLDivElement>;
  text: string;
  pictures: Picture[];
  busy: boolean;
  /** What just happened, for screen readers only: the box itself stays clear. */
  spoken: string;
  onType: (text: string) => void;
  onAddPictures: (files: File[]) => void;
  onRemovePicture: (id: string) => void;
  onApply: () => void;
}

/** A style in the visitor's own words, with pictures to take its colours from. */
export function DescribeBox({
  ref,
  text,
  pictures,
  busy,
  spoken,
  onType,
  onAddPictures,
  onRemovePicture,
  onApply,
}: DescribeBoxProps) {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const pictureInputRef = useRef<HTMLInputElement>(null);
  const pictureButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <div ref={ref} className="cz-say">
      <div className="cz-well">
        <textarea
          ref={textRef}
          className="cz-text"
          aria-label="Describe your style"
          placeholder="Describe your style"
          maxLength={400}
          value={text}
          onChange={(e) => onType(e.target.value)}
        />
        <p className="sr-only" role="status">
          {spoken}
        </p>
        <div className="cz-well-foot">
          {pictures.length > 0 && (
            <PictureStrip
              pictures={pictures}
              disabled={busy}
              onRemove={(id) => {
                onRemovePicture(id);
                pictureButtonRef.current?.focus({ preventScroll: true });
              }}
            />
          )}
          <button
            ref={pictureButtonRef}
            type="button"
            className="cz-picture"
            disabled={busy}
            onClick={() => pictureInputRef.current?.click()}
          >
            <Icon name="image" />
            Add image or video
          </button>
          <input
            ref={pictureInputRef}
            type="file"
            accept={MEDIA_TYPES}
            multiple
            className="sr-only"
            aria-label="Upload images or videos to take colours from"
            tabIndex={-1}
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = '';
              onAddPictures(files);
            }}
          />
        </div>
      </div>
      <button
        type="button"
        className={cn('btn-primary cz-btn', busy && 'loading')}
        aria-disabled={busy}
        onClick={() => {
          if (!busy && !text.trim() && pictures.length === 0) textRef.current?.focus();
          else onApply();
        }}
      >
        {busy ? (
          <span className="spin" aria-label="Applying your style" />
        ) : (
          <>
            Apply
            <span className="cost" aria-label={`for ${COST.style} gems`}>
              <GemIcon />
              {COST.style}
            </span>
          </>
        )}
      </button>
    </div>
  );
}
