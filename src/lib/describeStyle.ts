import type { HideableMenuItem, Look, LookPart, Theme } from '../types';
import { FONTS, type FontId } from '../data/fonts';
import { LOOK_PARTS, PARTS, withoutFill, type Choice } from './looks';
import { cleanTheme, inkOn, luminance, mix, type SizeKey } from './theme';

/** Sizes on screen right now, so "bigger" has something to start from. */
export type CurrentSizes = Record<SizeKey, number>;

export type StyleResult =
  | { kind: 'changed'; theme: Theme; parts: string[] }
  | { kind: 'reset' }
  | { kind: 'same' }
  | { kind: 'unknown' };

/* ---------- Words it knows ---------- */

const COLORS: Record<string, string> = {
  'hot pink': '#ff2d92',
  'neon pink': '#ff10f0',
  'neon green': '#39ff14',
  'neon blue': '#1f51ff',
  'neon yellow': '#e7ff00',
  'neon purple': '#b026ff',
  'neon orange': '#ff6a00',
  'electric blue': '#0a84ff',
  'baby blue': '#a8d8f0',
  'sky blue': '#6ec6ff',
  'royal blue': '#2b4bd8',
  'navy blue': '#0b1533',
  'ice blue': '#cfeaf7',
  'midnight blue': '#0c1230',
  'ocean blue': '#0b6fa4',
  'forest green': '#14532d',
  'lime green': '#84cc16',
  'mint green': '#a7f0cf',
  'olive green': '#6b7a2a',
  'blood red': '#7f0f14',
  'cherry red': '#c8102e',
  'wine red': '#5e1226',
  'rose gold': '#d9a08b',
  'off white': '#f6f3ec',
  'jet black': '#000000',
  black: '#000000',
  white: '#ffffff',
  grey: '#6b7280',
  gray: '#6b7280',
  charcoal: '#23262b',
  silver: '#c3c7ce',
  pink: '#f33289',
  rose: '#e8557f',
  magenta: '#e0218a',
  fuchsia: '#d61f9c',
  red: '#e5342b',
  crimson: '#b8152f',
  scarlet: '#e0281a',
  maroon: '#5b1020',
  burgundy: '#5a1026',
  orange: '#ff8a1f',
  peach: '#ffbe98',
  coral: '#ff7a66',
  salmon: '#fa8b77',
  yellow: '#ffd21f',
  gold: '#e3b23c',
  golden: '#e3b23c',
  amber: '#ffb020',
  mustard: '#cf9a1b',
  cream: '#f7efdc',
  beige: '#e9dcc3',
  ivory: '#faf6e9',
  tan: '#cfae85',
  brown: '#5b3a24',
  chocolate: '#3d2415',
  green: '#22a455',
  emerald: '#0f9d6b',
  olive: '#6b7a2a',
  lime: '#a3e635',
  mint: '#a7f0cf',
  sage: '#9cb39a',
  teal: '#0f8b8d',
  turquoise: '#2cc9c0',
  cyan: '#22d3ee',
  aqua: '#4fd8e8',
  blue: '#2f6bff',
  navy: '#0b1533',
  indigo: '#3d3bb3',
  purple: '#8b3fd9',
  violet: '#7c4ddb',
  lavender: '#c9b8f0',
  lilac: '#cfb3ea',
  plum: '#5a2452',
};

/** The colours the rest of the app follows. */
type BaseColor = 'background' | 'menu' | 'cards' | 'text' | 'buttons';
type Palette = Record<BaseColor, string>;
const palette = (
  background: string,
  menu: string,
  cards: string,
  text: string,
  buttons: string,
): Palette => ({ background, menu, cards, text, buttons });

/** For a look asked of the whole app: these parts follow it again. */
const FOLLOW: Partial<Theme> = {
  names: undefined,
  theirs: undefined,
  yours: undefined,
  composer: undefined,
  chatTop: undefined,
};

const MOODS: [RegExp, Palette | Record<BaseColor, undefined>][] = [
  [/\b(light|day(time)?|bright) (mode|theme|look)\b/, palette('#ffffff', '#f4f4f6', '#ebecef', '#111214', '#111214')],
  [
    /\b(dark|night|black) (mode|theme|look)\b/,
    { background: undefined, menu: undefined, cards: undefined, text: undefined, buttons: undefined },
  ],
  [/\bmidnight\b/, palette('#070b1c', '#0b1128', '#151d3b', '#e8ecff', '#8fa6ff')],
  [/\b(ocean|sea|underwater|beach)\b/, palette('#04202c', '#062a3a', '#0c3c50', '#e2f6fb', '#4fd8e8')],
  [/\b(forest|jungle|nature|woods)\b/, palette('#0a1a10', '#0e2316', '#173523', '#eaf5ea', '#8fd19e')],
  [/\b(sunset|sunrise|dusk)\b/, palette('#24101d', '#2f1526', '#472038', '#ffe9dc', '#ff8f5a')],
  [/\b(candy|bubble ?gum|cotton candy)\b/, palette('#ffe4f1', '#ffd3e8', '#ffc2df', '#4a1030', '#f33289')],
  [/\b(cherry blossom|sakura|blossom)\b/, palette('#fff1f4', '#ffe5eb', '#ffd8e1', '#4b1f2c', '#d9577d')],
  [/\b(cyber ?punk|synth ?wave|vapou?r ?wave|neon)\b/, palette('#0d0221', '#14052e', '#241046', '#f3e9ff', '#ff2bd6')],
  [/\b(coffee|mocha|latte|espresso)\b/, palette('#1d130d', '#261a12', '#38281d', '#f4e8da', '#d9a771')],
  [/\b(vampire|gothic|goth|blood)\b/, palette('#0b0406', '#14070b', '#270d14', '#f6e6e8', '#c8102e')],
  [/\b(luxury|luxurious|royal|rich|classy)\b/, palette('#0c0a07', '#14110b', '#241f14', '#f7efdc', '#e3b23c')],
  [/\b(retro|vintage|old school)\b/, palette('#f3e6cb', '#ecdab6', '#e1cb9f', '#3b2a1a', '#b5482a')],
  [/\bpastel\b/, palette('#f4effb', '#ebe3f7', '#dfd4f2', '#3a2f52', '#9b7fd4')],
  [/\b(galaxy|cosmic|outer space|space (theme|look))\b/, palette('#080614', '#0e0a20', '#1c1538', '#ece8ff', '#a78bfa')],
  [/\b(desert|sand|sandy)\b/, palette('#f5e8d3', '#eedcbf', '#e3cba5', '#43301d', '#b8642e')],
  [/\b(halloween|spooky)\b/, palette('#0d0a08', '#15100c', '#261c14', '#ffe9d1', '#ff7a1a')],
  [/\b(christmas|xmas|festive)\b/, palette('#0b1f14', '#0f291a', '#183a27', '#fbf3e4', '#d8322c')],
  [/\b(matrix|hacker|terminal)\b/, palette('#000000', '#041007', '#0a1d0f', '#7dff9a', '#39ff14')],
  [/\b(ice|icy|winter|frozen|snow|snowy)\b/, palette('#eef6fb', '#e2eff8', '#d2e5f2', '#16303f', '#1f7fb3')],
];

/** The most exact names come first: words read as one part are not read again as another. */
const TARGETS: [LookPart, RegExp][] = [
  ['composer', /\b(message box|text box|typing box|composer)\b/g],
  ['yours', /\b((?:my|your|own|sent) (?:own )?(?:chat )?(?:messages?|bubbles?|texts))\b/g],
  ['theirs', /\b((?:(?:their|incoming|received|character|chat) )?(?:messages?|bubbles?))\b/g],
  ['chatTop', /\b((?:chat )?(?:top bar|header))\b/g],
  ['names', /\b(names?)\b/g],
  ['background', /\b(backgrounds?|backdrop|bg|canvas|page|wallpaper)\b/g],
  ['menu', /\b(menus?|side ?bar|nav(igation)?|drawer)\b/g],
  ['cards', /\b(cards?|panels?|boxes|box|surfaces?|pop ?ups?|search bar)\b/g],
  ['text', /\b(texts?|fonts?|letters?|lettering|words?|writing|labels?)\b/g],
  ['buttons', /\b(buttons?|accents?|highlights?|tiles?)\b/g],
];

const UP = /\b(big|bigger|biggest|large|larger|huge|giant|massive|increase|wide|wider|taller|more|extra|grow)\b/;
const DOWN = /\b(small|smaller|smallest|tiny|little|reduce|decrease|narrow|narrower|thinner|slim|slimmer|less|fewer|tight|tighter|shrink|compact|closer)\b/;
const STRONG = /\b(much|huge|giant|massive|way|super|very|really|tiny|extra|biggest|smallest)\b/;
const NONE = /\b(no|zero|without|remove)\b/;
const HIDE = /\b(hide|remove|delete|no|without|get rid of|turn off|lose)\b/;
const SHOW = /\b(show|bring back|unhide|turn on|restore)\b/;

const MENU_WORDS: [HideableMenuItem, RegExp][] = [
  ['search', /\bsearch\b/],
  ['shop', /\b(shop|store)\b/],
  ['profile', /\bprofile\b/],
  ['chat', /\bchats?\b(?! bubbles?)/],
  ['home', /\bhome\b/],
  ['settings', /\bsettings?\b/],
];

const LOOK_NOUNS: [LookPart, RegExp][] = [
  ['buttons', /\bbuttons?\b/g],
  ['cards', /\b(cards?|tiles?|characters?)\b/g],
  ['text', /\b(texts?|names?|titles?|headings?|letters?|lettering)\b/g],
  ['menu', /\b(menus?|side ?bar)\b/g],
];

/** Other words for an option, by part, choice and option. Its label always works. */
const LOOK_WORDS: Record<string, string> = {
  'buttons/type/outline': 'outlined|hollow',
  'buttons/type/glass': 'glassy|frosted|transparent|see through',
  'buttons/type/gloss': 'glossy|shiny',
  'buttons/type/3d': 'raised|chunky',
  'buttons/type/neon': 'glowing',
  'buttons/type/pressed': 'sunken|inset',
  'buttons/type/sticker': 'stickers?',
  'buttons/shape/square': 'sharp',
  'buttons/shape/soft': 'rounded',
  'buttons/shape/pill': 'round',
  'cards/style/outline': 'outlined',
  'cards/style/raised': '3d|lifted',
  'cards/style/glass': 'glassy|frosted',
  'cards/style/frame': 'framed|frames',
  'cards/style/print': 'polaroids?|printed',
  'cards/hover/tilt': 'tilting',
  'text/effect/shadow': 'shadows|shadowed',
  'text/effect/outline': 'outlined',
  'text/effect/glow': 'glowing',
  'text/effect/raised': '3d|embossed',
  'text/effect/pressed': 'engraved|sunken',
  'menu/edge/shadow': 'shadows',
  'menu/edge/glow': 'glowing',
};

/** Words too common to stand for an option. "No glow" is how to ask for these. */
const VAGUE_OPTIONS = ['none', 'line', 'fill', 'still', 'fade'];

interface LookWord {
  part: LookPart;
  choice: Choice;
  option: string;
  words: RegExp;
}

/** Read off the dropdowns themselves, so a new option can be asked for at once. */
const LOOK_OPTIONS: LookWord[] = LOOK_NOUNS.flatMap(([part]) =>
  PARTS[part].choices
    .filter((choice) => choice.id !== 'on' && choice.id !== 'mark')
    .flatMap((choice) =>
      choice.options
        .filter((option) => !VAGUE_OPTIONS.includes(option.id))
        .map((option) => {
          const others = LOOK_WORDS[`${part}/${choice.id}/${option.id}`];
          const words = [option.label.toLowerCase(), ...(others ? [others] : [])].join('|');
          return { part, choice, option: option.id, words: new RegExp(`\\b(?:${words})\\b`) };
        }),
    ),
);

const ON_TOUCH = /\b(?:when|on|if|while)(?: (?:i|you|they are|its?))? ?(?:press|click|tap|hover|touch)\w*(?: (?:them|it|over|on))?\b/;

/** Every font by its own name, longest first, then the kinds people ask for. */
const FONT_WORDS: [RegExp, FontId][] = [
  ...[...FONTS]
    .sort((a, b) => b.label.length - a.label.length)
    .map((f): [RegExp, FontId] => [
      new RegExp(`\\b(?:fonts? )?${f.label.toLowerCase()}(?: (?:fonts?|typeface))?\\b`),
      f.id,
    ]),
  [/\b(?:sans serif|default|system|normal|regular) (?:fonts?|typeface)\b|\bsans serif\b/, 'sf-pro'],
  [/\b(?:typewriter|old typewriter)(?: (?:fonts?|typeface))?\b/, 'special-elite'],
  [/\b(?:pixel|pixelated|8 bit|terminal) (?:fonts?|typeface)\b/, 'vt323'],
  [/\b(?:mono|monospaced?|code|coding)(?: (?:fonts?|typeface))?\b/, 'geist-mono'],
  [/\b(?:cursive|script|calligraphy)(?: (?:fonts?|typeface))?\b/, 'dancing-script'],
  [/\b(?:handwriting|handwritten)(?: (?:fonts?|typeface))?\b/, 'caveat'],
  [/\b(?:comic|cartoon) (?:fonts?|typeface)\b/, 'comic-neue'],
  [/\b(?:futuristic|sci fi|space|tech) (?:fonts?|typeface)\b/, 'orbitron'],
  [/\b(?:fantasy|medieval|epic) (?:fonts?|typeface)\b/, 'cinzel'],
  [/\b(?:tall|condensed|narrow) (?:fonts?|typeface)\b/, 'oswald'],
  [/\b(?:elegant|fancy|classy)(?: (?:fonts?|typeface))\b|\belegant\b/, 'playfair-display'],
  [/\b(?:serif|bookish|newspaper)(?: (?:fonts?|typeface))?\b/, 'merriweather'],
  [/\b(?:modern|geometric|clean) (?:fonts?|typeface)\b/, 'poppins'],
];

const COLOR_WORD = new RegExp(
  '#[0-9a-f]{6}\\b|#[0-9a-f]{3}\\b|\\b(?:(light|pale|soft|pastel|dark|deep)\\s+)?(' +
    Object.keys(COLORS)
      .sort((a, b) => b.length - a.length)
      .join('|') +
    ')(?:ish)?\\b',
  'g',
);

/* ---------- Reading it ---------- */

interface Found<T> {
  value: T;
  at: number;
}

function findColors(clause: string): Found<string>[] {
  return [...clause.matchAll(COLOR_WORD)].map((m) => {
    const at = m.index;
    if (m[0].startsWith('#')) {
      const digits = m[0].slice(1);
      const full = digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits;
      return { value: '#' + full, at };
    }
    const base = COLORS[m[2]];
    if (!m[1]) return { value: base, at };
    return {
      value: m[1] === 'dark' || m[1] === 'deep' ? mix(base, '#000000', 0.55) : mix(base, '#ffffff', 0.55),
      at,
    };
  });
}

function findTargets(clause: string): Found<LookPart>[] {
  let left = clause;
  return TARGETS.flatMap(([value, words]) => {
    const hit = [...left.matchAll(words)][0];
    left = left.replace(words, (word) => ' '.repeat(word.length));
    return hit ? [{ value, at: hit.index }] : [];
  }).sort((a, b) => a.at - b.at);
}

/**
 * Picks options from the dropdowns: "pill buttons", "glowing names", "framed
 * cards". Gives back the text without those words, so nothing reads them twice.
 */
function readLooks(text: string, wear: (part: LookPart, patch: Look) => void): string {
  return text
    .split(/([,.;!?\n]+|\b(?:and|but|plus|then)\b)/)
    .map((clause) => {
      const isTouch = ON_TOUCH.test(clause);
      let rest = clause.replace(ON_TOUCH, ' ');
      // "Soft pink" is a colour and not a shape, so colours are covered up.
      const cover = (from: string) => from.replace(COLOR_WORD, (color) => '#'.repeat(color.length));
      const nouns = LOOK_NOUNS.flatMap(([part, words]) =>
        [...rest.matchAll(words)].map((m) => ({ part, word: m[0], at: m.index })),
      );
      if (nouns.length === 0) return clause;
      const dressed = new Set<LookPart>();

      for (const { part, choice, option, words } of LOOK_OPTIONS) {
        const isTouchChoice = choice.id === 'hover' || choice.id === 'press';
        if (isTouchChoice !== isTouch && option !== 'tilt') continue;
        const hit = cover(rest).match(words);
        if (hit?.index === undefined) continue;
        const at = hit.index;
        // Between two parts that both have the option, the nearer one gets it.
        const near = nouns
          .filter((n) => LOOK_OPTIONS.some((o) => o.part === n.part && o.words.test(hit[0]) && (o.choice.id === 'hover' || o.choice.id === 'press') === isTouchChoice))
          .sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0];
        if (near?.part !== part) continue;
        const off = rest.slice(0, at).match(/\b(?:no|without|remove|not)\s+(?:\w+\s+)?$/);
        const picks: Record<string, string> = { [choice.id]: off ? choice.start : option };
        // Names have a look of their own.
        const isNames = part === 'text' && /name/.test(near.word);
        if (part === 'text' && !isNames && !off) picks.on = /title|heading/.test(near.word) ? 'titles' : 'all';
        wear(isNames ? 'names' : part, { options: picks });
        dressed.add(part);
        // Spaces keep every other word where it was.
        const from = off?.index ?? at;
        const to = at + hit[0].length;
        rest = rest.slice(0, from) + ' '.repeat(to - from) + rest.slice(to);
      }

      const clear = cover(rest).match(/\b(?:see through|transparent|glass|glassy|frosted)\b/);
      if (clear?.index !== undefined && nouns.some((n) => n.part === 'menu')) {
        wear('menu', { levels: { clear: 60 } });
        dressed.add('menu');
        rest = rest.replace(clear[0], ' ');
      }
      if (dressed.size === 0) return clause;
      // With nothing else asked of it, "framed cards" must not go on to share a
      // colour named for another part.
      if (cover(rest) === rest && !UP.test(rest) && !DOWN.test(rest)) {
        for (const [part, words] of LOOK_NOUNS) if (dressed.has(part)) rest = rest.replace(words, ' ');
      }
      return rest.replace(/\b(corners?|edges?|effects?|shapes?|style)\b/g, ' ');
    })
    .join('');
}

/** One colour for the whole app: worn as it is when very dark or light, else as the accent. */
function paletteFrom(color: string): Partial<Theme> {
  const light = luminance(color);
  const plain = { ...FOLLOW, menu: undefined, cards: undefined, text: undefined };
  if (light > 0.62 || light < 0.03) return { ...plain, background: color, buttons: inkOn(color) };
  return { ...plain, background: mix(color, '#000000', 0.84), buttons: color };
}

const PART_NAMES: Partial<Record<keyof Theme, string>> = {
  background: 'background',
  backgroundImage: 'background',
  looks: 'styles',
  menu: 'menu colour',
  cards: 'card colour',
  text: 'text colour',
  names: 'names',
  buttons: 'button colour',
  theirs: 'their messages',
  yours: 'your messages',
  composer: 'message box',
  chatTop: 'top bar',
  tileSize: 'tile size',
  tileCorners: 'tile corners',
  tileSpacing: 'tile spacing',
  menuWidth: 'menu width',
  menuSide: 'menu side',
  textSize: 'text size',
  tileNameSize: 'tile name size',
  font: 'font',
  boldText: 'text weight',
  hideTileNames: 'tile names',
  menuOrder: 'menu order',
  drawerOrder: 'menu order',
  characterOrder: 'character order',
  chatOrder: 'chat order',
  hiddenMenu: 'menu items',
};

/** "More like these photos" points at the pictures; it is not a size or a tile. */
const PICTURE_WORDS =
  /\b(?:(?:much|way|more|bit)\s+)*(?:like|as|match(?:es|ing)?|from|of|in|on|with|use|using)\s+(?:(?:this|that|these|those|the|my|all|both|of|attached|uploaded)\s+)*(?:pictures?|photos?|images?|pics?|screenshots?)\b|\b(?:(?:much|way|more|bit)\s+)*like\s+(?:(?:all|both)\s+(?:of\s+)?)?(?:this|that|these|those)\b/g;

/**
 * Turns a typed description into theme changes. It reads colours, sizes,
 * fonts, moods and menu items by keyword, on the device: nothing is sent out.
 * `picture` holds the colours of the attached pictures; anything typed wins over them.
 */
export function describeStyle(
  input: string,
  current: Theme,
  sizes: CurrentSizes,
  picture?: Partial<Theme>,
): StyleResult {
  let text = input
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/(\w)-(\w)/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text && !picture) return { kind: 'unknown' };
  if (/^(please )?(reset|start over|undo everything|(go )?back to (normal|default|the original))\b/.test(text)) {
    return { kind: 'reset' };
  }

  if (picture) text = text.replace(PICTURE_WORDS, ' ');

  const next: Theme = { ...current };
  let understood = false;
  const set = (patch: Partial<Theme>) => {
    // A background colour takes the place of a background picture.
    if ('background' in patch) next.backgroundImage = undefined;
    // Any other colour does the same for a gradient, image or video.
    for (const part of LOOK_PARTS) {
      if (part in patch) next.looks = withoutFill(next, part).looks;
    }
    Object.assign(next, patch);
    understood = true;
  };
  const resize = (key: SizeKey, clause: string, step: number, number?: number): boolean => {
    const amount = STRONG.test(clause) ? step * 1.8 : step;
    if (number !== undefined) set({ [key]: number });
    else if (DOWN.test(clause)) set({ [key]: Math.round(sizes[key] / (1 + amount)) });
    else if (UP.test(clause)) set({ [key]: Math.round(sizes[key] * (1 + amount)) });
    else return false;
    return true;
  };

  if (picture) set({ ...FOLLOW, ...picture });

  // Before the moods: "neon buttons" is a kind of button and not a neon app.
  text = readLooks(text, (part, patch) => {
    const look = next.looks?.[part];
    set({
      looks: {
        ...next.looks,
        [part]: {
          ...look,
          options: { ...look?.options, ...patch.options },
          levels: { ...look?.levels, ...patch.levels },
        },
      },
    });
  });

  // A mood first, so anything named on top of it wins.
  const withoutColors = text.replace(COLOR_WORD, ' ');
  const mood = MOODS.find(([words]) => words.test(words.source.includes('mode') ? text : withoutColors));
  if (mood) set({ ...FOLLOW, ...mood[1] });

  const side =
    text.match(/\b(?:menu|side ?bar|nav(?:igation)?)\b[^,.;]*?\b(right|left)\b/) ??
    text.match(/\b(right|left)(?: hand)?(?: side)? (?:menu|side ?bar|nav(?:igation)?)\b/);
  if (side) set({ menuSide: side[1] === 'right' ? 'right' : undefined });

  const font = FONT_WORDS.find(([words]) => words.test(text));
  if (font) {
    set({ font: font[1] });
    // Read once: "Exo 2" is not a size, and "serif font" is not text to colour.
    text = text.replace(font[0], ' ');
  }

  if (/\b(not bold|unbold|(regular|normal|thin|thinner) (text|weight|letters))\b/.test(text)) {
    set({ boldText: undefined });
  } else if (/\b(bold|bolder|heavier|thicker) ?/.test(text)) set({ boldText: true });

  const hidden = new Set(current.hiddenMenu ?? []);
  const bare: string[] = [];
  const colored = new Set<LookPart>();
  let waiting: LookPart[] = [];
  let lastColor: string | undefined;
  let verb: 'hide' | 'show' | undefined;

  const clauses = text
    .split(/[,.;!?\n]+|\b(?:and|with|but|on|plus|then|while|over|against)\b|&/)
    .map((c) => c.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    const colors = findColors(clause);
    const targets = findTargets(clause);
    const plain = clause.replace(COLOR_WORD, ' ');
    const digits = plain.match(/\b(\d{1,3})(?: ?(?:px|pixels?))?\b/);
    const number = digits ? Number(digits[1]) : undefined;
    let sized = false;

    // Hide and show carry over "and": "hide shop and profile".
    if (HIDE.test(clause)) verb = 'hide';
    else if (SHOW.test(clause)) verb = 'show';
    else if (colors.length > 0 || UP.test(clause) || DOWN.test(clause)) verb = undefined;

    const aboutCorners = /\b(corners?|round|rounded|rounder|radius|curved|curvy|pill|sharp|sharper|square)\b/.test(plain);
    const aboutSpacing = /\b(spac(e|es|ing)|gaps?|airy|apart|together)\b/.test(plain);
    const aboutNames = /\b(names?|titles?|captions?)\b/.test(plain);

    if (aboutCorners) {
      sized = true;
      if (number !== undefined) set({ tileCorners: number });
      else if (/\b(sharp|sharper|square)\b/.test(plain) || NONE.test(plain)) set({ tileCorners: 0 });
      else if (DOWN.test(plain)) set({ tileCorners: Math.round(sizes.tileCorners / 2) });
      else set({ tileCorners: sizes.tileCorners + (STRONG.test(plain) ? 32 : 16) });
    } else if (aboutSpacing) {
      sized = true;
      if (number !== undefined) set({ tileSpacing: number });
      else if (NONE.test(plain)) set({ tileSpacing: 0 });
      else if (DOWN.test(plain) || /\btogether\b/.test(plain)) {
        set({ tileSpacing: Math.round(sizes.tileSpacing / 2) });
      } else set({ tileSpacing: sizes.tileSpacing + (STRONG.test(plain) ? 24 : 12) });
    } else if (aboutNames) {
      if (verb) {
        sized = true;
        set({ hideTileNames: verb === 'hide' ? true : undefined });
      } else sized = resize('tileNameSize', plain, 0.3, number);
    } else if (verb) {
      for (const [item, words] of MENU_WORDS) {
        if (!words.test(plain)) continue;
        sized = true;
        if (verb === 'hide') hidden.add(item);
        else hidden.delete(item);
        set({ hiddenMenu: [...hidden] });
        break;
      }
    }

    if (!sized) {
      const names = targets.map((t) => t.value);
      if (names.includes('text')) sized = resize('textSize', plain, 0.15, number);
      else if (names.includes('menu')) sized = resize('menuWidth', plain, 0.15, number);
      else if (names.includes('theirs') || names.includes('yours')) sized = resize('messageSize', plain, 0.15, number);
      else if (/\b(tiles?|characters?|pictures?|photos?|images?|grid)\b/.test(plain)) {
        sized = resize('tileSize', plain, 0.25, number);
      } else if (/\b(everything|all|it)\b/.test(plain) && colors.length === 0) {
        const text = resize('textSize', plain, 0.15);
        sized = resize('tileSize', plain, 0.25) || text;
      }
    }

    // Colours go to the parts named beside them.
    if (colors.length === 0) {
      // "Bold text, pink buttons": that text already got what it asked for.
      const styled = /\b(bold|bolder|unbold|heavier|thicker|thin|thinner)\b/.test(clause);
      if (!sized && !verb && !styled) waiting.push(...targets.map((t) => t.value));
      continue;
    }
    if (targets.length === 0) {
      bare.push(...colors.map((c) => c.value));
      lastColor = colors[colors.length - 1].value;
      continue;
    }
    const pairs: [LookPart, string][] = [];
    if (colors.length > 1 && targets.length === 1) {
      const near = colors.reduce((a, b) =>
        Math.abs(b.at - targets[0].at) < Math.abs(a.at - targets[0].at) ? b : a,
      );
      pairs.push([targets[0].value, near.value]);
      bare.push(...colors.filter((c) => c !== near).map((c) => c.value));
      lastColor = near.value;
    } else {
      targets.forEach((t, i) => pairs.push([t.value, colors[Math.min(i, colors.length - 1)].value]));
      lastColor = colors[colors.length - 1].value;
    }
    for (const target of waiting) pairs.push([target, pairs[0][1]]);
    waiting = [];
    for (const [target, color] of pairs) {
      set({ [target]: color });
      colored.add(target);
    }
  }

  // "Navy background and menu": a part named last shares the colour before it.
  if (lastColor) {
    for (const target of waiting) {
      if (colored.has(target)) continue;
      set({ [target]: lastColor });
      colored.add(target);
    }
  }

  // Colours with no part named: one tints the app, more fill it in order.
  if (bare.length === 1 && colored.size === 0 && !mood && !picture) set(paletteFrom(bare[0]));
  else {
    const open = (['background', 'buttons', 'text'] as const).filter(
      (k) => !colored.has(k) && !((mood || picture) && k === 'background'),
    );
    bare.slice(0, open.length).forEach((color, i) => set({ [open[i]]: color }));
  }

  if (!understood) return { kind: 'unknown' };
  const before = cleanTheme(current);
  const theme = cleanTheme(next);
  // Asking for a size the screen already shows is not a change to pay for.
  for (const key of Object.keys(sizes) as SizeKey[]) {
    if (before[key] === undefined && theme[key] === sizes[key]) delete theme[key];
  }
  const parts = ([...new Set([...Object.keys(PART_NAMES), ...Object.keys(theme), ...Object.keys(before)])] as (keyof Theme)[])
    .filter((key) => JSON.stringify(before[key]) !== JSON.stringify(theme[key]))
    .map((key) => PART_NAMES[key] ?? 'message sizes');
  return parts.length > 0
    ? { kind: 'changed', theme, parts: [...new Set(parts)] }
    : { kind: 'same' };
}

/** Colours for a drawn background: the colours and moods named, or a night sky. */
export function sceneColors(input: string): string[] {
  const text = input.toLowerCase();
  const named = findColors(text).map((c) => c.value);
  const mood = MOODS.find(([words, look]) => look.background && words.test(text))?.[1];
  if (mood?.background && mood.cards && mood.buttons) {
    return [mood.background, mood.cards, ...named, mood.buttons];
  }
  if (named.length > 1) return [...named, named[0]];
  if (named.length === 1) {
    return [mix(named[0], '#000000', 0.82), mix(named[0], '#000000', 0.45), named[0]];
  }
  return ['#0b1030', '#2a2c63', '#8fa6ff'];
}
