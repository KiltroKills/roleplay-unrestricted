import type { LookPart, TabId } from '../types';

/**
 * Everything Pick on page can point at. A part is a thing on the page, such as
 * the Customize button, and its pieces are what it is made of: the button, its
 * words and its icon. Each piece takes the options of its kind.
 */
export type PieceKind = 'box' | 'words' | 'icon' | 'picture';

/** What can be brought up to pick from: a page, a chat, the menu where it is a drawer, or a window. */
export type PickPage = TabId | 'conversation' | 'menu' | 'new-chat' | 'edit-chat' | 'new-character' | 'get-gems';

const WINDOWS = ['new-chat', 'edit-chat', 'new-character', 'get-gems'] as const;
export const isWindow = (page: PickPage): page is (typeof WINDOWS)[number] => (WINDOWS as readonly string[]).includes(page);

export interface Piece {
  id: string;
  label: string;
  kind: PieceKind;
  /** Where it is inside the part. Empty when it is the part itself. */
  inside: string;
  /** Its words can be written anew. */
  says?: boolean;
  /** Another icon can take its place. */
  swaps?: boolean;
  /** Only a plain colour, where a browser cannot paint letters. */
  isPlain?: boolean;
  /** Without it there is no way back, so it cannot be hidden. */
  stays?: boolean;
  /** Picked by pointing straight at it, not only from the panel. */
  isDirect?: boolean;
}

export interface Part {
  id: string;
  place: string;
  name: string;
  /** What a single one is called, where there are more of them. Each carries its id in `data-own`. */
  one?: string;
  where: string;
  pieces: Piece[];
  /** Brings it into view when it is opened from the list. */
  page?: PickPage;
  /** A colour row of Customize that is this very part, shown in place of the pieces. */
  row?: LookPart;
  /** Others like it, to change together. */
  likes?: { label: string; where: string }[];
  /** Can be pointed at and pressed. */
  isPressed?: boolean;
  /** How it looks while it is the open one. */
  open?: string;
  /** Stands on one of the pages of Home, which it carries the id of in `data-page`. */
  isOnPages?: boolean;
  /** Has a place among its neighbours to move to. */
  moves?: boolean;
  /** Its words and icon can stand left, in the middle or right. */
  aligns?: boolean;
  /** Which sizes it takes. A button takes all of them. */
  sizes?: 'button' | 'block' | 'text' | 'card' | 'none';
  /** Its contents cover it, so its edge is drawn on top of them. */
  isCovered?: boolean;
  /** Without it there is no way back, so it cannot be hidden. */
  stays?: boolean;
  only?: 'phone' | 'desktop';
}

export const BUTTONS =
  '.btn-primary, .sb-create, .sb-roll, .sb-customize, .empty-action, .ch-act-btn, .lock .get, .pack .price';

const LIKES = {
  menuButtons: { label: 'Menu buttons', where: '.sb-create, .sb-roll, .sb-customize' },
  buttons: { label: 'All buttons', where: BUTTONS },
  menuRows: { label: 'Every row', where: '.sidebar .dr-row, .sidebar .dr-chat' },
  searches: { label: 'All search boxes', where: '.dr-search, .search' },
  tabs: { label: 'All tabs', where: '.pg' },
  messages: { label: 'All messages', where: '.bubble' },
};

type Extra = Partial<Omit<Piece, 'id' | 'label' | 'kind' | 'inside'>> & { id?: string };
const piece =
  (kind: PieceKind, id: string) =>
  (label: string, inside = '', { id: other = id, ...extra }: Extra = {}): Piece => ({
    id: other,
    label,
    kind,
    inside,
    ...extra,
  });
const box = piece('box', 'box');
const words = piece('words', 'words');
const icon = piece('icon', 'icon');
const picture = piece('picture', 'face');
const DIRECT = { isDirect: true };

const at =
  (place: string, page?: PickPage) =>
  (id: string, name: string, where: string, pieces: Piece[], more: Partial<Part> = {}): Part => ({
    id,
    place,
    name,
    where,
    pieces,
    page,
    ...more,
  });

const menu = at('Menu', 'menu');
const home = at('Home', 'home');
const chat = at('A chat', 'conversation');
const chats = at('Other pages', 'chat');
const profile = at('Other pages', 'profile');
const shop = at('Other pages', 'shop');
const settings = at('Other pages', 'settings');
const phone = at('Phone', 'home');
const newChat = at('Windows', 'new-chat');
const editChat = at('Windows', 'edit-chat');
const newCharacter = at('Windows', 'new-character');
const getGems = at('Windows', 'get-gems');

export const PLACES = ['Menu', 'Home', 'A chat', 'Other pages', 'Phone', 'Windows'];

export const PARTS: Part[] = [
  menu('menu', 'Menu', '.sidebar', [], { row: 'menu', stays: true }),
  menu('logo', 'Logo', '.sidebar .wordmark-btn', [words('Words', '.wordmark', { says: true }), box('Box')], { moves: true, only: 'desktop' }),
  menu('create', 'Create button', '.sb-create', [box('Button'), words('Words', 'span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], {
    likes: [LIKES.menuButtons, LIKES.buttons],
    isPressed: true,
    moves: true,
    aligns: true,
    only: 'desktop',
  }),
  // It stands beside Create, and is dragged along with it.
  menu('roll', 'Roll button', '.sb-roll', [box('Button'), words('Words', 'span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], {
    likes: [LIKES.menuButtons, LIKES.buttons],
    isPressed: true,
    aligns: true,
    only: 'desktop',
  }),
  menu('customize', 'Customize button', '.sb-customize', [box('Button'), words('Words', 'span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], {
    likes: [LIKES.menuButtons, LIKES.buttons],
    isPressed: true,
    moves: true,
    aligns: true,
    only: 'desktop',
  }),
  menu('rows', 'Menu rows', '.sb-nav-desk .dr-row, .dr-row.sb-mobile-only', [box('Row'), words('Words', 'span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], {
    one: 'Menu row',
    likes: [LIKES.menuRows],
    isPressed: true,
    open: '.on',
    moves: true,
    aligns: true,
  }),
  menu('menu-search', 'Search chats box', '.sidebar .dr-search', [box('Box'), words('Words', '.dr-search-input::placeholder', { says: true, isPlain: true }), icon('Icon', ':scope > svg.i', { swaps: true })], {
    likes: [LIKES.searches],
    isPressed: true,
  }),
  menu('menu-title', 'Section titles', '.sidebar .dr-label', [words('Words', '', { says: true })], { one: 'Section title' }),
  menu('chat-rows', 'Chat rows', '.sidebar .dr-chat', [box('Row'), picture('Faces', '.avs :is(img, canvas)', DIRECT), words('Title', '.tt', DIRECT), icon('Icons', '.row-act svg.i', DIRECT)], {
    one: 'Chat row',
    likes: [LIKES.menuRows],
    isPressed: true,
    open: '.active',
    sizes: 'block',
  }),

  home('page', 'App background', '.home-layer, .tab-layer', [], { row: 'background', stays: true }),
  home('gems', 'Gem counter', '.gems', [box('Box'), words('Number', '.gem-count'), picture('Heart', 'svg.gem', { id: 'heart' }), icon('Plus', '.gem-plus svg.i')], { isPressed: true, page: undefined }),
  home('search', 'Search bar', '.home-layer .search', [box('Box'), words('Words', '.search-input::placeholder', { says: true, isPlain: true }), icon('Icon', ':scope > svg.i', { swaps: true })], {
    likes: [LIKES.searches],
    isPressed: true,
  }),
  home('tabs', 'Page tabs', '.pg:not(.new)', [box('Tab'), words('Words', '.pg-name'), icon('Pencil', '.pg-pen svg.i', { swaps: true })], {
    one: 'Page tab',
    likes: [LIKES.tabs],
    isPressed: true,
    open: '.on',
  }),
  home('new-tab', 'New page tab', '.pg.new', [box('Tab'), words('Words', '.pg-name span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], { likes: [LIKES.tabs], isPressed: true }),
  home('create-tile', 'Create tile', '.tile.create', [box('Tile'), words('Words', 'span', { says: true }), icon('Plus', 'svg.i', { swaps: true })], { isPressed: true, sizes: 'none' }),
  home('roll-tile', 'Roll tile', '.tile.roll', [box('Tile'), words('Words', 'span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], { isPressed: true, sizes: 'none' }),
  home('card', 'Cards', '.home-grid .tile:not(.create, .roll)', [box('Card'), picture('Photo', '.tile-open :is(img, video)', { id: 'photo' }), words('Name', '.tile-name', DIRECT), words('Tagline', '.tile-tag', { id: 'tagline', ...DIRECT }), box('Shade', '.tile-foot', { id: 'shade' }), icon('Corner icons', '.tile-act-btn svg.i', DIRECT)], {
    one: 'Card',
    isOnPages: true,
    isPressed: true,
    sizes: 'card',
    isCovered: true,
  }),

  chat('chat-page', 'Chat background', '.chat-main', [box('Page')], { sizes: 'none', stays: true }),
  chat('chat-top', 'Top of the chat', '.chat-cast', [picture('Faces', '.ch-faces :is(img, canvas)', DIRECT), words('Name', '.ch-name', DIRECT), words('Tagline', '.ch-tag', { id: 'tagline', ...DIRECT })]),
  chat('edit-name', 'Edit button by the name', '.ch-rename', [box('Button'), icon('Icon', 'svg.i', { swaps: true })], { isPressed: true }),
  chat('back', 'Back button', '.ch-back', [box('Button'), words('Words', 'span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], { isPressed: true, stays: true }),
  chat('edit-chat', 'Edit Chat button', '.ch-act-btn:not(.ch-behavior, .ch-memories, .ch-reset)', [box('Button'), words('Words', 'span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], {
    likes: [LIKES.buttons],
    isPressed: true,
    aligns: true,
  }),
  chat('change-behavior', 'Change Behavior button', '.ch-behavior', [box('Button'), words('Words', 'span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], {
    likes: [LIKES.buttons],
    isPressed: true,
    aligns: true,
  }),
  chat('edit-memories', 'Edit Memories button', '.ch-memories', [box('Button'), words('Words', 'span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], {
    likes: [LIKES.buttons],
    isPressed: true,
    aligns: true,
  }),
  chat('reset-chat', 'Reset Chat button', '.ch-reset', [box('Button'), words('Words', 'span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], {
    likes: [LIKES.buttons],
    isPressed: true,
    aligns: true,
  }),
  chat('playing-as', 'Playing as button', '.ch-you', [box('Button'), picture('Face', ':is(img, canvas)', DIRECT), words('Words', 'span:not(.av)')], { isPressed: true }),
  chat('their', 'Their messages', '.m:not(.me) .bubble', [box('Bubble'), words('Speech', 'span'), words('Actions', 'em', { id: 'actions', ...DIRECT })], { one: 'Message', likes: [LIKES.messages], sizes: 'text' }),
  chat('who', 'Names above messages', '.m .who', [words('Words')]),
  chat('face', 'Faces beside messages', '.m .av', [picture('Face')]),
  chat('your', 'Your messages', '.m.me .bubble', [box('Bubble'), words('Speech', 'span')], { one: 'Message', likes: [LIKES.messages], sizes: 'text' }),
  chat('say', 'Play button', '.m-say', [icon('Icon', 'svg.i'), box('Button')], { isPressed: true }),
  chat('refresh', 'Refresh button', '.m-redo', [icon('Icon', 'svg.i', { swaps: true }), box('Button')], { isPressed: true }),
  chat('more', 'Three dots beside a message', '.m-more', [icon('Icon', 'svg.i', { swaps: true }), box('Button')], { isPressed: true }),
  chat('pin-mark', 'Pin beside your name', '.m-pin', [icon('Icon', 'svg.i')]),
  chat('message-menu', 'Menu of a message', '.msg-menu', [box('Box'), words('Words', 'span'), icon('Icons', 'svg.i')], { sizes: 'none' }),
  chat('dots', 'Typing dots', '.typing .bubble', [box('Bubble'), box('Dots', 'i', { id: 'dot' })], { sizes: 'text' }),
  chat('media', 'Photos in a chat', '.media', [box('Frame'), picture('Photo', '.blur, .sharp', { id: 'photo' }), words('Words', '.lock b', DIRECT), picture('Heart', '.lock svg.gem', { id: 'heart', ...DIRECT })], { sizes: 'none', isCovered: true }),
  chat('unlock', 'Unlock button', '.lock .get', [box('Button'), words('Words', 'span')], { likes: [LIKES.buttons], isPressed: true }),
  chat('composer', 'Message box', '.cbox', [box('Box'), words('Words', '.cbox-input::placeholder', { says: true, isPlain: true })], { sizes: 'block' }),
  chat('send', 'Send button', '.send', [box('Button'), icon('Icon', 'svg')], { isPressed: true }),
  chat('add-photo', 'Photo button', '.cb-photo', [box('Button'), icon('Icon', 'svg.i', { swaps: true })], { isPressed: true }),
  chat('photo-menu', 'Photo or video menu', '.media-popover', [box('Box'), words('Words', '.media-pop-row span'), icon('Icons', '.media-pop-row svg.i')], { sizes: 'none' }),

  chats('heading', 'Page headings', '.tab-head h2', [words('Words', '', { says: true })], { one: 'Page heading' }),
  chats('list-rows', 'Chats list', '.cl-row', [box('Row'), picture('Faces', '.cl-av :is(img, canvas)', DIRECT), words('Title', '.cl-tt', DIRECT), words('Last line', '.cl-pv', { id: 'last', ...DIRECT }), words('Time', '.cl-ts', { id: 'time', ...DIRECT }), box('Badge', '.cl-badge', { id: 'badge', ...DIRECT }), icon('Icons', '.row-act svg.i', DIRECT)], {
    one: 'Chat',
    isPressed: true,
    sizes: 'block',
  }),
  chats('list-search', 'Chats search box', '[data-slot="tab-chat"] .dr-search', [box('Box'), words('Words', '.dr-search-input::placeholder', { says: true, isPlain: true }), icon('Icon', ':scope > svg.i', { swaps: true })], {
    likes: [LIKES.searches],
    isPressed: true,
  }),
  profile('account', 'Signed in line', '.pf-account', [words('Words')]),
  profile('stats', 'Profile numbers', '.pf-stat', [words('Number', 'b'), words('Label', 'span', { id: 'label', ...DIRECT })], { one: 'Profile number' }),
  profile('profile-tabs', 'Profile tabs', '.tab-layer .seg', [box('Bar'), box('Open tab', '.seg-indicator', { id: 'mark' }), words('Words', '.seg-btn')], { sizes: 'none' }),
  profile('profile-search', 'Profile search boxes', '[data-slot="tab-profile"] .dr-search', [box('Box'), words('Words', '.dr-search-input::placeholder', { says: true, isPlain: true }), icon('Icon', ':scope > svg.i', { swaps: true })], {
    one: 'Profile search box',
    likes: [LIKES.searches],
    isPressed: true,
  }),
  profile('character-card', 'Character cards', '.pf-cell:not(.new)', [box('Card'), picture('Photo', 'img, video', { id: 'photo' }), words('Name', '.nm', DIRECT), icon('Corner icons', '.tile-act-btn svg.i', DIRECT)], {
    one: 'Character card',
    isPressed: true,
    sizes: 'card',
    isCovered: true,
  }),
  profile('new-character', 'New character card', '.pf-cell.new', [box('Card', '.sil'), picture('Figure', '.sil svg', { id: 'figure' }), box('Pencil', '.pen', { id: 'pencil' })], { isPressed: true, sizes: 'none' }),
  profile('empty', 'Empty pages', '.empty-state', [words('Words', 'p'), box('Button', '.empty-action', { id: 'button', ...DIRECT })], { page: undefined }),
  shop('small-heading', 'Small headings', '.tab-label', [words('Words', '', { says: true })]),
  shop('packs', 'Gem packs', '.pack', [box('Row'), picture('Heart', 'svg.gem', { id: 'heart', ...DIRECT }), words('Name', '.pk b', DIRECT), words('Small print', '.pk > span', { id: 'small', ...DIRECT }), box('Badge', '.tag', { id: 'badge', ...DIRECT }), box('Price', '.price', { id: 'price', ...DIRECT })], {
    one: 'Gem pack',
    isPressed: true,
    sizes: 'block',
  }),
  shop('pack-list', 'Gem pack list', '.group', [box('List')], { sizes: 'none' }),
  settings('setting-rows', 'Settings rows', '.set-row', [box('Row'), words('Words', ':scope > span:not(.v, .tg)', { says: true, ...DIRECT }), icon('Icon', ':scope > svg.i', { swaps: true, ...DIRECT }), words('Value', '.v', { id: 'value', ...DIRECT }), box('Switch', '.tg.on', { id: 'switch', ...DIRECT })], {
    one: 'Settings row',
    isPressed: true,
    sizes: 'block',
  }),
  settings('setting-groups', 'Settings groups', '.set-group', [box('Group')], { sizes: 'none', stays: true }),

  phone('dock', 'Bottom bar', '.dock', [box('Bar'), words('Words', '.dk span', DIRECT), icon('Icons', '.dk svg.i', { stays: true, ...DIRECT })], { sizes: 'none', only: 'phone', stays: true }),
  phone('fab', 'Plus button', '.fab', [box('Button'), icon('Plus', 'svg.i', { swaps: true })], { isPressed: true, only: 'phone' }),
  phone('phone-logo', 'Logo', '.home-topbar .wordmark', [words('Words', '', { says: true })], { only: 'phone' }),
  phone('to-top', 'Back to top button', '.home-top', [box('Button'), words('Words', 'span', { says: true }), icon('Icon', 'svg.i', { swaps: true })], { isPressed: true, only: 'phone' }),
  phone('menu-button', 'Menu button', '.mobile-menu-btn', [icon('Icon', 'svg.i', { swaps: true }), box('Button')], { isPressed: true, only: 'phone', page: 'conversation', stays: true }),

  newChat('window', 'Windows', '.sheet', [box('Window'), words('Title', '.sheet-nav h2', DIRECT), words('Labels', '.label', { id: 'label', ...DIRECT }), words('Cancel', '.nav-btn', { id: 'cancel', stays: true, ...DIRECT })], { sizes: 'none', stays: true }),
  newChat('window-field', 'Typing boxes', '.sheet :is(.field-textarea, .field-input)', [box('Box'), words('Words', '', { isPlain: true })], { sizes: 'text', stays: true }),
  newChat('window-character', 'Characters in a window', '.ec-cast .ec-pic, .char-card, .qs-card:not(.add), .pick-tile', [box('Card'), picture('Photo', ':is(img, video)', { id: 'photo' }), words('Name', '.nm', DIRECT), icon('Buttons', ':is(.char-remove, .ec-pen) svg.i', DIRECT)], { sizes: 'none', isCovered: true, stays: true }),
  editChat('window-character-name', 'Names under characters', '.ec-cast li:not(:has(.ec-add))', [words('Name', 'b'), words('Tagline', ':scope > span', { id: 'tagline', ...DIRECT })]),
  editChat('window-place', 'Backgrounds in a window', '.place-pic', [box('Card', '.sil'), picture('Photo', '.sil :is(img, video)', { id: 'photo' }), box('Pencil', '.pen', { id: 'pencil' }), icon('Star', '.place-star svg.i', DIRECT), icon('Remove', '.char-remove svg.i', DIRECT)], { sizes: 'none', stays: true }),
  newChat('window-add-place', 'Add background', '.place-add', [box('Card', '.sil'), picture('Drawing', '.sil svg', { id: 'figure' }), box('Pencil', '.pen', { id: 'pencil' })], { isPressed: true, sizes: 'none', stays: true }),
  newChat('window-add', 'Add character', '.sheet .addf:not(.place-pic, .place-add)', [box('Card', '.sil'), picture('Figure', '.sil svg', { id: 'figure' }), box('Pencil', '.pen', { id: 'pencil' })], { isPressed: true, sizes: 'none', stays: true }),
  editChat('window-tab', 'Tabs in a window', '.pg-pick', [box('Tab'), words('Words')], { isPressed: true, open: '.on', stays: true }),
  editChat('window-row', 'Rows in a window', '.ec-row', [box('Row'), words('Words', 'span'), icon('Icon', 'svg.i')], { isPressed: true, sizes: 'block' }),
  newCharacter('form-tab', 'Tabs in New character', '.cf-tab', [box('Tab'), words('Words')], { isPressed: true, open: '.on', stays: true }),
  newCharacter('form-title', 'Titles above typing boxes', '.cf-head', [words('Words', ':is(label, span:first-child)'), words('Count', '.cf-count', { id: 'count', ...DIRECT })]),
  newCharacter('form-row', 'Rows in a form', '.cf-row', [box('Row'), words('Words', 'span:not(.tg)'), icon('Icon', 'svg.i'), box('Switch', '.tg.on', { id: 'switch', ...DIRECT })], { isPressed: true, sizes: 'block', stays: true }),
  newCharacter('form-hint', 'Hints in New character', '.cf-hint', [words('Words')]),
  newCharacter('form-tag', 'Tags', '.cf-tags button', [box('Tag'), words('Words'), icon('Icon', 'svg.i')], { isPressed: true, sizes: 'text', stays: true }),
  getGems('gems-title', 'Get gems heading', '.shop-head', [words('Title', 'h2'), words('Words', 'p', { id: 'body', ...DIRECT }), picture('Heart', 'svg.gem', { id: 'heart', ...DIRECT })]),
  getGems('fine-print', 'Fine print', '.fine', [words('Words')]),
  newChat('window-button', 'Main button', '.sheet .btn-primary', [box('Button'), words('Words', 'span')], { likes: [LIKES.buttons], isPressed: true, stays: true }),
  newChat('question', 'Question boxes', '.alert-dialog', [box('Box'), words('Title', 'h3'), words('Words', 'p', { id: 'body' })], { page: undefined, sizes: 'none', stays: true }),
  newChat('note', 'Short messages', '.status-banner', [box('Box'), words('Words', 'span')], { page: undefined, sizes: 'text' }),
];

const BY_ID = new Map(PARTS.map((part) => [part.id, part]));
export const partById = (id: string): Part | undefined => BY_ID.get(id);

/** Icons to choose from, by their names in Icons.tsx. */
export const SWAP_ICONS = [
  'sliders', 'palette', 'wand', 'plus', 'house', 'msg', 'user', 'users', 'bag', 'gear', 'search', 'image',
  'video', 'pencil', 'square-pen', 'pin', 'bell', 'globe', 'shield', 'help', 'play', 'check', 'menu', 'grip', 'smile', 'brain', 'dots', 'refresh', 'arrow-left',
];

/* ---------- Finding them ---------- */

/** A piece's elements inside one element of its part. */
export function insideOf(part: Element, piece: Piece): Element[] {
  const inside = piece.inside.replace('::placeholder', '');
  return inside ? [...part.querySelectorAll(inside)] : [part];
}

export interface Spot {
  part: Part;
  piece?: Piece;
  /** The part's own element, and the one to outline. */
  element: Element;
  box: Element;
}

const isAt = (box: DOMRect, x: number, y: number) =>
  box.width > 0 && x >= box.left - 2 && x <= box.right + 2 && y >= box.top - 2 && y <= box.bottom + 2;

/** The smallest piece under a point. Words and icons are often not hit themselves, only what is around them. */
function pieceAt(part: Part, element: Element, x: number, y: number): { piece: Piece; box: Element } | null {
  let best: { piece: Piece; box: Element; size: number } | null = null;
  for (const piece of part.pieces) {
    if (!piece.inside || piece.inside.includes('::')) continue;
    for (const box of insideOf(element, piece)) {
      const rect = box.getBoundingClientRect();
      const size = rect.width * rect.height;
      if (isAt(rect, x, y) && (!best || size < best.size)) best = { piece, box, size };
    }
  }
  return best;
}

/**
 * What is under a point: the innermost part there. A piece comes with it when it
 * can be pointed at, or when its part is the one already picked.
 */
export function spotAt(x: number, y: number, picked?: Element | null): Spot | null {
  for (const hit of document.elementsFromPoint(x, y)) {
    if (hit.closest('.pick, .default-look')) continue;
    let best: { part: Part; element: Element } | null = null;
    for (const part of PARTS) {
      const element = hit.closest(part.where);
      if (element && (!best || best.element.contains(element))) best = { part, element };
    }
    if (!best) continue;
    const { part, element } = best;
    const inner = pieceAt(part, element, x, y);
    const isInner = inner && inner.piece !== part.pieces[0] && (inner.piece.isDirect || element === picked);
    if (isInner) return { ...best, piece: inner.piece, box: inner.box };
    return { ...best, piece: part.pieces[0], box: part.pieces[0] ? (insideOf(element, part.pieces[0])[0] ?? element) : element };
  }
  return null;
}

export function nameOfSpot({ part, piece }: Spot): string {
  const name = part.one ?? part.name;
  return piece && piece !== part.pieces[0] ? `${name}: ${piece.label}` : name;
}
