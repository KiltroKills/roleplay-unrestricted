import type { OwnLook, Theme } from '../types';
import { fontStack } from '../data/fonts';
import { inkOn, luminance, mix } from './color';
import { fillCss, toneOf } from './looks';
import { readOwnKey, type OwnPlace, type PartState, type Scope } from './own';
import type { Part, Piece } from './parts';
import { effectStyle } from './partStyles';
import { isLost } from './uploads';

type Style = Record<string, string>;

/* ---------- Which elements ---------- */

const STATE_WHERE: Record<PartState, (part: Part) => string> = {
  normal: () => '',
  open: (part) => part.open ?? '',
  hover: () => ':hover',
  pressed: () => ':active',
};

const baseOf = (part: Part, scope: Scope) => {
  if (scope.startsWith('like')) return `:is(${part.likes?.[Number(scope[4])]?.where ?? part.where})`;
  if (scope.startsWith('page:')) return `:is(${part.where})[data-page="${scope.slice(5)}"]`;
  return scope.startsWith('one:') ? `:is(${part.where})[data-own="${scope.slice(4)}"]` : `:is(${part.where})`;
};

/** Where a piece is. Of other parts like it, that is wherever they have words or an icon. */
export function piecesWhere(part: Part, piece: Piece, scope: Scope, state = ''): string[] {
  const base = baseOf(part, scope) + state;
  if (scope.startsWith('like') && piece.kind === 'words') return [base, `${base} :is(span, b, em, .nm, .tt, .pv)`];
  if (scope.startsWith('like') && piece.kind === 'icon') return [`${base} svg.i`];
  if (!piece.inside) return [base];
  return [piece.inside.startsWith(':scope ') ? base + piece.inside.slice(6) : `${base} ${piece.inside}`];
}

/**
 * A rule for one of those places. All of them weigh the same, more than anything
 * else on the page, so the order they are written in decides.
 */
function rule(where: string, style: Style, after = ''): string {
  const body = Object.entries(style);
  if (body.length === 0) return '';
  const [plain, placeholder] = where.split('::');
  const end = after || (placeholder ? `::${placeholder}` : '');
  return `:is(.app-shell, #_ #_ #_) :where(${plain}):not(.default-look, .default-look *)${end}{${body
    .map(([name, value]) => `${name}:${value}`)
    .join(';')}}\n`;
}

/* ---------- Each kind ---------- */

const seeThrough = (color: string, clear = 0) =>
  clear > 0 ? `color-mix(in srgb, ${color} ${100 - clear}%, transparent)` : color;
const lit = (color: string) => (luminance(color) < 0.16 ? mix(color, '#ffffff', 0.4) : color);

function paintOf({ fill, speed, zoom = 100, up = 50, dim = 0 }: OwnLook, moves: boolean): string | null {
  if (!fill || fill === 'none') return null;
  const paint = fillCss(fill, moves, speed);
  if (!paint || fill.kind === 'gradient') return paint;
  const veil = `rgb(0 0 0 / ${dim / 100})`;
  const size = zoom > 100 ? `${zoom}% auto` : 'cover';
  return `${dim > 0 ? `linear-gradient(${veil}, ${veil}), ` : ''}${paint} 50% ${up}% / ${size} no-repeat`;
}

/** Words and lines on a surface. A button's own icon reads another name for its colour. */
const inkStyle = (ink: string, isButton: boolean): Style => ({
  color: ink,
  '--text': ink,
  '--menu-text': ink,
  '--card-text': ink,
  '--muted': `color-mix(in srgb, ${ink} 66%, transparent)`,
  '--fill': `color-mix(in srgb, ${ink} 8%, transparent)`,
  '--fill-hover': `color-mix(in srgb, ${ink} 13%, transparent)`,
  '--line': `color-mix(in srgb, ${ink} 12%, transparent)`,
  ...(isButton && { '--on-accent': ink }),
});

/** Filled with the buttons' colour, so what is on them reads `--on-accent`. */
const ON_ACCENT = new Set(['create', 'create-tile', 'fab', 'send', 'unlock', 'window-button']);
const ON_ACCENT_PIECES = new Set(['pencil', 'switch', 'button']);

/** What shows on a surface: its colour, or the one a cover comes down to. */
function surfaceOf({ fill, color, clear = 0, dim = 0 }: OwnLook): string | null {
  if (fill && fill !== 'none' && !isLost(fill)) return mix(toneOf(fill), '#000000', fill.kind === 'gradient' ? 0 : dim / 100);
  return fill !== 'none' && color && clear < 60 ? color : null;
}

const MOVES: Record<NonNullable<OwnLook['move']>, string> = {
  fade: 'own-fade 700ms ease-out backwards',
  slide: 'own-slide 500ms var(--ease-emphasized-decelerate) backwards',
  pop: 'own-pop 420ms var(--ease-emphasized-decelerate) backwards',
  pulse: 'own-pulse 1800ms ease-in-out infinite',
};
const SIDES = { left: 'flex-start', middle: 'center', right: 'flex-end' };

function edgeStyle({ edge, edgeWidth = 2, edgeColor }: OwnLook): Style {
  const color = edgeColor ?? '#ffffff';
  switch (edge) {
    case 'none':
      return { 'box-shadow': 'none', 'border-color': 'transparent' };
    case 'line':
      return { 'box-shadow': `inset 0 0 0 ${edgeWidth}px ${color}`, 'border-color': 'transparent' };
    case 'dashes':
      return {
        'box-shadow': 'none',
        'border-color': 'transparent',
        outline: `${edgeWidth}px dashed ${color}`,
        'outline-offset': `${-edgeWidth}px`,
      };
    case 'glow':
      return { 'box-shadow': `0 0 ${edgeWidth * 4}px ${color}, inset 0 0 0 1px ${color}`, 'border-color': 'transparent' };
    case 'shadow':
      return { 'box-shadow': `0 ${edgeWidth * 1.5}px ${edgeWidth * 4}px ${edgeColor ?? 'rgb(0 0 0 / 0.75)'}` };
    default:
      return {};
  }
}

/** A folder draws the edge beside its tab itself, which goes by the others (folder-card.css). */
function foldStyle({ edge, edgeWidth = 2, edgeColor = '#ffffff' }: OwnLook): Style {
  switch (edge) {
    case 'line':
      return { '--fold-line': `${edgeWidth}px`, '--fold-edge': edgeColor };
    case 'dashes':
      return {
        '--fold-line': `${edgeWidth}px`,
        '--fold-edge': `repeating-linear-gradient(90deg, ${edgeColor} 0 ${edgeWidth * 2}px, transparent 0 ${edgeWidth * 3}px)`,
      };
    case 'glow':
      return { '--fold-edge': edgeColor };
    default:
      return {};
  }
}

const cornersOf = (corners: NonNullable<OwnLook['corners']>) =>
  (typeof corners === 'number' ? [corners] : corners).map((c) => `${c}px`).join(' ');

function boxRules(look: OwnLook, part: Part, piece: Piece, scope: Scope, where: string, moves: boolean): string {
  const style: Style = {};
  const paint = paintOf(look, moves);
  if (look.fill === 'none') style.background = 'none';
  else if (paint) style.background = paint;
  else if (look.color) style.background = seeThrough(look.color, look.clear);
  const surface = surfaceOf(look);
  const isMain = piece === part.pieces[0];
  if (surface) {
    const isButton = isMain ? ON_ACCENT.has(part.id) || scope.startsWith('like') : ON_ACCENT_PIECES.has(piece.id);
    Object.assign(style, inkStyle(inkOn(surface), isButton));
    // Remove Chat stays red.
    if (part.id === 'window-row') delete style.color;
  }
  if (look.blur) style['backdrop-filter'] = `blur(${look.blur}px)`;

  let css = '';
  const isOver = part.isCovered && isMain && (look.edge === 'line' || look.edge === 'dashes');
  if (!isOver) Object.assign(style, edgeStyle(look));
  else {
    css += rule(
      where,
      { content: '""', position: 'absolute', inset: '0', 'z-index': '3', 'border-radius': 'inherit', 'pointer-events': 'none', ...edgeStyle(look) },
      '::after',
    );
  }

  if (part.id === 'card' && isMain) Object.assign(style, foldStyle(look));
  if (look.corners !== undefined) {
    style['border-radius'] = cornersOf(look.corners);
    if (typeof look.corners === 'number' && part.isCovered && isMain) style['--r-tile'] = `${look.corners}px`;
  }
  if (look.height !== undefined) {
    style['min-height'] = `${look.height}px`;
    if ((part.sizes ?? 'button') === 'button') style.height = `${look.height}px`;
    // Round ones stay round.
    if (part.id === 'send' || part.id === 'add-photo' || part.id === 'fab') style.width = `${look.height}px`;
  }
  if (look.side !== undefined) style['padding-inline'] = `${look.side}px`;
  if (look.around !== undefined) style['margin-block'] = `${look.around / 2}px`;
  if (look.frame !== undefined) style['--in'] = `${look.frame}px`;
  if (look.tall !== undefined) style['aspect-ratio'] = `100 / ${look.tall}`;
  if (look.align) style['justify-content'] = SIDES[look.align];
  css += rule(where, style);

  if (look.frame) {
    css += rule(`${where} .tile-open, ${where}.pf-cell :is(img, video)`, {
      'border-radius': 'max(0px, calc(var(--r-tile) - var(--in)))',
    });
  }
  // These photos are not cut off by their card, which a button hangs over.
  if (look.corners !== undefined && part.id === 'window-character' && isMain) {
    css += rule(`${where} :is(img, video)`, { 'border-radius': 'inherit' });
  }
  // Create and Roll stand in the same rows as the cards, as one of them.
  if (look.tall !== undefined && part.id === 'card' && !scope.startsWith('one:')) {
    const page = scope.startsWith('page:') ? `[data-page="${scope.slice(5)}"]` : '';
    css += rule(`.home-grid .tile-split${page}`, { 'aspect-ratio': `100 / ${look.tall}` });
  }
  if (part.id === 'profile-tabs' && piece.id === 'mark' && surface) css += rule('.seg-btn.on', { color: inkOn(surface) });
  if (look.move) css += `@media (prefers-reduced-motion: no-preference){${rule(where, { animation: MOVES[look.move] })}}\n`;
  return css;
}

/** Names over a photo bring a shade of their own, which stays behind painted words. */
const SHADE = 'linear-gradient(rgb(0 0 0 / 0), var(--name-shade, rgb(0 0 0 / 0.7)))';

function wordsStyle(look: OwnLook, part: Part, piece: Piece, moves: boolean): Style {
  const style: Style = {};
  const paint = piece.isPlain ? null : paintOf(look, moves);
  const tone = lit(paint && look.fill && look.fill !== 'none' ? toneOf(look.fill) : (look.color ?? '#ffffff'));
  if (paint) {
    const isShaded = part.id === 'character-card';
    Object.assign(style, {
      background: isShaded ? `${paint}, ${SHADE}` : paint,
      'background-clip': isShaded ? 'text, border-box' : 'text',
      '-webkit-text-fill-color': 'transparent',
      'text-shadow': 'none',
      ...(!isShaded && { width: 'fit-content', 'max-width': '100%' }),
    });
  } else if (look.color) {
    Object.assign(style, { color: look.color, '-webkit-text-fill-color': look.color, opacity: '1' });
  }
  if (look.font) style['font-family'] = fontStack(look.font);
  if (look.size !== undefined) {
    // On a small card a large name gives way.
    style['font-size'] = part.sizes === 'card' ? `min(${look.size}px, 12cqi)` : `${look.size}px`;
    style['line-height'] = '1.36';
  }
  if (look.weight !== undefined) style['font-weight'] = String(look.weight);
  if (look.spacing !== undefined) style['letter-spacing'] = `${look.spacing / 100}em`;
  if (look.form) {
    style['font-style'] = look.form === 'italic' ? 'italic' : 'normal';
    style['text-transform'] = look.form === 'capitals' ? 'uppercase' : 'none';
  }
  if (look.effect) Object.assign(style, effectStyle(look.effect, (look.strength ?? 50) / 100, tone, !!paint || !!look.color));
  return style;
}

function iconStyle({ color, size, line, shine }: OwnLook): Style {
  const style: Style = {};
  if (color) style.color = color;
  if (size !== undefined) Object.assign(style, { width: `${size}px`, height: `${size}px` });
  if (line !== undefined) style['stroke-width'] = String(line);
  if (shine) style.filter = `drop-shadow(0 0 ${shine}px ${color ?? 'currentColor'})`;
  return style;
}

const SHAPES = { round: '50%', soft: '25%', square: '0' };

function pictureStyle({ shape, size, ring, ringColor, light, contrast, vivid, warm, blur, zoom, up }: OwnLook): Style {
  const style: Style = {};
  const filter = [
    light !== undefined && `brightness(${light / 100})`,
    contrast !== undefined && `contrast(${contrast / 100})`,
    vivid !== undefined && `saturate(${vivid / 100})`,
    warm && `sepia(${warm / 100})`,
    blur && `blur(${blur}px)`,
  ].filter(Boolean);
  if (filter.length > 0) style.filter = filter.join(' ');
  if (shape) style['border-radius'] = SHAPES[shape];
  if (size !== undefined) Object.assign(style, { width: `${size}px`, height: `${size}px` });
  if (ring) style.border = `${ring}px solid ${ringColor ?? '#ffffff'}`;
  if (zoom !== undefined) style.scale = String(zoom / 100);
  if (up !== undefined) style['object-position'] = `50% ${up}%`;
  // Two faces in a chat row have a gap between them that fits only their usual size and shape.
  if (shape || size !== undefined || zoom !== undefined) style['mask-image'] = 'none';
  return style;
}

/* ---------- The stylesheet ---------- */

const RANK: Record<PartState, number> = { normal: 0, open: 1, hover: 2, pressed: 3 };
/** From what goes for many parts to what goes for one, and from the plain look to the pressed one. */
const rankOf = ({ scope, state }: OwnPlace) =>
  (scope.startsWith('like') ? 0 : scope === 'all' ? 10 : scope.startsWith('page:') ? 20 : 30) + RANK[state];

function rulesOf(look: OwnLook, part: Part, piece: Piece, scope: Scope, state: string, moves: boolean): string {
  let css = '';
  for (const where of piecesWhere(part, piece, scope, state)) {
    if (piece.kind === 'box') css += boxRules(look, part, piece, scope, where, moves);
    if (piece.kind === 'words') css += rule(where, wordsStyle(look, part, piece, moves));
    if (piece.kind === 'icon') css += rule(where, iconStyle(look));
    if (piece.kind === 'picture') css += rule(where, pictureStyle(look));
    if (look.hide) css += rule(`${where}:not([data-keep])`, { display: 'none' });
  }
  return css;
}

/** The background all chats have is not among them: a chat wears it as its look. See `shownInChat`. */
export function ownCss(theme: Theme, moves: boolean): string {
  const places = Object.entries(theme.own ?? {}).flatMap(([key, look]) => {
    const place = readOwnKey(key);
    return place && place.part !== 'chat-page' ? [{ ...place, look }] : [];
  });
  return places
    .sort((a, b) => rankOf(a) - rankOf(b))
    .map(({ look, at, inside, scope, state }) => {
      const css = rulesOf(look, at, inside, scope, STATE_WHERE[state](at), moves);
      // A finger leaves things pointed at after it is gone.
      return state === 'hover' && css ? `@media (hover: hover){${css}}\n` : css;
    })
    .join('');
}

/** Keeps a part looking pointed at, pressed or open while that look is being changed. */
export function previewCss(theme: Theme, moves: boolean, part: Part, scope: Scope, state: PartState): string {
  if (state === 'normal') return '';
  return part.pieces
    .map((piece) => {
      const look = theme.own?.[[part.id, scope, piece.id, state].join('|')];
      return look ? rulesOf(look, part, piece, scope, '', moves) : '';
    })
    .join('');
}
