import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GemIcon, Icon } from './Icons';
import { getImageDims } from '../data/assets';
import { COST } from '../data/seed';
import { isVideo, MEDIA_TYPES, readStill, tooBig, type Reference } from '../lib/art';
import { cn } from '../lib/cn';
import { focusWhenShown, trapTab } from '../lib/dialog';
import { useFileDrop } from '../lib/fileDrop';
import { canMakeClips } from '../lib/clip';
import { moreGems } from '../lib/format';
import { nextId } from '../lib/id';

const MAX_REFERENCES = 4;

export type PhotoStep = 'closed' | 'source' | 'generate';

interface PhotoSourceProps<Video> {
  step: PhotoStep;
  /** Tells the sheets for a character, a page's background and a chat's background apart. */
  name: 'character' | 'background' | 'place';
  /** The sheet before Generate, which also offers a file. Without it there is only Generate. */
  source?: {
    title: string;
    isDesktop: boolean;
    /** A file is being read. */
    isReading: boolean;
    problem: string;
    onFile: (file: File) => void;
    onGenerate: (kind: 'image' | 'video') => void;
  };
  gems: number;
  describeLabel: string;
  placeholder: string;
  /** Fills the empty reference slot. */
  slotArt: ReactNode;
  /** Longest side kept from an uploaded photo. */
  maxSide?: number;
  /** Stands in for the result when there is no reference photo. */
  draw: (description: string) => string | null;
  /** Generate starts empty each time, for another picture than the last one. */
  startsEmpty?: boolean;
  onStepChange: (step: PhotoStep) => void;
  onNeedGems: () => void;
  /** Called once the photo or video is there, so leaving early costs nothing. */
  onPay: (cost: number) => void;
  onPhoto: (src: string) => void;
  /** Makes Generate give a video, from the first reference or the description. */
  video?: VideoMaker<Video>;
}

export interface VideoMaker<Video> {
  /** Rejects when it cannot, or once `signal` says to stop. */
  make: (reference: Reference | undefined, description: string, signal: AbortSignal) => Promise<Video>;
  onVideo: (video: Video) => void;
}

/** Where a photo comes from: the visitor's library, or Generate. */
export function PhotoSource<Video>({
  step,
  name,
  source,
  gems,
  describeLabel,
  placeholder,
  slotArt,
  maxSide,
  draw,
  startsEmpty,
  onStepChange,
  onNeedGems,
  onPay,
  onPhoto,
  video,
}: PhotoSourceProps<Video>) {
  const [description, setDescription] = useState('');
  const [references, setReferences] = useState<(Reference & { id: string })[]>([]);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const generateTimer = useRef<number | null>(null);
  const filming = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const referenceInputRef = useRef<HTMLInputElement>(null);
  const sourceRef = useRef<HTMLElement>(null);
  const generateRef = useRef<HTMLElement>(null);
  /** What opened the sheet, to give the focus back to. */
  const openerRef = useRef<HTMLElement | null>(null);
  const stepRef = useRef(step);

  useEffect(() => {
    const from = stepRef.current;
    stepRef.current = step;
    if (from === step) return;
    if (from === 'closed') {
      openerRef.current = document.activeElement as HTMLElement | null;
      if (startsEmpty) {
        setDescription('');
        setReferences([]);
      }
    }
    if (step === 'closed') {
      openerRef.current?.focus({ preventScroll: true });
      return;
    }
    return focusWhenShown(() => (step === 'source' ? sourceRef.current : generateRef.current));
  }, [step]);

  // Leaving the page stops a photo or video that is still being made.
  useEffect(
    () => () => {
      if (generateTimer.current) window.clearTimeout(generateTimer.current);
      generateTimer.current = null;
      filming.current?.abort();
      filming.current = null;
      setGenerating(false);
      setGenError('');
    },
    [step],
  );

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) source?.onFile(file);
  };

  const addReferences = async (chosen: File[]) => {
    if (generating) return;
    const files = chosen.slice(0, MAX_REFERENCES - references.length);
    setGenError('');
    const big = files.map(tooBig).find(Boolean);
    const stills = await Promise.all(
      files.map((file) => (tooBig(file) ? null : readStill(file, maxSide).catch(() => null))),
    );
    const added = stills.flatMap((src, i) =>
      src ? [{ id: nextId(), src, video: isVideo(files[i]) ? files[i] : undefined }] : [],
    );
    // Closed while the files were being read.
    if (stepRef.current === 'closed') return;
    const failed = files.length - added.length;
    if (failed > 0) {
      const which = files.length === 1 ? 'That file' : `${failed} of ${files.length} files`;
      setGenError(big ?? `${which} could not be opened. Try a JPG, PNG or MP4.`);
    }
    setReferences((prev) => [...prev, ...added].slice(0, MAX_REFERENCES));
  };

  useFileDrop(step === 'generate', addReferences);

  const what = video ? 'video' : 'photo';
  const cost = video ? COST.video : COST.generate;
  const canGenerate = description.trim().length > 0 && !generating;

  // Runs in the page: a reference stands in for the result, or a drawing when
  // there is none.
  const handleGenerate = () => {
    if (!canGenerate) return;
    if (gems < cost) {
      setGenError(`You need ${moreGems(cost - gems)} to generate a ${what}.`);
      onNeedGems();
      return;
    }
    setGenError('');
    setGenerating(true);
    if (video) {
      const run = new AbortController();
      filming.current = run;
      video.make(references[0], description, run.signal).then(
        (made) => {
          if (run.signal.aborted) return;
          setGenerating(false);
          onPay(cost);
          video.onVideo(made);
        },
        () => {
          if (run.signal.aborted) return;
          setGenerating(false);
          setGenError('Something went wrong. No gems were used. Try again.');
        },
      );
      return;
    }
    generateTimer.current = window.setTimeout(() => {
      generateTimer.current = null;
      setGenerating(false);
      const photo = references[0]?.src ?? draw(description);
      if (!photo) {
        setGenError('Something went wrong. No gems were used. Try again.');
        return;
      }
      onPay(cost);
      onPhoto(photo);
    }, 1500);
  };

  return (
    <>
      {source && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept={MEDIA_TYPES}
            className="sr-only"
            aria-label={`Upload a ${name} photo or video`}
            tabIndex={-1}
            onChange={handleFile}
          />
          <div
            className={cn('scrim', step === 'source' && 'on')}
            style={{ zIndex: 37 }}
            aria-hidden="true"
            onClick={() => onStepChange('closed')}
          />
          <section
            ref={sourceRef}
            className={cn('sheet', step === 'source' && 'open')}
            style={{ zIndex: 38 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${name}-source-title`}
            aria-hidden={step !== 'source'}
            inert={step !== 'source'}
            tabIndex={-1}
            data-slot={`${name}-source-sheet`}
            onKeyDown={(e) => trapTab(e, sourceRef.current)}
          >
            <div className="grabber" aria-hidden="true" />
            <div className="sheet-pad">
              <div className="sheet-nav">
                <span />
                <h2 id={`${name}-source-title`}>{source.title}</h2>
                <span />
              </div>

              <div className="src-list">
                <button
                  type="button"
                  className="src-row drop"
                  aria-busy={source.isReading}
                  onClick={() => !source.isReading && fileInputRef.current?.click()}
                >
                  <span className="src-ic">
                    <Icon name="image" />
                  </span>
                  <span className="src-tx">
                    <b>Photo Library</b>
                    <span>
                      {source.isDesktop ? 'Upload a photo or video, or drag one in' : 'Upload a photo or video'}
                    </span>
                  </span>
                  {source.isReading ? <span className="spin lt" aria-label="Opening the file" /> : <Icon name="chev" />}
                </button>

                <button type="button" className="src-row" onClick={() => source.onGenerate('image')}>
                  <span className="src-ic">
                    <Icon name="wand" className="wand" />
                  </span>
                  <span className="src-tx">
                    <b>Generate photo</b>
                    <span>Make a new photo with AI</span>
                  </span>
                  <span className="src-cost" aria-label={`${COST.generate} gems`}>
                    <GemIcon />
                    {COST.generate}
                  </span>
                  <Icon name="chev" />
                </button>

                {canMakeClips && (
                  <button type="button" className="src-row" onClick={() => source.onGenerate('video')}>
                    <span className="src-ic">
                      <Icon name="video" />
                    </span>
                    <span className="src-tx">
                      <b>Generate video</b>
                      <span>Make a new video with AI</span>
                    </span>
                    <span className="src-cost" aria-label={`${COST.video} gems`}>
                      <GemIcon />
                      {COST.video}
                    </span>
                    <Icon name="chev" />
                  </button>
                )}
              </div>
              <div role="status">{source.problem && <p className="gen-error">{source.problem}</p>}</div>

              <button type="button" className="src-cancel" onClick={() => onStepChange('closed')}>
                Cancel
              </button>
            </div>
          </section>
        </>
      )}

      {/* Generate: reference photos or videos, and a description */}
      <input
        ref={referenceInputRef}
        type="file"
        accept={MEDIA_TYPES}
        multiple
        className="sr-only"
        aria-label={`Upload ${name} reference photos or videos`}
        tabIndex={-1}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          void addReferences(files);
        }}
      />
      <div
        className={cn('scrim', step === 'generate' && 'on')}
        style={{ zIndex: 37 }}
        aria-hidden="true"
        onClick={() => onStepChange('closed')}
      />
      <section
        ref={generateRef}
        className={cn('sheet page', step === 'generate' && 'open')}
        style={{ zIndex: 38 }}
        role="dialog"
        aria-modal="true"
        aria-label="Upload References"
        aria-hidden={step !== 'generate'}
        inert={step !== 'generate'}
        tabIndex={-1}
        data-slot={`${name}-generate-sheet`}
        onKeyDown={(e) => trapTab(e, generateRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-nav">
          <button type="button" className="nav-btn" onClick={() => onStepChange('source')}>
            Back
          </button>
          <h2>Upload References</h2>
          <span />
        </div>

        <div className="form-body gen-form">
          <div className="char-row">
            {references.map((reference, i) => {
              const dims = getImageDims(reference.src);
              const what = `reference ${reference.video ? 'video' : 'photo'} ${i + 1}`;
              return (
                <div key={reference.id} className={cn('char-card', name !== 'character' && 'whole')}>
                  <img
                    src={reference.src}
                    alt={what}
                    width={dims.width}
                    height={dims.height}
                    decoding="async"
                  />
                  {reference.video && (
                    <span className="is-video" aria-hidden="true">
                      <Icon name="video" />
                    </span>
                  )}
                  <button
                    type="button"
                    className="char-remove"
                    aria-label={`Remove ${what}`}
                    disabled={generating}
                    onClick={() => setReferences((prev) => prev.filter((r) => r.id !== reference.id))}
                  >
                    <Icon name="x" />
                  </button>
                </div>
              );
            })}

            {references.length < MAX_REFERENCES && (
              <button
                type="button"
                className="char-slot add addf"
                aria-label="Add reference photos or videos"
                disabled={generating}
                onClick={() => referenceInputRef.current?.click()}
              >
                <span className="sil">{slotArt}</span>
                <span className="pen">
                  <Icon name="square-pen" />
                </span>
              </button>
            )}
          </div>

          <label className="label" htmlFor={`${name}-generate-description`}>
            {describeLabel}
          </label>
          <textarea
            id={`${name}-generate-description`}
            className="field-textarea"
            placeholder={placeholder}
            maxLength={1000}
            value={description}
            readOnly={generating}
            onChange={(e) => {
              setDescription(e.target.value);
              setGenError('');
            }}
          />
          <div role="status">{genError && <p className="gen-error">{genError}</p>}</div>
        </div>

        <div className="sheet-foot">
          <button
            type="button"
            className={cn(
              'btn-primary gen-go',
              description.trim().length === 0 && 'off',
              generating && 'loading',
            )}
            disabled={!canGenerate}
            onClick={handleGenerate}
          >
            {generating ? (
              <span className="spin" aria-label={`Generating the ${what}`} />
            ) : (
              <>
                Generate
                <span className="cost">
                  <GemIcon />
                  {cost}
                </span>
              </>
            )}
          </button>
        </div>
      </section>
    </>
  );
}
