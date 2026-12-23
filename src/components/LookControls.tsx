import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Fill, GradientStop } from '../types';
import { GemIcon, Icon } from './Icons';
import { COST } from '../data/seed';
import { cn } from '../lib/cn';
import { mix } from '../lib/color';
import { gradientCss, MAX_STOPS } from '../lib/looks';
import type { Upload } from '../lib/uploads';

type Gradient = Extract<Fill, { kind: 'gradient' }>;
const HEX = /^#?([0-9a-f]{6})$/i;

export function Segments({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: { id: string; label: ReactNode }[];
  value: string;
  onPick: (id: string) => void;
}) {
  return (
    <div className="lk-seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={cn('cz-seg-btn', option.id === value && 'on')}
          aria-pressed={option.id === value}
          onClick={() => onPick(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Slider({
  id,
  label,
  min,
  max,
  value,
  shown = String(value),
  onChange,
}: {
  id: string;
  label: string;
  min: number;
  max: number;
  value: number;
  shown?: string;
  onChange: (value: number) => void;
}) {
  const at = (value - min) / (max - min);
  return (
    <div className="lk-slider">
      <div className="cz-line">
        <label className="cz-name" htmlFor={id}>
          {label}
        </label>
        <span className="cz-value">{shown}</span>
      </div>
      <input
        id={id}
        type="range"
        className="cz-range"
        min={min}
        max={max}
        value={value}
        aria-valuetext={shown}
        style={{ '--at': `calc(var(--thumb) / 2 + (100% - var(--thumb)) * ${at})` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

/** One plain colour: the browser's picker, or its code typed in. */
export function ColourField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  const isWrong = typed !== null && !HEX.test(typed.trim());
  return (
    <div className="lk-colour">
      <input
        type="color"
        className="cz-swatch"
        aria-label={`${label} colour`}
        value={value}
        onChange={(e) => {
          setTyped(null);
          onChange(e.target.value);
        }}
      />
      <input
        type="text"
        className="lk-hex"
        aria-label={`${label} colour code`}
        aria-invalid={isWrong}
        spellCheck={false}
        autoCapitalize="characters"
        maxLength={7}
        value={typed ?? value.slice(1).toUpperCase()}
        onChange={(e) => {
          const text = e.target.value;
          setTyped(text);
          const hex = text.trim().match(HEX)?.[1];
          if (hex) onChange(`#${hex.toLowerCase()}`);
        }}
        onBlur={() => setTyped(null)}
      />
    </div>
  );
}

/** A second colour of a part. Left alone it is worked out from the first. */
export function InkRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string;
  onChange: (hex: string | undefined) => void;
}) {
  return (
    <div className="lk-line lk-ink">
      <div className="cz-label">
        <span className="cz-name">{label}</span>
        <button
          type="button"
          className="cz-undo"
          aria-label={`Reset ${label.toLowerCase()}`}
          title={`Reset ${label.toLowerCase()}`}
          disabled={!value}
          onClick={() => onChange(undefined)}
        >
          <Icon name="replay" />
        </button>
      </div>
      <div className="cz-color">
        <span className="cz-value">{value ? value.slice(1).toUpperCase() : 'Auto'}</span>
        <input
          type="color"
          className={cn('cz-swatch', !value && 'auto')}
          aria-label={label}
          value={value ?? '#ffffff'}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}

/**
 * The colours along a gradient. A handle slides with a drag or the arrow keys,
 * and a click on one, or on its swatch, changes the colour.
 */
export function GradientEditor({ fill, onChange }: { fill: Gradient; onChange: (fill: Gradient) => void }) {
  const [picked, setPicked] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const swatches = useRef<(HTMLInputElement | null)[]>([]);
  const drag = useRef<{ index: number; from: number; moved: boolean } | null>(null);
  const { stops } = fill;
  const at = Math.min(picked, stops.length - 1);

  const setStop = (index: number, patch: Partial<{ color: string; place: number }>) =>
    onChange({
      ...fill,
      stops: stops.map((stop, i): GradientStop =>
        i === index
          ? [patch.color ?? stop[0], Math.min(100, Math.max(0, Math.round(patch.place ?? stop[1])))]
          : stop,
      ),
    });

  const placeAt = (clientX: number) => {
    const box = barRef.current?.getBoundingClientRect();
    return box ? ((clientX - box.left) / box.width) * 100 : 0;
  };

  /** A new colour lands in the widest gap, as the blend already shown there. */
  const addStop = () => {
    const sorted = [...stops].sort((a, b) => a[1] - b[1]);
    let gap = 0;
    for (let i = 1; i < sorted.length - 1; i++) {
      if (sorted[i + 1][1] - sorted[i][1] > sorted[gap + 1][1] - sorted[gap][1]) gap = i;
    }
    const [left, right] = [sorted[gap], sorted[gap + 1]];
    setPicked(stops.length);
    onChange({
      ...fill,
      stops: [...stops, [mix(left[0], right[0], 0.5), Math.round((left[1] + right[1]) / 2)]],
    });
  };

  const removeStop = (index: number) => {
    if (stops.length <= 2) return;
    setPicked(Math.max(0, index - 1));
    onChange({ ...fill, stops: stops.filter((_, i) => i !== index) });
  };

  return (
    <div className="lk-gradient">
      <div ref={barRef} className="lk-bar" style={{ backgroundImage: gradientCss({ stops, angle: 90 }) }}>
        {stops.map(([color, place], i) => (
          <button
            key={i}
            type="button"
            className={cn('lk-stop', i === at && 'on')}
            style={{ left: `${place}%`, background: color }}
            aria-label={`Colour ${i + 1}, at ${place}%`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { index: i, from: e.clientX, moved: false };
              setPicked(i);
            }}
            onPointerMove={(e) => {
              const now = drag.current;
              if (!now || now.index !== i) return;
              if (!now.moved && Math.abs(e.clientX - now.from) < 4) return;
              now.moved = true;
              setStop(i, { place: placeAt(e.clientX) });
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onClick={() => {
              const wasDragged = drag.current?.moved;
              drag.current = null;
              if (!wasDragged) swatches.current[i]?.click();
            }}
            onKeyDown={(e) => {
              const step = e.key === 'ArrowRight' ? 2 : e.key === 'ArrowLeft' ? -2 : 0;
              if (step) setStop(i, { place: place + step });
              else if (e.key === 'Delete' || e.key === 'Backspace') removeStop(i);
              else return;
              e.preventDefault();
            }}
          />
        ))}
      </div>
      <div className="lk-stops">
        <button
          type="button"
          className="lk-tool"
          aria-label="Add a colour"
          title="Add a colour"
          disabled={stops.length >= MAX_STOPS}
          onClick={addStop}
        >
          <Icon name="plus" />
        </button>
        {stops.map(([color], i) => (
          <input
            key={i}
            ref={(el) => {
              swatches.current[i] = el;
            }}
            type="color"
            className={cn('cz-swatch', i === at && 'on')}
            aria-label={`Change colour ${i + 1}`}
            value={color}
            onFocus={() => setPicked(i)}
            onChange={(e) => setStop(i, { color: e.target.value })}
          />
        ))}
        <button
          type="button"
          className="lk-tool"
          aria-label={`Remove colour ${at + 1}`}
          title="Remove the selected colour"
          disabled={stops.length <= 2}
          onClick={() => removeStop(at)}
        >
          <Icon name="trash" />
        </button>
      </div>
    </div>
  );
}

/** Stands where the image or video will be, and takes one in every way there is. */
export function EmptyFrame({ kind, busy, onUpload }: { kind: 'image' | 'video'; busy: boolean; onUpload: () => void }) {
  const hasMouse = window.matchMedia('(hover: hover)').matches;
  return (
    <button type="button" className="lk-empty" aria-disabled={busy} onClick={() => !busy && onUpload()}>
      {busy ? (
        <span className="spin lt" aria-label="Reading the file" />
      ) : (
        <>
          <Icon name={kind} />
          {hasMouse ? 'Drag in or paste an image or video' : 'Upload an image or video'}
        </>
      )}
    </button>
  );
}

/** The visitor's own images or videos, after the tile that adds one. */
export function UploadStrip({
  kind,
  uploads,
  pickedId,
  picture,
  busy,
  onUpload,
  onGenerate,
  onPick,
  onRemove,
}: {
  kind: 'image' | 'video';
  uploads: Upload[];
  pickedId?: string;
  /** A generated photo, which is kept with the theme. */
  picture?: string;
  busy: boolean;
  onUpload: () => void;
  /** Left out where nothing can be generated. */
  onGenerate?: () => void;
  onPick: (upload: Upload) => void;
  onRemove: (upload: Upload) => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const cost = kind === 'video' ? COST.video : COST.generate;
  const newest = uploads[0]?.id;
  useEffect(() => {
    stripRef.current?.scrollTo({ left: 0 });
  }, [newest]);

  return (
    <div ref={stripRef} className="lk-strip" role="group" aria-label={kind === 'image' ? 'Images' : 'Videos'}>
      <button type="button" className="lk-tile lk-up" aria-disabled={busy} onClick={() => !busy && onUpload()}>
        {busy ? (
          <span className="spin" aria-label="Reading the file" />
        ) : (
          <>
            <Icon name="arrow-up" />
            Upload
          </>
        )}
      </button>
      {onGenerate && (
        <button type="button" className="lk-tile lk-up" onClick={onGenerate}>
          <Icon name="wand" />
          Generate
          <span className="lk-cost" aria-label={`${cost} gems`}>
            <GemIcon />
            {cost}
          </span>
        </button>
      )}
      {picture && (
        <span className="lk-tile on" style={{ backgroundImage: `url("${picture}")` }} role="img" aria-label="Current picture" />
      )}
      {uploads.map((upload, i) => (
        <span key={upload.id} className="lk-slot">
          <button
            type="button"
            className={cn('lk-tile', upload.id === pickedId && 'on')}
            style={{ backgroundImage: `url("${upload.still}")` }}
            aria-label={`Use ${kind} ${i + 1}`}
            aria-pressed={upload.id === pickedId}
            onClick={() => onPick(upload)}
          />
          <button
            type="button"
            className="lk-forget"
            aria-label={`Delete ${kind} ${i + 1}`}
            title="Delete"
            onClick={() => onRemove(upload)}
          >
            <Icon name="x" />
          </button>
        </span>
      ))}
    </div>
  );
}
