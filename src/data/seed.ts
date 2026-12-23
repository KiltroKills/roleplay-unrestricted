import type { AppState, Character, ChatThread, GemPack, HomePage, SilhouetteId } from '../types';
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
    return { messages: [], preview: 'Chat restarted.' };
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
      preview: greeting ? formatPreview(chars[0].name, greeting) : 'Chat restarted.',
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

export function generateReply(char: Character, userMessage: string, turnIndex: number, isGroup: boolean): { text: string; mediaKind?: 'photo' | 'video' } {
  const lower = userMessage.toLowerCase();
  if (/\b(video|clip|reel|film|record)\b/.test(lower)) {
    return { text: '"One take only." *' + char.name + ' lifts their chin with a quick grin.* "Say good morning back."', mediaKind: 'video' };
  }
  if (/\b(photo|pic|picture|selfie|snap|shot|image)\b/.test(lower)) {
    return { text: '"Hold still." *' + char.name + ' tilts toward the warm light.* "The light\'s perfect right now."', mediaKind: 'photo' };
  }
  const soloReplies = [
    '*' + char.name + ' sets their glass down and studies you for a quiet second.*\n\n"You always know the exact question to ask. Sit down and I\'ll tell you the real version."',
    '*' + char.name + ' laughs softly under their breath, looking back toward the view.*\n\n"I thought you\'d forgotten about that. Apparently not."',
    '*' + char.name + ' leans in just enough for their voice to drop.*\n\n"Careful what you wish for. Once we start talking about this, we\'re not leaving early."',
    '*' + char.name + ' pauses, tracing the rim of the cup.*\n\n"Honestly? I was hoping you\'d say that. Your turn next."',
  ];
  const groupReplies = [
    '*' + char.name + ' glances across the table before answering.*\n\n"Ask them." *A small sip.* "They\'re the one who started all of this."',
    '*' + char.name + ' raises an eyebrow, clearly enjoying the tension.*\n\n"If we\'re telling the whole story tonight, don\'t leave out the best part."',
    '*' + char.name + ' chuckles and leans against the railing.*\n\n"I\'m staying right here until both of you agree on what actually happened."',
  ];
  const pool = isGroup ? groupReplies : soloReplies;
  return { text: pool[turnIndex % pool.length] };
}
