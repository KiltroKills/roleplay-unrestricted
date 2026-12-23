import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { Fill, OwnLook } from '../types';
import type { DropPlace } from './ColourRows';
import { Icon } from './Icons';
import { ColourField, EmptyFrame, GradientEditor, Segments, Slider, UploadStrip } from './LookControls';
import { SearchField } from './SearchField';
import { FONTS, fontStack, getFont, previewStack } from '../data/fonts';
import { isVideo, MEDIA_TYPES, takeUpload } from '../lib/art';
import { cn } from '../lib/cn';
import { pickMedia } from '../lib/fileDrop';
import type { Live } from '../lib/live';
import { fillCss, firstGradient } from '../lib/looks';
import { MAX_CORNER, OWN_RANGE, SAYS_LIMIT } from '../lib/own';
import { SWAP_ICONS, type Part, type Piece } from '../lib/parts';
import { nameMatches } from '../lib/search';
import { dropUpload, isListed, offered, useUploads } from '../lib/uploads';

type Corners = [number, number, number, number];
type SliderKey = keyof typeof OWN_RANGE;

export interface OwnControlsProps {
  part: Part;
  piece: Piece;
  /** What is picked here, and that on top of the plain look while another state is changed. */
  look: OwnLook;
  shown: OwnLook;
  live: Live;
  isNormal: boolean;
  /** Off for a single card, which keeps the height of its row. */
  canBeTall: boolean;
  /** Its words now, when they can be written anew, and what was picked for them. */
  words?: string;
  says?: string;
  iconName?: string;
  icon?: string;
  onChange: (patch: OwnLook) => void;
  /** Changes a single one, whatever else is picked goes for: words and icons differ from row to row. */
  onChangeOne: (patch: OwnLook) => void;
  /** Goes up when picking ends, so a slow file cannot land in the next one. */
  visit: RefObject<number>;
  dropPlace: DropPlace;
  /** Takes an upload off everything before it is deleted. */
  onForget: (uploadId: string) => void;
}

/** The options for one kind of thing, always in the same order. */
export function OwnControls(props: OwnControlsProps) {
  const { kind } = props.piece;
  if (kind === 'box') return <BoxControls {...props} />;
  if (kind === 'words') return <WordsControls {...props} />;
  if (kind === 'icon') return <IconControls {...props} />;
  return <PictureControls {...props} />;
}

export function Section({
  title,
  isChanged,
  onReset,
  children,
}: {
  title: string;
  isChanged?: boolean;
  onReset?: () => void;
  children: ReactNode;
}) {
  return (
    <section className="pp-section">
      <div className="pp-title">
        <h3>{title}</h3>
        {onReset && (
          <button
            type="button"
            className="cz-undo"
            aria-label={`Reset ${title.toLowerCase()}`}
            title={`Reset ${title.toLowerCase()}`}
            disabled={!isChanged}
            onClick={onReset}
          >
            <Icon name="replay" />
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

/** A section that knows its options, so its arrow can take them back. */
function Options({
  title,
  options,
  look,
  onChange,
  children,
}: {
  title: string;
  options: (keyof OwnLook)[];
  look: OwnLook;
  onChange: (patch: OwnLook) => void;
  children: ReactNode;
}) {
  return (
    <Section
      title={title}
      isChanged={options.some((option) => look[option] !== undefined)}
      onReset={() => onChange(Object.fromEntries(options.map((option) => [option, undefined])))}
    >
      {children}
    </Section>
  );
}

function Level({
  option,
  label,
  value,
  unit = '',
  max,
  shown,
  onChange,
}: {
  option: SliderKey;
  label: string;
  value?: number;
  unit?: string;
  max?: number;
  shown?: (value: number) => string;
  onChange: (value: number) => void;
}) {
  const range = OWN_RANGE[option];
  const top = max ?? range.max;
  const now = Math.min(top, Math.max(range.min, value ?? range.start));
  return (
    <Slider
      id={`pp-${option}`}
      label={label}
      min={range.min}
      max={top}
      value={now}
      shown={shown?.(now) ?? `${now}${unit}`}
      onChange={onChange}
    />
  );
}

/* ---------- A colour, a gradient, an image or a video ---------- */

type FillKind = 'none' | 'colour' | Fill['kind'];
const FILL_KINDS: { id: FillKind; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'colour', label: 'Colour' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'image', label: 'Image' },
  { id: 'video', label: 'Video' },
];

function FillOptions({
  part,
  piece,
  look,
  shown,
  live,
  onChange,
  visit,
  dropPlace,
  onForget,
}: OwnControlsProps) {
  const uploads = useUploads();
  const isWords = piece.kind === 'words';
  const hasNone = !isWords && part.id !== 'chat-page';
  const worn: FillKind =
    shown.fill === 'none'
      ? 'none'
      : (shown.fill?.kind ?? (hasNone && live.isBare && !shown.color ? 'none' : 'colour'));
  /** Runs ahead of the look until a file is added. */
  const [ahead, setAhead] = useState<FillKind | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const last = useRef<Partial<Record<FillKind, Fill>>>({});
  const kind = ahead ?? worn;
  // One whose file is missing shows nothing, so the way to add one is there again.
  const isWorn = !!shown.fill && shown.fill !== 'none' && shown.fill.kind === kind && !!fillCss(shown.fill, false);
  const fill = isWorn && shown.fill !== 'none' ? shown.fill : undefined;
  const color = shown.color ?? (isWords ? live.color : live.background);
  // A card shows its fill around the photo, so it takes a frame along.
  const isCard = part.sizes === 'card' && piece === part.pieces[0];

  const wear = (patch: OwnLook) =>
    onChange({ ...patch, ...(isCard && patch.fill !== 'none' && !shown.frame && { frame: 8 }) });

  const pickKind = (next: FillKind) => {
    setProblem('');
    if (shown.fill && shown.fill !== 'none') last.current[shown.fill.kind] = shown.fill;
    setAhead(next);
    if (next === worn) return;
    if (next === 'none') onChange({ fill: 'none' });
    else if (next === 'colour') wear({ fill: undefined, color });
    else if (next === 'gradient') wear({ fill: last.current.gradient ?? firstGradient(color) });
    else if (isListed(last.current[next])) wear({ fill: last.current[next] });
  };

  /** Goes to Image or Video, whichever the file is. */
  const takeFile = async (file: File) => {
    const thisVisit = visit.current;
    setProblem('');
    setAhead(isVideo(file) ? 'video' : 'image');
    setIsBusy(true);
    const { upload, problem: trouble = '' } = await takeUpload(file);
    setIsBusy(false);
    if (thisVisit !== visit.current) return;
    if (upload) wear({ fill: { kind: upload.kind, id: upload.id, tone: upload.tone } });
    setProblem(trouble);
  };

  const isFile = kind === 'image' || kind === 'video';
  // A dropped or pasted file lands here once Image or Video is picked.
  useEffect(() => {
    if (!isFile) return;
    dropPlace.current = (files) => {
      if (!isBusy) void takeFile(pickMedia(files));
    };
    return () => {
      dropPlace.current = null;
    };
  });

  const kinds = piece.isPlain ? [] : FILL_KINDS.filter((k) => k.id !== 'none' || hasNone);
  return (
    <Options
      title={isWords ? 'Colour' : isCard ? 'Frame' : 'Fill'}
      options={['fill', 'color', 'clear', 'blur', 'dim', 'zoom', 'up', 'speed', 'frame']}
      look={look}
      onChange={(patch) => {
        setAhead(null);
        onChange(patch);
      }}
    >
      {kinds.length > 0 && (
        <Segments label="Fill with" options={kinds} value={kind} onPick={(id) => pickKind(id as FillKind)} />
      )}
      {kind === 'colour' && (
        <ColourField label={piece.label} value={color} onChange={(hex) => wear({ fill: undefined, color: hex })} />
      )}
      {fill?.kind === 'gradient' && <GradientEditor fill={fill} onChange={(next) => wear({ fill: next })} />}
      {isFile && (
        <>
          <input
            ref={input}
            type="file"
            accept={MEDIA_TYPES}
            className="sr-only"
            aria-label="Upload an image or a video"
            tabIndex={-1}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void takeFile(file);
            }}
          />
          {!fill && <EmptyFrame kind={kind} busy={isBusy} onUpload={() => input.current?.click()} />}
          <UploadStrip
            kind={kind}
            uploads={offered(uploads, kind, fill)}
            pickedId={fill && fill.kind !== 'gradient' ? fill.id : undefined}
            busy={isBusy}
            onUpload={() => input.current?.click()}
            onPick={(upload) => wear({ fill: { kind, id: upload.id, tone: upload.tone } })}
            onRemove={(upload) => {
              setProblem('');
              // Stays among the images or videos, where the file was.
              setAhead(kind);
              onForget(upload.id);
              dropUpload(upload.id);
            }}
          />
        </>
      )}
      {problem && (
        <p className="lk-problem" role="alert">
          {problem}
        </p>
      )}
      <div className="lk-levels">
        {isCard && kind !== 'none' && (
          <Level option="frame" label="Width" value={shown.frame} onChange={(frame) => onChange({ frame })} />
        )}
        {fill?.kind === 'gradient' && (
          <Slider
            id="pp-angle"
            label="Angle"
            min={0}
            max={360}
            value={fill.angle}
            shown={`${fill.angle}°`}
            onChange={(angle) => wear({ fill: { ...fill, angle } })}
          />
        )}
        {fill && fill.kind !== 'gradient' && (
          <>
            <Level option="zoom" label="Zoom" unit="%" value={shown.zoom} onChange={(zoom) => onChange({ zoom })} />
            <Level option="up" label="Up and down" value={shown.up} onChange={(up) => onChange({ up })} />
            {!isWords && <Level option="dim" label="Dim" value={shown.dim} onChange={(dim) => onChange({ dim })} />}
            {fill.kind === 'video' && (
              <Level
                option="speed"
                label="Speed"
                value={shown.speed}
                shown={(v) => `${v / 100}x`}
                onChange={(speed) => onChange({ speed })}
              />
            )}
          </>
        )}
        {kind === 'colour' && !isWords && part.id !== 'chat-page' && (
          <>
            <Level
              option="clear"
              label="See-through"
              value={shown.clear ?? (shown.color ? undefined : live.clear)}
              onChange={(clear) => onChange({ clear, color })}
            />
            <Level option="blur" label="Blur behind" value={shown.blur} onChange={(blur) => onChange({ blur })} />
          </>
        )}
        {part.id === 'chat-page' && fill && (
          <Level option="blur" label="Blur" value={shown.blur} onChange={(blur) => onChange({ blur })} />
        )}
      </div>
    </Options>
  );
}

/* ---------- A box ---------- */

const EDGES = [
  { id: 'none', label: 'None' },
  { id: 'line', label: 'Line' },
  { id: 'dashes', label: 'Dashes' },
  { id: 'shadow', label: 'Shadow' },
  { id: 'glow', label: 'Glow' },
];
const CORNER_NAMES = ['Top left', 'Top right', 'Bottom right', 'Bottom left'];
const MOVES = [
  { id: '', label: 'Still' },
  { id: 'fade', label: 'Fade' },
  { id: 'slide', label: 'Slide' },
  { id: 'pop', label: 'Pop' },
  { id: 'pulse', label: 'Pulse' },
];
const SIDES = [
  { id: 'left', label: 'Left' },
  { id: 'middle', label: 'Middle' },
  { id: 'right', label: 'Right' },
];

function BoxControls(props: OwnControlsProps) {
  const { part, piece, look, shown, live, isNormal, canBeTall, onChange } = props;
  const isMain = piece === part.pieces[0];
  const sizes = isMain && canBeTall ? (part.sizes ?? 'button') : 'none';
  const edge = shown.edge ?? live.edge;
  const { corners = Math.min(MAX_CORNER, live.corner) } = shown;
  const isPage = part.id === 'chat-page';
  const setCorner = (at: number, value: number) =>
    onChange({ corners: (corners as Corners).map((c, i) => (i === at ? value : c)) as Corners });

  return (
    <>
      <FillOptions {...props} />
      {!isPage && (
        <Options title="Edge" options={['edge', 'edgeWidth', 'edgeColor']} look={look} onChange={onChange}>
          <Segments
            label="Edge"
            options={EDGES}
            value={edge}
            onPick={(id) => onChange({ edge: id as OwnLook['edge'] })}
          />
          {edge !== 'none' && (
            <div className="pp-pair">
              <Level
                option="edgeWidth"
                label={edge === 'line' || edge === 'dashes' ? 'Width' : 'Size'}
                value={shown.edgeWidth ?? (shown.edge ? undefined : 1)}
                onChange={(edgeWidth) => onChange({ edge, edgeWidth })}
              />
              <ColourField
                label="Edge"
                value={shown.edgeColor ?? (edge === 'shadow' ? '#000000' : shown.edge ? '#ffffff' : live.edgeColor)}
                onChange={(edgeColor) => onChange({ edge, edgeColor })}
              />
            </div>
          )}
        </Options>
      )}
      {!isPage && (
        <Options title="Corners" options={['corners']} look={look} onChange={onChange}>
          <Segments
            label="Corners"
            options={[
              { id: 'all', label: 'Together' },
              { id: 'each', label: 'One by one' },
            ]}
            value={Array.isArray(corners) ? 'each' : 'all'}
            onPick={(id) => {
              if (id === 'each' && !Array.isArray(corners)) onChange({ corners: [corners, corners, corners, corners] });
              if (id === 'all' && Array.isArray(corners)) onChange({ corners: corners[0] });
            }}
          />
          {Array.isArray(corners) ? (
            <div className="lk-levels">
              {corners.map((value, i) => (
                <Slider
                  key={CORNER_NAMES[i]}
                  id={`pp-corner-${i}`}
                  label={CORNER_NAMES[i]}
                  min={0}
                  max={MAX_CORNER}
                  value={value}
                  onChange={(next) => setCorner(i, next)}
                />
              ))}
            </div>
          ) : (
            <Slider
              id="pp-corners"
              label="All four"
              min={0}
              max={MAX_CORNER}
              value={corners}
              onChange={(next) => onChange({ corners: next })}
            />
          )}
        </Options>
      )}
      {sizes !== 'none' && isNormal && (
        <Options title="Size" options={['height', 'side', 'around', 'tall', 'align']} look={look} onChange={onChange}>
          <div className="lk-levels">
            {sizes === 'card' && (
              <Level
                option="tall"
                label="Height"
                unit="%"
                value={shown.tall ?? (live.width > 0 ? Math.round((live.height / live.width) * 100) : undefined)}
                onChange={(tall) => onChange({ tall })}
              />
            )}
            {(sizes === 'button' || sizes === 'block') && (
              <Level option="height" label="Height" value={shown.height ?? live.height} onChange={(height) => onChange({ height })} />
            )}
            {sizes !== 'card' && (
              <>
                <Level option="side" label="Side space" value={shown.side ?? live.side} onChange={(side) => onChange({ side })} />
                <Level option="around" label="Space around" value={shown.around} onChange={(around) => onChange({ around })} />
              </>
            )}
          </div>
          {part.aligns && (
            <div className="lk-line">
              <span className="cz-name">Line up</span>
              <Segments
                label="Line up"
                options={SIDES}
                value={shown.align ?? 'left'}
                onPick={(id) => onChange({ align: id as OwnLook['align'] })}
              />
            </div>
          )}
        </Options>
      )}
      {isMain && isNormal && !isPage && (
        <Options title="Movement" options={['move']} look={look} onChange={onChange}>
          <Segments
            label="Movement"
            options={MOVES}
            value={shown.move ?? ''}
            onPick={(id) => onChange({ move: (id || undefined) as OwnLook['move'] })}
          />
        </Options>
      )}
    </>
  );
}

/* ---------- Words ---------- */

const FORMS = [
  { id: 'normal', label: 'Normal' },
  { id: 'italic', label: 'Italic' },
  { id: 'capitals', label: 'Capitals' },
];
const EFFECTS = [
  { id: '', label: 'None' },
  { id: 'shadow', label: 'Shadow' },
  { id: 'outline', label: 'Outline' },
  { id: 'glow', label: 'Glow' },
  { id: 'raised', label: 'Raised' },
  { id: 'pressed', label: 'Pressed' },
];

function WordsControls(props: OwnControlsProps) {
  const { piece, look, shown, live, words, says, isNormal, onChange, onChangeOne } = props;
  const [isFontOpen, setIsFontOpen] = useState(false);
  const [fontQuery, setFontQuery] = useState('');
  const q = fontQuery.trim().toLowerCase();
  const fonts = q ? FONTS.filter((font) => nameMatches(font.label, font.group, q)) : FONTS;

  // The previews are only fetched by someone who opens the list.
  useEffect(() => {
    if (isFontOpen) void import('../styles/font-previews.css');
  }, [isFontOpen]);

  return (
    <>
      {words !== undefined && isNormal && (
        <Section title="What it says" isChanged={says !== undefined} onReset={() => onChangeOne({ says: undefined })}>
          <SaysField words={words} says={says} onChange={(next) => onChangeOne({ says: next })} />
        </Section>
      )}
      <FillOptions {...props} />
      <Options title="Font" options={['font', 'size', 'weight', 'spacing', 'form']} look={look} onChange={onChange}>
        <button
          type="button"
          className="cz-font-btn"
          aria-expanded={isFontOpen}
          onClick={() => {
            setIsFontOpen(!isFontOpen);
            setFontQuery('');
          }}
        >
          <span style={shown.font && { fontFamily: fontStack(shown.font) }}>
            {shown.font ? getFont(shown.font).label : 'Same as the app'}
          </span>
          <Icon name="chev" />
        </button>
        {isFontOpen && (
          <SearchField className="pp-find in" label="Search fonts" value={fontQuery} onChange={setFontQuery} />
        )}
        {isFontOpen && fonts.length === 0 && (
          <div className="pp-none">
            <p>No fonts match "{fontQuery.trim()}".</p>
            <button type="button" className="pp-button" onClick={() => setFontQuery('')}>
              Clear search
            </button>
          </div>
        )}
        {isFontOpen && fonts.length > 0 && (
          <div className="pp-fonts" role="radiogroup" aria-label="Font">
            {fonts.map((font) => (
              <label key={font.id} className="cz-font" style={{ fontFamily: previewStack(font.id) }}>
                <input
                  type="radio"
                  name="pp-font"
                  className="sr-only"
                  checked={font.id === shown.font}
                  onChange={() => onChange({ font: font.id })}
                />
                <span>{font.label}</span>
              </label>
            ))}
          </div>
        )}
        <div className="lk-levels">
          <Level option="size" label="Size" max={48} value={shown.size ?? live.size} onChange={(size) => onChange({ size })} />
          <Level
            option="weight"
            label="Thickness"
            value={shown.weight ?? live.weight}
            onChange={(weight) => onChange({ weight })}
          />
          <Level
            option="spacing"
            label="Letter spacing"
            value={shown.spacing}
            onChange={(spacing) => onChange({ spacing })}
          />
        </div>
        <Segments
          label="Style"
          options={FORMS}
          value={shown.form ?? (live.isItalic ? 'italic' : 'normal')}
          onPick={(id) => onChange({ form: id as OwnLook['form'] })}
        />
      </Options>
      {!piece.isPlain && (
        <Options title="Effect" options={['effect', 'strength']} look={look} onChange={onChange}>
          <Segments
            label="Effect"
            options={EFFECTS}
            value={shown.effect ?? ''}
            onPick={(id) => onChange({ effect: (id || undefined) as OwnLook['effect'] })}
          />
          {shown.effect && (
            <Level
              option="strength"
              label="Strength"
              value={shown.strength}
              onChange={(strength) => onChange({ strength })}
            />
          )}
        </Options>
      )}
    </>
  );
}

/** An emptied box stays empty while the page goes back to its own words. */
function SaysField({ words, says, onChange }: { words: string; says?: string; onChange: (words: string) => void }) {
  const [typed, setTyped] = useState(says ?? words);
  const now = useRef(typed);
  now.current = typed;
  // Undo and the arrow change it from outside.
  useEffect(() => {
    if (now.current.trim() && now.current !== (says ?? words)) setTyped(says ?? words);
  }, [says, words]);
  return (
    <input
      type="text"
      className="pp-says"
      aria-label="What it says"
      maxLength={SAYS_LIMIT}
      value={typed}
      onChange={(e) => {
        setTyped(e.target.value);
        onChange(e.target.value);
      }}
    />
  );
}

/* ---------- An icon ---------- */

function IconControls({ look, shown, live, icon, iconName, isNormal, onChange, onChangeOne }: OwnControlsProps) {
  return (
    <>
      {iconName !== undefined && isNormal && (
        <Section title="Picture" isChanged={icon !== undefined} onReset={() => onChangeOne({ icon: undefined })}>
          <div className="pp-icons" role="group" aria-label="Icon">
            {SWAP_ICONS.map((name) => (
              <button
                key={name}
                type="button"
                className={cn(name === iconName && 'on')}
                aria-label={name.replace('-', ' ')}
                aria-pressed={name === iconName}
                onClick={() => onChangeOne({ icon: name })}
              >
                <Icon name={name} />
              </button>
            ))}
          </div>
        </Section>
      )}
      <Options title="Colour" options={['color']} look={look} onChange={onChange}>
        <ColourField label="Icon" value={shown.color ?? live.color} onChange={(color) => onChange({ color })} />
      </Options>
      <Options title="Size" options={['size', 'line', 'shine']} look={look} onChange={onChange}>
        <div className="lk-levels">
          <Level option="size" label="Size" max={64} value={shown.size ?? live.width} onChange={(size) => onChange({ size })} />
          <Level option="line" label="Line" value={shown.line ?? live.line} onChange={(line) => onChange({ line })} />
          <Level option="shine" label="Glow" value={shown.shine} onChange={(shine) => onChange({ shine })} />
        </div>
      </Options>
    </>
  );
}

/* ---------- A photo or a face ---------- */

const SHAPES = [
  { id: 'round', label: 'Round' },
  { id: 'soft', label: 'Soft' },
  { id: 'square', label: 'Square' },
];

function PictureControls({ piece, look, shown, live, onChange }: OwnControlsProps) {
  const isFace = piece.id === 'face';
  const isDrawing = piece.id === 'heart' || piece.id === 'figure';
  return (
    <>
      {(isFace || piece.id === 'heart') && (
        <Options
          title={isFace ? 'Shape' : 'Size'}
          options={['shape', 'size', 'ring', 'ringColor']}
          look={look}
          onChange={onChange}
        >
          {isFace && (
            <Segments
              label="Shape"
              options={SHAPES}
              value={shown.shape ?? 'round'}
              onPick={(id) => onChange({ shape: id as OwnLook['shape'] })}
            />
          )}
          <div className="lk-levels">
            <Level option="size" label="Size" value={shown.size ?? live.width} onChange={(size) => onChange({ size })} />
            {isFace && <Level option="ring" label="Ring" value={shown.ring} onChange={(ring) => onChange({ ring })} />}
          </div>
          {isFace && !!shown.ring && (
            <ColourField
              label="Ring"
              value={shown.ringColor ?? '#ffffff'}
              onChange={(ringColor) => onChange({ ringColor })}
            />
          )}
        </Options>
      )}
      <Options
        title="Photo"
        options={['light', 'contrast', 'vivid', 'warm', 'blur', 'zoom', 'up']}
        look={look}
        onChange={onChange}
      >
        <div className="lk-levels">
          <Level option="light" label="Brightness" value={shown.light} onChange={(light) => onChange({ light })} />
          <Level option="contrast" label="Contrast" value={shown.contrast} onChange={(contrast) => onChange({ contrast })} />
          <Level option="vivid" label="Colour" value={shown.vivid} onChange={(vivid) => onChange({ vivid })} />
          <Level option="warm" label="Warmth" value={shown.warm} onChange={(warm) => onChange({ warm })} />
          <Level option="blur" label="Blur" max={20} value={shown.blur} onChange={(blur) => onChange({ blur })} />
          {!isDrawing && (
            <>
              <Level option="zoom" label="Zoom" unit="%" max={250} value={shown.zoom} onChange={(zoom) => onChange({ zoom })} />
              <Level option="up" label="Up and down" value={shown.up ?? 22} onChange={(up) => onChange({ up })} />
            </>
          )}
        </div>
      </Options>
    </>
  );
}
