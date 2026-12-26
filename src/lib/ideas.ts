import type { AppState, Character, ChatThread, HomeTile } from '../types';
import { HEART_LOOKS, type HeartLook } from '../data/heartIdeas';
import { openingLines } from '../data/seed';
import { sameAs } from './cast';
import { formatPreview, formatTileLabel } from './format';
import { readPhoto } from './photo';
import { aboutOf, suggestVoice } from './voice';

/** How many are dealt at a time. */
export const PULL_COUNT = 3;
/** How many seconds there are from one roll to the next. */
export const ROLL_EVERY = 60;

/** Said of each of them, so that whoever plays them knows. */
const AGE = 'She is 24 years old.';

/** What is told of one of them on their card, which is all of it but that. */
export const introOf = ({ persona }: Character) => persona.replace(` ${AGE}`, '');

/** Who is still to come, in a mixed order. Everyone comes once before anyone comes again. */
let deck: HeartLook[] = [];

const mixed = <T,>(all: T[]): T[] =>
  all
    .map((one) => ({ one, at: Math.random() }))
    .sort((a, b) => a.at - b.at)
    .map(({ one }) => one);

function characterOf({ id, photo, preset }: HeartLook): Character {
  const { name, tagline, description, tags, greeting } = preset;
  return {
    id: `idea:${id}`,
    name,
    photo,
    face: photo,
    persona: `${description} ${AGE}`,
    tagline,
    tags,
    greetings: [greeting],
    voiceId: suggestVoice(`${aboutOf({ name, tagline, description, tags })} She is a woman.`).id,
    isUserCreated: true,
  };
}

/** Characters to pick from. `names` are those the visitor has, who come last. */
export function pullCharacters(names: string[], count = PULL_COUNT): Character[] {
  const pulled: HeartLook[] = [];
  while (pulled.length < count) {
    if (deck.length === 0) deck = mixed(HEART_LOOKS.filter((look) => !pulled.includes(look)));
    const next = deck.find(({ preset }) => !names.includes(preset.name)) ?? deck[0];
    deck = deck.filter((look) => look !== next);
    pulled.push(next);
  }
  return pulled.map(characterOf);
}

/** The ones that were picked, as characters of the visitor: each with an id and a photo of their own, like one that was uploaded. Without those whose photo did not load. Whoever is among `known` already is that one, and does not come a second time. */
export async function keepIdeas(picked: Character[], known: Character[], now = Date.now()): Promise<Character[]> {
  const kept = await Promise.all(
    picked.map(async (idea, i): Promise<Character | undefined> => {
      try {
        const answer = await fetch(idea.photo);
        const photo = await readPhoto(await answer.blob());
        return sameAs({ ...idea, photo }, known) ?? { ...idea, id: `char-${now + i}`, photo, face: photo };
      } catch {
        return undefined;
      }
    }),
  );
  return kept.filter((char) => char !== undefined);
}

/** With those of them that are not there yet. */
export function withCharacters(state: AppState, chars: Character[]): AppState {
  const come = chars.filter((char) => !state.characters.some((c) => c.id === char.id));
  return { ...state, characters: [...come, ...state.characters], previousUploads: [...come, ...state.previousUploads] };
}

/** The card that has the place of the one `chatsWith` makes for the same `now`, until that is there. */
export const cardToCome = (pageId: string, folderId: string | undefined, now: number): HomeTile => ({
  id: `tl-${now}`,
  chatId: '',
  characterIds: [],
  photos: [],
  label: '',
  isGroup: false,
  pageId,
  folderId,
});

/** Gives each of them a chat of their own that has begun already, and its card on this page. */
export function chatsWith(chars: Character[], pageId: string, now = Date.now()): { chats: ChatThread[]; tiles: HomeTile[] } {
  const made = chars.map((char, i) => {
    const at = `${now + i}`;
    const [greeting] = openingLines(char, '', false);
    const label = formatTileLabel([char.name]);
    const chat: ChatThread = {
      id: `chat-${at}`,
      title: label,
      isNameTitle: true,
      characterIds: [char.id],
      avatars: [char.face],
      scene: introOf(char),
      memories: [],
      tagline: char.tagline,
      preview: formatPreview(char.name, greeting),
      updatedAt: now - i,
      homeTileId: `tl-${at}`,
      messages: [{ id: `msg-${at}`, role: 'character', characterId: char.id, text: greeting }],
    };
    const tile: HomeTile = {
      id: `tl-${at}`,
      chatId: chat.id,
      characterIds: [char.id],
      photos: [char.photo],
      label,
      isGroup: false,
      tagline: char.tagline,
      pageId,
    };
    return { chat, tile };
  });
  return { chats: made.map((m) => m.chat), tiles: made.map((m) => m.tile) };
}
