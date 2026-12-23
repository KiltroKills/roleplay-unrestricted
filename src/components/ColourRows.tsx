import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { Character, Fill, Look, LookPart, SilhouetteId, Theme } from '../types';
import { ColourField, EmptyFrame, GradientEditor, InkRow, Segments, Slider, UploadStrip } from './LookControls';
import {
  BackgroundPreview,
  ButtonTypes,
  CardStyles,
  NamesPreview,
  TextEffects,
  TextPreview,
} from './LookPreviews';
import { Icon } from './Icons';
import { fontStack, getFont } from '../data/fonts';
import { isVideo, MEDIA_TYPES, takeUpload } from '../lib/art';
import { canMakeClips } from '../lib/clip';
import { cn } from '../lib/cn';
import { pickMedia } from '../lib/fileDrop';
import { asShown, CHAT_PARTS, fillCss, firstGradient, levelOf, LOOK_PARTS, lookVars, optionOf, PARTS } from '../lib/looks';
import { withoutUpload } from '../lib/own';
import { resolveColors } from '../lib/theme';
import { dropUpload, findUpload, isListed, offered, useUploads, type Upload } from '../lib/uploads';

type Kind = 'colour' | Fill['kind'];

const LABELS: Record<LookPart, string> = {
  background: 'Background',
  menu: 'Menu',
  cards: 'Cards',
  text: 'Text',
  names: 'Names',
  buttons: 'Buttons',
  theirs: 'Their messages',
  yours: 'Your messages',
  composer: 'Message box',
};

/** What an untouched row says in place of a colour code, since its colour is not its own. */
const LINKED: Partial<Record<LookPart, string>> = {
  names: 'Auto',
  theirs: 'Same as cards',
  yours: 'Same as buttons',
  composer: 'Same as cards',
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

/** Takes files that were dropped on the page or pasted. Empty while the rows have no place for one. */
export type DropPlace = RefObject<((files: File[]) => void) | null>;

interface ColourRowsProps {
  /** The rows to show, in order. */
  parts?: LookPart[];
  draft: Theme;
  character?: Character;
  silhouette: SilhouetteId;
  /** Goes up when the dialog closes, so a slow file cannot land in the next visit. */
  visit: RefObject<number>;
  /** Filled in here, for the dialog to hand dropped files to. */
  dropPlace: DropPlace;
  openPart: LookPart | null;
  /** Left out when one part is all there is, which then stays open. */
  onOpenPart?: (part: LookPart | null) => void;
  /** Shows this part alone. */
  only?: LookPart;
  /** Starts the ids of its controls: more than one set of rows can be on the page. */
  ids?: string;
  /** The background is a chat's own. Its files go with the chat, so Customize does not offer them. */
  isPlace?: boolean;
  /** For a background that can go along with the app's: whether it has its own, and what Reset does then. */
  follows?: { isOwn: boolean; onFollow: () => void };
  /** Taken as soon as the rows are there: it was dropped on what the dialog is for. */
  startFile?: File;
  /** What changes, given the look at that moment: a file can still be loading while other things are picked. */
  onUpdate: (change: (now: Theme) => Partial<Theme>) => void;
  onGenerateBackground: (kind: 'image' | 'video') => void;
  onChooseNamesFont?: () => void;
}

/** A row for each part, and a dropdown under the open one. */
export function ColourRows({
  parts = [],
  draft,
  character,
  silhouette,
  visit,
  dropPlace,
  openPart,
  onOpenPart,
  only,
  ids = 'cz',
  isPlace,
  follows,
  startFile,
  onUpdate,
  onGenerateBackground,
  onChooseNamesFont,
}: ColourRowsProps) {
  const uploads = useUploads();
  /** The kind on show, which runs ahead of the look until a file is added. */
  const [kinds, setKinds] = useState<Partial<Record<LookPart, Kind>>>({});
  const [busyPart, setBusyPart] = useState<LookPart | null>(null);
  const [problem, setProblem] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  /** The part a chosen file is for. */
  const target = useRef<LookPart>('background');
  /** The last fill of each kind, to come back to when switching around. */
  const last = useRef<Record<string, Fill | undefined>>({});
  const lastPicture = useRef<string | undefined>(undefined);
  const openRow = useRef<HTMLDivElement>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // What follows another part does so as that shows. A picked colour stays, to go back to.
  const shown = asShown(draft);
  const colors = resolveColors(shown);
  for (const part of LOOK_PARTS) colors[part] = draft[part] ?? colors[part];

  useEffect(() => {
    setProblem('');
    setKinds({});
    if (!openPart || only) return;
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
    onUpdate(({ looks }) => ({ ...rest, looks: { ...looks, [part]: { ...looks?.[part], ...patch } } }));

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
    if (isListed(before)) wear(part, before);
    else if (part === 'background' && kind === 'image' && lastPicture.current) {
      wear(part, undefined, lastPicture.current);
    }
  };

  const chooseFile = (part: LookPart) => {
    setProblem('');
    target.current = part;
    fileInput.current?.click();
  };

  /** Goes to Image or Video, whichever the file is. */
  const takeFile = async (part: LookPart, file: File) => {
    const thisVisit = visit.current;
    handleKind(part, isVideo(file) ? 'video' : 'image');
    setBusyPart(part);
    const { upload, problem: trouble = '' } = await takeUpload(file, isPlace ? 'place' : undefined);
    setBusyPart(null);
    if (thisVisit !== visit.current) return;
    if (upload) wear(part, { kind: upload.kind, id: upload.id, tone: upload.tone });
    setProblem(trouble);
  };

  // A dropped or pasted file goes to the open part, once that is on Image or Video. Alone, it takes one at any time.
  useEffect(() => {
    const isFile = !!openPart && ['image', 'video'].includes(kinds[openPart] ?? kindOf(openPart));
    dropPlace.current =
      openPart && (only || isFile)
        ? (files) => {
            if (busyPart) return;
            void takeFile(openPart, pickMedia(files));
          }
        : null;
    return () => {
      dropPlace.current = null;
    };
  });

  const hasStarted = useRef(false);
  useEffect(() => {
    if (!startFile || hasStarted.current) return;
    hasStarted.current = true;
    void takeFile('background', startFile);
  }, []);

  /** Stays among the images or videos, where the file was. */
  const handleRemoveUpload = (part: LookPart, upload: Upload) => {
    setProblem('');
    setKinds((prev) => ({ ...prev, [part]: upload.kind }));
    onUpdate((now) => withoutUpload(now, upload.id));
    dropUpload(upload.id);
  };

  /** Deletes what the background's preview shows. */
  const handleRemoveWorn = () => {
    const upload = findUpload(lookOf('background')?.fill);
    if (upload) return handleRemoveUpload('background', upload);
    if (kindOf('background') === 'gradient') {
      handleKind('background', 'colour');
      delete last.current['background/gradient'];
      return;
    }
    // A generated photo is kept in the look itself.
    lastPicture.current = undefined;
    setKinds((prev) => ({ ...prev, background: 'image' }));
    onUpdate(() => ({ backgroundImage: undefined }));
  };

  const setOption = (part: LookPart, id: string, value: string) =>
    setLook(part, { options: { ...lookOf(part)?.options, [id]: value } });

  const reset = (part: LookPart) => {
    setProblem('');
    if (follows) {
      setKinds({});
      follows.onFollow();
      return;
    }
    setKinds((prev) => ({ ...prev, [part]: 'colour' }));
    onUpdate((now) => {
      const looks = { ...now.looks };
      delete looks[part];
      return { [part]: undefined, looks, ...(part === 'background' ? { backgroundImage: undefined } : {}) };
    });
  };

  const dropdown = (part: LookPart) => {
    const kind = kinds[part] ?? kindOf(part);
    const isWorn = kind === kindOf(part);
    const saved = draft.looks?.[part];
    const fill = isWorn ? saved?.fill : undefined;
    const picture = part === 'background' && isWorn && kind === 'image' && !fill ? draft.backgroundImage : undefined;
    // A generated photo takes the same options as an uploaded one.
    const look: Look = picture ? { ...saved, fill: { kind: 'image', id: 'picture', tone: '#000000' } } : { ...saved, fill };
    const choices = PARTS[part].choices.filter((c) => !['style', 'type', 'effect'].includes(c.id) && (c.when?.(look) ?? true));
    const levels = PARTS[part].levels.filter((l) => l.when?.(look) ?? true);
    const isBox = CHAT_PARTS.includes(part);
    const hasRim = isBox && ['line', 'glow'].includes(optionOf(part, look, 'edge'));
    const isFile = kind === 'image' || kind === 'video';

    const strip = isFile && (
      <UploadStrip
        kind={kind}
        uploads={offered(uploads, kind, fill, isPlace)}
        pickedId={fill && fill.kind !== 'gradient' ? fill.id : undefined}
        picture={picture}
        busy={busyPart === part}
        onUpload={() => chooseFile(part)}
        onGenerate={
          part === 'background' && (kind === 'image' || canMakeClips) ? () => onGenerateBackground(kind) : undefined
        }
        onPick={(upload) => wear(part, { kind, id: upload.id, tone: upload.tone })}
        onRemove={(upload) => handleRemoveUpload(part, upload)}
      />
    );
    const kindPicker = (
      <Segments
        label={`Fill ${LABELS[part].toLowerCase()} with`}
        options={KINDS}
        value={kind}
        onPick={(id) => handleKind(part, id as Kind)}
      />
    );

    return (
      <div className="lk-body" id={`${ids}-more-${part}`}>
        {!LEADS.includes(part) && kindPicker}
        {part === 'background' && kind !== 'colour' && isWorn && (
          <BackgroundPreview
            theme={draft}
            onReplace={isFile ? () => chooseFile(part) : undefined}
            onRemove={handleRemoveWorn}
          />
        )}
        {part === 'cards' && (
          <CardStyles
            theme={draft}
            character={character}
            silhouette={silhouette}
            onPick={(style) => setOption(part, 'style', style)}
          />
        )}
        {part === 'text' && <TextPreview theme={shown} name={character?.name ?? 'Your character'} />}
        {part === 'names' && <NamesPreview theme={shown} name={character?.name ?? 'Your character'} />}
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
            onChange={(hex) => onUpdate(() => ({ [part]: hex }))}
          />
        )}
        {fill?.kind === 'gradient' && <GradientEditor fill={fill} onChange={(next) => wear(part, next)} />}
        {isFile && !fill && !picture && (
          <EmptyFrame kind={kind} busy={busyPart === part} onUpload={() => chooseFile(part)} />
        )}
        {strip}
        {problem && (
          <p className="lk-problem" role="alert">
            {problem}
          </p>
        )}

        {isBox && <InkRow label="Text colour" value={look.ink} onChange={(ink) => setLook(part, { ink })} />}
        {(part === 'text' || part === 'names') && (
          <TextEffects theme={draft} part={part} onPick={(effect) => setOption(part, 'effect', effect)} />
        )}
        {part === 'names' && (
          <div className="lk-line">
            <span className="cz-name">Font</span>
            <button type="button" className="cz-font-btn" aria-haspopup="dialog" onClick={onChooseNamesFont}>
              <span style={look.font ? { fontFamily: fontStack(look.font) } : undefined}>
                {look.font ? getFont(look.font).label : 'Same as the app'}
              </span>
              <Icon name="chev" />
            </button>
          </div>
        )}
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
        {hasRim && <InkRow label="Edge colour" value={look.rim} onChange={(rim) => setLook(part, { rim })} />}
        {(levels.length > 0 || fill?.kind === 'gradient') && (
          <div className="lk-levels">
            {fill?.kind === 'gradient' && (
              <Slider
                id={`${ids}-${part}-angle`}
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
                  id={`${ids}-${part}-${level.id}`}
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
        ref={fileInput}
        type="file"
        accept={MEDIA_TYPES}
        className="sr-only"
        aria-label="Upload an image or a video"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void takeFile(target.current, file);
        }}
      />
      {(only ? [only] : parts).map((part) => {
        const label = LABELS[part];
        const isOpen = openPart === part;
        const kind = kindOf(part);
        const isChanged = follows
          ? follows.isOwn
          : !!draft[part] || !!draft.looks?.[part] || (part === 'background' && !!draft.backgroundImage);
        const resetLabel = follows ? 'Same as the whole app' : `Reset ${label.toLowerCase()}`;
        const cover = fillCss(draft.looks?.[part]?.fill, false) ??
          (part === 'background' && draft.backgroundImage ? `url("${draft.backgroundImage}")` : null);
        const toggle = () => onOpenPart?.(isOpen ? null : part);
        return (
          <div key={part} ref={isOpen ? openRow : undefined} className={cn('lk-part', isOpen && 'open')}>
            <div className="cz-row beside">
              <div className="cz-line">
                <div>
                  <div className="cz-label">
                    <label className="cz-name" htmlFor={`${ids}-${part}`}>
                      {label}
                    </label>
                    <button
                      type="button"
                      className="cz-undo"
                      aria-label={resetLabel}
                      title={resetLabel}
                      disabled={!isChanged}
                      onClick={() => {
                        reset(part);
                        // This button turns off now, so focus stays in the row.
                        document.getElementById(`${ids}-${onOpenPart ? 'arrow-' : ''}${part}`)?.focus({ preventScroll: true });
                      }}
                    >
                      <Icon name="replay" />
                    </button>
                  </div>
                </div>
                <div className="cz-color">
                  <span className="cz-value">
                    {kind !== 'colour'
                      ? KINDS.find((k) => k.id === kind)?.label
                      : ((draft[part] ? undefined : LINKED[part]) ?? colors[part].slice(1).toUpperCase())}
                  </span>
                  <div className="lk-split">
                    {cover ? (
                      <button
                        id={`${ids}-${part}`}
                        type="button"
                        className="cz-swatch lk-swatch"
                        style={{ backgroundImage: cover }}
                        aria-label={`${label}: ${kind}`}
                        onClick={toggle}
                      />
                    ) : (
                      <input
                        id={`${ids}-${part}`}
                        type="color"
                        className="cz-swatch"
                        value={colors[part]}
                        onChange={(e) => {
                          const hex = e.target.value;
                          onUpdate(() => ({ [part]: hex }));
                        }}
                      />
                    )}
                    {onOpenPart && (
                      <button
                        id={`${ids}-arrow-${part}`}
                        type="button"
                        className="lk-arrow"
                        aria-label={`More for ${label.toLowerCase()}`}
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? `${ids}-more-${part}` : undefined}
                        onClick={toggle}
                      >
                        <Icon name="chev" />
                      </button>
                    )}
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
