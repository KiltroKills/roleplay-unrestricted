import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { Character, Fill, Look, LookPart, SilhouetteId, Theme } from '../types';
import { ColourField, GradientEditor, Segments, Slider, UploadStrip } from './LookControls';
import {
  BackgroundPreview,
  ButtonTypes,
  CardStyles,
  MenuPreview,
  TextEffects,
  TextPreview,
} from './LookPreviews';
import { Icon } from './Icons';
import { cn } from '../lib/cn';
import { fillCss, firstGradient, levelOf, LOOK_PARTS, lookVars, optionOf, PARTS } from '../lib/looks';
import { fadedTextOn, resolveColors } from '../lib/theme';
import { addUpload, findUpload, MAX_VIDEO_MB, removeUpload, useUploads, type Upload } from '../lib/uploads';

type Kind = 'colour' | Fill['kind'];

const LABELS: Record<LookPart, string> = {
  background: 'Background',
  menu: 'Menu',
  cards: 'Cards',
  text: 'Text',
  buttons: 'Buttons',
};

const PLACE_NAMES: Partial<Record<LookPart, string>> = {
  background: 'the background',
  menu: 'the menu',
  cards: 'cards',
};

const KINDS: { id: Kind; label: string }[] = [
  { id: 'colour', label: 'Colour' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'image', label: 'Image' },
  { id: 'video', label: 'Video' },
];

/** Shown above the colour, image and video choices: the picture of the whole part. */
const LEADS: LookPart[] = ['cards', 'buttons'];

const SHAPE_CORNERS: Record<string, number> = { square: 0, soft: 4, pill: 9 };

interface ColourRowsProps {
  draft: Theme;
  /** The look kept if the dialog is cancelled, so nothing it needs is deleted. */
  saved: Theme;
  character?: Character;
  silhouette: SilhouetteId;
  /** Goes up when the dialog closes, so a slow file cannot land in the next visit. */
  visit: RefObject<number>;
  openPart: LookPart | null;
  onOpenPart: (part: LookPart | null) => void;
  onUpdate: (patch: Partial<Theme>) => void;
  onChooseBackground: () => void;
}

/** The Colours tab: a row for each part, and a dropdown under the open one. */
export function ColourRows({
  draft,
  saved,
  character,
  silhouette,
  visit,
  openPart,
  onOpenPart,
  onUpdate,
  onChooseBackground,
}: ColourRowsProps) {
  const uploads = useUploads();
  /** The kind on show, which runs ahead of the look until a file is added. */
  const [kinds, setKinds] = useState<Partial<Record<LookPart, Kind>>>({});
  const [busyPart, setBusyPart] = useState<LookPart | null>(null);
  const [problem, setProblem] = useState('');
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  /** The part a chosen file is for. */
  const target = useRef<LookPart>('background');
  /** The last fill of each kind, to come back to when switching around. */
  const last = useRef<Record<string, Fill | undefined>>({});
  const lastPicture = useRef<string | undefined>(undefined);
  const openRow = useRef<HTMLDivElement>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const colors = resolveColors(draft);
  const faded = fadedTextOn(draft);

  useEffect(() => {
    setProblem('');
    setKinds({});
    if (!openPart) return;
    // Brings the whole dropdown into view once the dialog has grown.
    const frame = requestAnimationFrame(() => openRow.current?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(frame);
  }, [openPart]);

  // An upload adds controls, so the end of the dropdown is brought back into view.
  useEffect(() => {
    const row = openRow.current;
    if (!row) return;
    let height = row.offsetHeight;
    const resize = new ResizeObserver(() => {
      if (row.offsetHeight > height) row.scrollIntoView({ block: 'nearest' });
      height = row.offsetHeight;
    });
    resize.observe(row);
    return () => resize.disconnect();
  }, [openPart]);

  const lookOf = (part: LookPart): Look | undefined => draftRef.current.looks?.[part];

  const setLook = (part: LookPart, patch: Partial<Look>, rest: Partial<Theme> = {}) =>
    onUpdate({
      ...rest,
      looks: { ...draftRef.current.looks, [part]: { ...lookOf(part), ...patch } },
    });

  const kindOf = (part: LookPart): Kind => {
    const fill = draft.looks?.[part]?.fill;
    if (fill && fillCss(fill, false)) return fill.kind;
    return part === 'background' && draft.backgroundImage ? 'image' : 'colour';
  };

  const wear = (part: LookPart, fill: Fill | undefined, backgroundImage?: string) => {
    if (fill) last.current[`${part}/${fill.kind}`] = fill;
    const look = lookOf(part);
    const patch: Partial<Look> = { fill };
    // A frame is where a card has room for a fill.
    if (part === 'cards' && fill && ['flat', 'glass'].includes(optionOf('cards', look, 'style'))) {
      patch.options = { ...look?.options, style: 'frame' };
    }
    setLook(part, patch, part === 'background' ? { backgroundImage } : {});
  };

  const handleKind = (part: LookPart, kind: Kind) => {
    setProblem('');
    setKinds((prev) => ({ ...prev, [part]: kind }));
    if (kind === kindOf(part)) return;
    const now = lookOf(part)?.fill;
    if (now) last.current[`${part}/${now.kind}`] = now;
    if (part === 'background' && draft.backgroundImage) lastPicture.current = draft.backgroundImage;
    if (kind === 'colour') return wear(part, undefined);
    const before = last.current[`${part}/${kind}`];
    if (kind === 'gradient') return wear(part, before ?? firstGradient(colors[part]));
    // Nothing comes with the app: until a file is added, only Upload is there.
    if (before && findUpload(before)) wear(part, before);
    else if (part === 'background' && kind === 'image' && lastPicture.current) {
      wear(part, undefined, lastPicture.current);
    }
  };

  const chooseFile = (part: LookPart, kind: 'image' | 'video') => {
    setProblem('');
    target.current = part;
    // The background's photo can also be generated, so it has a sheet of its own.
    if (part === 'background' && kind === 'image') onChooseBackground();
    else (kind === 'image' ? imageInput : videoInput).current?.click();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>, kind: 'image' | 'video') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const part = target.current;
    const thisVisit = visit.current;
    if (!file.type.startsWith(`${kind}/`)) {
      setProblem(kind === 'image' ? 'That is not an image. Try a JPG or PNG.' : 'That is not a video. Try an MP4.');
      return;
    }
    if (kind === 'video' && file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setProblem(`That video is over ${MAX_VIDEO_MB} MB. Try a shorter one.`);
      return;
    }
    setBusyPart(part);
    try {
      const { upload, isKept } = await addUpload(file);
      if (thisVisit !== visit.current) return;
      wear(part, { kind, id: upload.id, tone: upload.tone });
      if (!isKept) setProblem('This browser has no room to keep it. It lasts until you close the page.');
    } catch {
      if (thisVisit !== visit.current) return;
      setProblem(
        kind === 'image'
          ? 'That image could not be opened. Try a JPG or PNG.'
          : 'That video could not be opened. Try an MP4.',
      );
    } finally {
      setBusyPart(null);
    }
  };

  const isSavedLook = (id: string) =>
    LOOK_PARTS.some((part) => {
      const fill = saved.looks?.[part]?.fill;
      return !!fill && fill.kind !== 'gradient' && fill.id === id;
    });

  const handleRemoveUpload = (upload: Upload) => {
    const looks = { ...draftRef.current.looks };
    for (const part of LOOK_PARTS) {
      const fill = looks[part]?.fill;
      if (fill && fill.kind !== 'gradient' && fill.id === upload.id) looks[part] = { ...looks[part], fill: undefined };
    }
    onUpdate({ looks });
    // Stays among the images or videos, where the file was.
    if (openPart) setKinds((prev) => ({ ...prev, [openPart]: upload.kind }));
    removeUpload(upload.id);
  };

  const setOption = (part: LookPart, id: string, value: string) =>
    setLook(part, { options: { ...lookOf(part)?.options, [id]: value } });

  const reset = (part: LookPart) => {
    setKinds((prev) => ({ ...prev, [part]: 'colour' }));
    setProblem('');
    const looks = { ...draftRef.current.looks };
    delete looks[part];
    onUpdate({ [part]: undefined, looks, ...(part === 'background' ? { backgroundImage: undefined } : {}) });
  };

  const dropdown = (part: LookPart) => {
    const kind = kinds[part] ?? kindOf(part);
    const isWorn = kind === kindOf(part);
    const saved = draft.looks?.[part];
    const fill = isWorn ? saved?.fill : undefined;
    const picture = part === 'background' && isWorn && kind === 'image' && !fill ? draft.backgroundImage : undefined;
    // The photo set by right click takes the same options as an uploaded one.
    const look: Look = picture ? { ...saved, fill: { kind: 'image', id: 'picture', tone: '#000000' } } : { ...saved, fill };
    const choices = PARTS[part].choices.filter((c) => !['style', 'type', 'effect'].includes(c.id) && (c.when?.(look) ?? true));
    const levels = PARTS[part].levels.filter((l) => l.when?.(look) ?? true);
    const isFile = kind === 'image' || kind === 'video';
    const files = uploads.filter((u) => u.kind === kind);

    const strip = isFile && (
      <UploadStrip
        kind={kind}
        uploads={files}
        pickedId={fill && fill.kind !== 'gradient' ? fill.id : undefined}
        picture={picture}
        busy={busyPart === part}
        canRemove={(id) => !isSavedLook(id)}
        onUpload={() => chooseFile(part, kind)}
        onPick={(upload) => wear(part, { kind, id: upload.id, tone: upload.tone })}
        onRemove={handleRemoveUpload}
      />
    );
    const kindPicker = (
      <Segments
        label={`Fill the ${LABELS[part].toLowerCase()} with`}
        options={KINDS}
        value={kind}
        onPick={(id) => handleKind(part, id as Kind)}
      />
    );

    return (
      <div className="lk-body" id={`cz-more-${part}`}>
        {!LEADS.includes(part) && kindPicker}
        {part === 'background' && kind !== 'colour' && isWorn && (
          <BackgroundPreview
            theme={draft}
            onReplace={isFile ? () => chooseFile(part, kind) : undefined}
            onRemove={() => handleKind(part, 'colour')}
          />
        )}
        {part === 'menu' && <MenuPreview theme={draft} />}
        {part === 'cards' && (
          <CardStyles
            theme={draft}
            character={character}
            silhouette={silhouette}
            onPick={(style) => setOption(part, 'style', style)}
          />
        )}
        {part === 'text' && <TextPreview theme={draft} name={character?.name ?? 'Your character'} />}
        {part === 'buttons' && (
          <ButtonTypes
            theme={draft}
            vars={lookVars({ ...draft.looks, buttons: draft.looks?.buttons ?? {} }, colors, true) as CSSProperties}
            onPick={(type) => setOption(part, 'type', type)}
          />
        )}
        {LEADS.includes(part) && kindPicker}

        {kind === 'colour' && (
          <ColourField
            label={LABELS[part]}
            value={colors[part]}
            onChange={(hex) => onUpdate({ [part]: hex })}
          />
        )}
        {fill?.kind === 'gradient' && <GradientEditor fill={fill} onChange={(next) => wear(part, next)} />}
        {strip}
        {problem && (
          <p className="lk-problem" role="alert">
            {problem}
          </p>
        )}

        {part === 'text' && <TextEffects theme={draft} onPick={(effect) => setOption(part, 'effect', effect)} />}
        {choices.map((choice) => (
          <div className="lk-line" key={choice.id}>
            <span className="cz-name">{choice.label}</span>
            <Segments
              label={choice.label}
              options={choice.options
                .filter((o) => !(o.id === 'tile' && kind === 'video'))
                .map((o) => ({
                  id: o.id,
                  label:
                    choice.id === 'shape' ? (
                      <>
                        <i className="lk-shape" style={{ borderRadius: SHAPE_CORNERS[o.id] }} />
                        {o.label}
                      </>
                    ) : (
                      o.label
                    ),
                }))}
              value={optionOf(part, look, choice.id)}
              onPick={(id) => setOption(part, choice.id, id)}
            />
          </div>
        ))}
        {(levels.length > 0 || fill?.kind === 'gradient') && (
          <div className="lk-levels">
            {fill?.kind === 'gradient' && (
              <Slider
                id={`cz-${part}-angle`}
                label="Angle"
                min={0}
                max={360}
                value={fill.angle}
                shown={`${fill.angle}°`}
                onChange={(angle) => wear(part, { ...fill, angle })}
              />
            )}
            {levels.map((level) => {
              const value = levelOf(part, look, level.id);
              return (
                <Slider
                  key={level.id}
                  id={`cz-${part}-${level.id}`}
                  label={typeof level.label === 'string' ? level.label : level.label(look)}
                  min={level.min}
                  max={level.max}
                  value={value}
                  shown={level.show?.(value)}
                  onChange={(next) => setLook(part, { levels: { ...lookOf(part)?.levels, [level.id]: next } })}
                />
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <input
        ref={imageInput}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Upload an image"
        tabIndex={-1}
        onChange={(e) => handleFile(e, 'image')}
      />
      <input
        ref={videoInput}
        type="file"
        accept="video/*"
        className="sr-only"
        aria-label="Upload a video"
        tabIndex={-1}
        onChange={(e) => handleFile(e, 'video')}
      />
      {LOOK_PARTS.map((part) => {
        const label = LABELS[part];
        const isOpen = openPart === part;
        const kind = kindOf(part);
        const isChanged =
          !!draft[part] || !!draft.looks?.[part] || (part === 'background' && !!draft.backgroundImage);
        const cover = fillCss(draft.looks?.[part]?.fill, false) ??
          (part === 'background' && draft.backgroundImage ? `url("${draft.backgroundImage}")` : null);
        const toggle = () => onOpenPart(isOpen ? null : part);
        return (
          <div key={part} ref={isOpen ? openRow : undefined} className={cn('lk-part', isOpen && 'open')}>
            <div className="cz-row beside">
              <div className="cz-line">
                <div>
                  <div className="cz-label">
                    <label className="cz-name" htmlFor={`cz-${part}`}>
                      {label}
                    </label>
                    <button
                      type="button"
                      className="cz-undo"
                      aria-label={`Reset ${label.toLowerCase()}`}
                      title={`Reset ${label.toLowerCase()}`}
                      disabled={!isChanged}
                      onClick={() => {
                        reset(part);
                        // This button turns off now, so focus stays in the row.
                        document.getElementById(`cz-arrow-${part}`)?.focus({ preventScroll: true });
                      }}
                    >
                      <Icon name="replay" />
                    </button>
                  </div>
                  {part === 'text' && faded.length > 0 && (
                    <p className="cz-hint">
                      Too faint on {faded.map((k) => PLACE_NAMES[k] ?? k).join(' and ')}, so black or white
                      shows there.
                    </p>
                  )}
                </div>
                <div className="cz-color">
                  <span className="cz-value">
                    {kind === 'colour' ? colors[part].slice(1).toUpperCase() : KINDS.find((k) => k.id === kind)?.label}
                  </span>
                  <div className="lk-split">
                    {cover ? (
                      <button
                        id={`cz-${part}`}
                        type="button"
                        className="cz-swatch lk-swatch"
                        style={{ backgroundImage: cover }}
                        aria-label={`${label}: ${kind}`}
                        onClick={toggle}
                      />
                    ) : (
                      <input
                        id={`cz-${part}`}
                        type="color"
                        className="cz-swatch"
                        value={colors[part]}
                        onChange={(e) => onUpdate({ [part]: e.target.value })}
                      />
                    )}
                    <button
                      id={`cz-arrow-${part}`}
                      type="button"
                      className="lk-arrow"
                      aria-label={`More for ${label.toLowerCase()}`}
                      aria-expanded={isOpen}
                      aria-controls={isOpen ? `cz-more-${part}` : undefined}
                      onClick={toggle}
                    >
                      <Icon name="chev" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            {isOpen && dropdown(part)}
          </div>
        );
      })}
    </>
  );
}
