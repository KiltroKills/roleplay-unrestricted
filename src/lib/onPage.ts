import type { LookPart } from '../types';
import type { SizeKey, ThemeSection } from './theme';

/** The elements a part paints and nothing else does, for the parts with a stylesheet of their own. */
export const WHERE = {
  names: '.tile-name, .pf-cell .nm, .dr-row .nm, .dr-chat .tt, .cl-tt, .m .who, .char-card .nm, .pick-tile .nm, .qs-card .nm',
  theirs: '.m:not(.me) .bubble, .m:not(.me) .media',
  yours: '.m.me .bubble',
  composer: '.cbox',
  chatTop: '.chat-head',
} as const satisfies Partial<Record<LookPart, string>>;

/** What a thing on the page opens under Customize. */
export interface Pickable {
  where: string;
  tab: ThemeSection;
  /** The row that colours it, or the slider that sizes it. */
  row: LookPart | SizeKey;
  /** The row's own name. */
  label: string;
  /** What the thing is called, where its row goes by another name. */
  thing?: string;
}

const colour = (row: LookPart, label: string, where: string, thing?: string): Pickable => ({
  where,
  tab: 'colours',
  row,
  label,
  thing,
});
const chat = (row: LookPart, label: string, where: string): Pickable => ({ where, tab: 'chat', row, label });

const WORDS = [
  '.dr-row > span:not(.new, .nm)', '.dr-label', '.dr-chat .pv', '.dr-chat .ts', '.wordmark', '.tab-head h2', '.tab-label', '.pg-name',
  '.set-row > span:not(.tg)', '.cl-pv', '.cl-ts', '.ch-desc', '.pf-account', '.pf-stat', '.pk b', '.pk > span:not(.tag)', '.price',
  '.empty-state p', '.sb-customize', '.ch-act-btn', '.cb-photo',
].join(', ');

const PICKABLE: Pickable[] = [
  colour('background', 'Background', '.main-area'),
  colour('menu', 'Menu', '.sidebar'),
  colour('text', 'Text', WORDS),
  colour('names', 'Names', WHERE.names),
  colour('cards', 'Cards', '.tile:not(.create), .pf-cell:not(.new)'),
  colour('cards', 'Cards', '.sidebar .dr-row.on', 'Open page'),
  colour('cards', 'Cards', '.sidebar .dr-chat.active', 'Open chat'),
  colour('cards', 'Cards', '.dr-search', 'Search chats box'),
  colour('cards', 'Cards', '.search', 'Search bar'),
  colour('cards', 'Cards', '.gems', 'Gem counter'),
  colour('cards', 'Cards', '.set-group', 'Settings'),
  colour('cards', 'Cards', '.tab-layer .seg', 'Profile tabs'),
  colour('buttons', 'Buttons', '.btn-primary, .sb-create, .empty-action, .fab, .send, .lock .get, .pack.best .price, .addf .pen'),
  colour('buttons', 'Buttons', '.tile.create', 'Create tile'),
  colour('buttons', 'Buttons', '.cl-badge, .pack .tag', 'Badge'),
  colour('buttons', 'Buttons', '.tg', 'Switch'),
  chat('theirs', 'Their messages', WHERE.theirs),
  chat('yours', 'Your messages', WHERE.yours),
  chat('composer', 'Message box', WHERE.composer),
  chat('chatTop', 'Top bar', WHERE.chatTop),
  { where: '.m .av', tab: 'chat', row: 'faceSize', label: 'Face size' },
];

/** What is under a point: the innermost thing there, the later one in the list when two are the same. */
export function pickAt(x: number, y: number): { pick: Pickable; box: Element } | null {
  for (const hit of document.elementsFromPoint(x, y)) {
    if (hit.closest('.pick, .default-look')) continue;
    // A Create tile with a look of its own is changed by its pencil, and by no row.
    if (hit.closest('.tile.create.own')) return null;
    let best: { pick: Pickable; box: Element } | null = null;
    for (const pick of PICKABLE) {
      const box = hit.closest(pick.where);
      if (box && (!best || best.box.contains(box))) best = { pick, box };
    }
    if (best) return best;
  }
  return null;
}
