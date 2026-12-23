import type { AppState, Character, ChatMessage, ChatThread, GemPack, HomePage, SilhouetteId } from '../types';
import { formatPreview } from '../lib/format';

export const COST = { create: 25, photo: 37, video: 150, style: 25, generate: 25, behavior: 5 } as const;

/** Most characters one chat can have. Home tiles need a `.tile-col` layout in app.css for each number up to it. */
export const MAX_CHAT_CHARACTERS = 16;

/** Longest tagline that can be typed for a chat. */
export const MAX_CHAT_TAGLINE = 100;

/** Longest text, and most items, the New character form takes. */
export const CHARACTER_LIMITS = {
  name: 20,
  tagline: 50,
  description: 500,
  greeting: 4096,
  greetings: 5,
  tag: 20,
  tags: 5,
} as const;

/** Why a message can be reported. */
export const REPORT_REASONS = [
  'Harmful or unsafe',
  'Not how they should act',
  'Repeats itself',
  'Something else',
] as const;

/** Offered while searching for a tag. Any other word can be added too. */
export const CHARACTER_TAGS = [
  'Adventure', 'Anime', 'Comedy', 'Cyberpunk', 'Detective', 'Drama', 'Fantasy', 'Friend', 'Games',
  'Hero', 'Historical', 'Horror', 'Magic', 'Mentor', 'Monster', 'Mystery', 'Pirate', 'Rival',
  'Romance', 'Royalty', 'Sci-fi', 'Slice of life', 'Superhero', 'Supernatural', 'Thriller',
  'Vampire', 'Villain', 'Western',
];

export const SILHOUETTES: SilhouetteId[] = ['witch', 'knight', 'vampire', 'cowboy', 'elf', 'samurai', 'astronaut'];

export const GEM_PACKS: GemPack[] = [
  { id: 'pack-100', gems: 100, label: '100 gems', subtitle: 'Enough for a photo', price: '$4.99' },
  { id: 'pack-550', gems: 550, label: '550 gems', subtitle: 'Includes 50 bonus gems', price: '$19.99', popular: true },
  { id: 'pack-1200', gems: 1200, label: '1,200 gems', subtitle: 'Includes 200 bonus gems', price: '$39.99' },
];

export const LANGUAGES = ['English', 'Español', 'Français', 'Italiano', 'Deutsch', '日本語'] as const;

/** The page a visitor starts with. It can be renamed and removed like any other. */
export const FIRST_PAGE: HomePage = { id: 'home', name: 'Home' };

export function createInitialState(): AppState {
  return {
    gems: 84,
    characters: [],
    previousUploads: [],
    personas: [],
    tiles: [],
    pages: [FIRST_PAGE],
    chats: [],
    media: [],
    settings: { notifications: true, autoplayVideos: true, language: 'English' },
    silIndex: 0,
  };
}

/** `isFresh` is for greetings that were just changed: they start over with the first. */
export function getRestartMessagesForChat(
  chat: ChatThread,
  charactersById: Record<string, Character>,
  isFresh = false,
): { messages: ChatThread['messages']; preview: string } {
  const chars = chat.characterIds
    .map((id) => charactersById[id])
    .filter((c): c is Character => !!c);
  if (chars.length === 0) {
    return { messages: [], preview: 'Chat reset.' };
  }
  const stamp = Date.now();
  if (chat.greetings) {
    // Restarting moves on to the greeting after the one the chat had.
    const { greetings } = chat;
    const last = isFresh ? -1 : greetings.indexOf(chat.messages[0]?.text);
    const greeting = greetings[(last + 1) % greetings.length] ?? '';
    const opener = { id: `${chat.id}-r${stamp}-0`, role: 'character' as const, characterId: chars[0].id, text: greeting };
    return {
      messages: greeting ? [opener] : [],
      preview: greeting ? formatPreview(chars[0].name, greeting) : 'Chat reset.',
    };
  }
  const openers = chars.slice(0, 2).map((ch, idx) => {
    // Restarting moves on to the opening after the one the chat had.
    const openings = openingLines(ch, chat.scene, idx > 0);
    const last = chat.messages.find((m) => m.characterId === ch.id && m.text)?.text ?? '';
    return {
      id: `${chat.id}-r${stamp}-${idx}`,
      role: 'character' as const,
      characterId: ch.id,
      text: openings[(openings.indexOf(last) + 1) % openings.length],
    };
  });
  const last = openers.length - 1;
  return {
    messages: openers,
    preview: formatPreview(chars[last].name, openers[last].text),
  };
}

/**
 * Every way a character can open a chat, in the order chats go through them:
 * their saved greetings, or lines written for them when they have none or AI
 * greeting is on.
 */
export function openingLines(char: Character, scene: string, isSecondInGroup: boolean): string[] {
  if (!char.aiGreeting && char.greetings?.length) return char.greetings;
  const lines = isSecondInGroup
    ? [
        '*' + char.name + ' steps closer, catching the shift in the room with an easy half-smile.*\n\n"Looks like I arrived right on time. Are we starting without me?"',
        '*' + char.name + ' slips in beside you, reading the faces around the room.*\n\n"Go on, don\'t stop because of me. What did I miss?"',
        '*' + char.name + ' raises a hand from the doorway.*\n\n"I could hear you two from outside. Start again, slower."',
      ]
    : scene.trim()
      ? [
          '*' + char.name + ' takes in the quiet around you, glancing back with an amused spark.*\n\n"So this is where you wanted to meet. Tell me what happens next."',
          '*' + char.name + ' looks the place over, then settles in beside you.*\n\n"I had pictured it differently. Better, actually. What did you want to show me?"',
          '*' + char.name + ' is already there when you arrive, watching the way you came in.*\n\n"You found it. I was starting to wonder if you would."',
          '*' + char.name + ' turns at the sound of your steps.*\n\n"Good, it\'s you. We don\'t have long, so tell me everything."',
        ]
      : [
          '*' + char.name + ' looks over with a faint smile.*\n\n"Didn\'t expect to see you here. Pull up a chair."',
          '*' + char.name + ' glances up, plainly glad of the interruption.*\n\n"There you are. I was hoping someone would save me from my own thoughts."',
          '*' + char.name + ' waves you over before you can say a word.*\n\n"Perfect timing. I need a second opinion, and yours will do."',
          '*' + char.name + ' tilts their head, studying you for a moment.*\n\n"You look like you have a story to tell. I\'m listening."',
        ];
  // Without AI greeting a character keeps to one opening.
  return char.aiGreeting ? lines : lines.slice(0, 1);
}

/** Everything a character can answer a message with, in the order replies go through them. */
function repliesOf({ name }: Character, userMessage: string, isGroup: boolean): { lines: string[]; mediaKind?: 'photo' | 'video' } {
  const lower = userMessage.toLowerCase();
  if (/\b(video|clip|reel|film|record)\b/.test(lower)) {
    return {
      lines: [
        '"One take only." *' + name + ' lifts their chin with a quick grin.* "Say good morning back."',
        '"Are you recording? You\'re recording." *' + name + ' laughs and turns to face you anyway.*',
        '*' + name + ' smooths their hair with one hand.*\n\n"Fine. But you\'re showing nobody."',
      ],
      mediaKind: 'video',
    };
  }
  if (/\b(photo|pic|picture|selfie|snap|shot|image)\b/.test(lower)) {
    return {
      lines: [
        '"Hold still." *' + name + ' tilts toward the warm light.* "The light\'s perfect right now."',
        '*' + name + ' looks straight at you, not at the lens.*\n\n"There. That one\'s yours."',
        '"Just one?" *' + name + ' leans back, plainly enjoying this.* "You\'ll be asking for another."',
      ],
      mediaKind: 'photo',
    };
  }
  return {
    lines: isGroup
      ? [
          '*' + name + ' glances across the table before answering.*\n\n"Ask them." *A small sip.* "They\'re the one who started all of this."',
          '*' + name + ' raises an eyebrow, clearly enjoying the tension.*\n\n"If we\'re telling the whole story tonight, don\'t leave out the best part."',
          '*' + name + ' chuckles and leans against the railing.*\n\n"I\'m staying right here until both of you agree on what actually happened."',
          '*' + name + ' looks from one face to the next.*\n\n"So nobody\'s going to say it? Fine. I will."',
          '*' + name + ' holds up both hands.*\n\n"One at a time. I want to hear this properly."',
          '*' + name + ' leans over to you and lowers their voice.*\n\n"Don\'t look now, but they\'re all waiting to see what you do."',
          '*' + name + ' shakes their head, smiling at the floor.*\n\n"I leave you alone for five minutes, and this is what I come back to."',
        ]
      : [
          '*' + name + ' sets their glass down and studies you for a quiet second.*\n\n"You always know the exact question to ask. Sit down and I\'ll tell you the real version."',
          '*' + name + ' laughs softly under their breath, looking back toward the view.*\n\n"I thought you\'d forgotten about that. Apparently not."',
          '*' + name + ' leans in just enough for their voice to drop.*\n\n"Careful what you wish for. Once we start talking about this, we\'re not leaving early."',
          '*' + name + ' pauses, tracing the rim of the cup.*\n\n"Honestly? I was hoping you\'d say that. Your turn next."',
          '*' + name + ' goes still for a moment, then nods slowly.*\n\n"All right. But you don\'t get to be surprised by the answer."',
          '*' + name + ' tries to keep a straight face and fails.*\n\n"Say that again. Slower. I want to remember it right."',
          '*' + name + ' looks away first, which almost never happens.*\n\n"You make that sound so simple. Maybe it is."',
          '*' + name + ' takes a step closer, hands in their pockets.*\n\n"I had a whole answer ready. Then you looked at me like that."',
          '*' + name + ' turns it over in their mind before speaking.*\n\n"There are two ways to answer that. Which one do you want: the polite one or the true one?"',
        ],
  };
}

/** The line at `start`, or the next one that is not in use yet. */
function freshLine(lines: string[], start: number, used: (string | undefined)[]): string {
  const inTurn = lines.map((_, i) => lines[(start + i) % lines.length]);
  return inTurn.find((line) => !used.includes(line)) ?? inTurn[0];
}

export function generateReply(
  char: Character,
  userMessage: string,
  turnIndex: number,
  isGroup: boolean,
  said: ChatMessage[],
): { text: string; mediaKind?: 'photo' | 'video' } {
  const { lines, mediaKind } = repliesOf(char, userMessage, isGroup);
  // What was asked for by name keeps to its first line, as long as that is new.
  const start = mediaKind ? 0 : turnIndex;
  return { text: freshLine(lines, start, said.map((m) => m.text)), mediaKind };
}

/** Something else a character can say in place of one of their messages: another opening, or another reply to what was asked. */
export function anotherLine(chat: ChatThread, message: ChatMessage, char: Character): string {
  const at = chat.messages.findIndex((m) => m.id === message.id);
  const asked = chat.messages.slice(0, at).filter((m) => m.role === 'user').at(-1);
  const written = asked
    ? repliesOf(char, asked.text ?? '', chat.characterIds.length > 1).lines
    : openingLines({ ...char, greetings: undefined, aiGreeting: true }, chat.scene, at > 0);
  // The greetings that were typed for this chat come round too, and so do the character's own.
  const own = asked ? [] : [...((at === 0 && chat.greetings) || []), ...(char.greetings ?? [])];
  const lines = [...new Set([...own, ...written])];
  const others = chat.messages.filter((m) => m.id !== message.id).map((m) => m.text);
  return freshLine(lines, lines.indexOf(message.text ?? '') + 1, [message.text, ...others]);
}
