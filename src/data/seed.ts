import type { AppState, Character, ChatThread, GemPack, SilhouetteId } from '../types';

export const COST = { create: 25, photo: 37, video: 150, style: 25, generate: 25 } as const;

export const SILHOUETTES: SilhouetteId[] = ['witch', 'knight', 'vampire', 'cowboy', 'elf', 'samurai', 'astronaut'];

export const GEM_PACKS: GemPack[] = [
  { id: 'pack-100', gems: 100, label: '100 gems', subtitle: 'Enough for a photo', price: '$4.99' },
  { id: 'pack-550', gems: 550, label: '550 gems', subtitle: 'Includes 50 bonus gems', price: '$19.99', popular: true },
  { id: 'pack-1200', gems: 1200, label: '1,200 gems', subtitle: 'Includes 200 bonus gems', price: '$39.99' },
];

export const LANGUAGES = ['English', 'Español', 'Français', 'Italiano', 'Deutsch', '日本語'] as const;

export function createInitialState(): AppState {
  return {
    gems: 84,
    characters: [],
    previousUploads: [],
    tiles: [],
    chats: [],
    media: [],
    settings: { notifications: true, autoplayVideos: true, language: 'English' },
    silIndex: 0,
  };
}

export function getRestartMessagesForChat(
  chat: ChatThread,
  charactersById: Record<string, Character>,
): { messages: ChatThread['messages']; preview: string } {
  const chars = chat.characterIds
    .map((id) => charactersById[id])
    .filter((c): c is Character => !!c);
  if (chars.length === 0) {
    return { messages: [], preview: 'Chat restarted.' };
  }
  const stamp = Date.now();
  const openers = chars.slice(0, 2).map((ch, idx) => ({
    id: `${chat.id}-r${stamp}-${idx}`,
    role: 'character' as const,
    characterId: ch.id,
    text: generateOpeningLine(ch, chat.scene, idx > 0),
  }));
  const firstText = openers[0].text.replace(/\*[^*]+\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 64);
  return {
    messages: openers,
    preview: `${chars[0].name}: ${firstText}`,
  };
}

export function generateOpeningLine(char: Character, scene: string, isSecondInGroup: boolean): string {
  const cleanScene = scene.trim();
  if (isSecondInGroup) {
    return '*' + char.name + ' steps closer, catching the shift in the room with an easy half-smile.*\n\n"Looks like I arrived right on time. Are we starting without me?"';
  }
  if (cleanScene) {
    return '*' + char.name + ' takes in the quiet around you, glancing back with an amused spark.*\n\n"So this is where you wanted to meet. Tell me what happens next."';
  }
  return '*' + char.name + ' looks over with a faint smile.*\n\n"Didn\'t expect to see you here. Pull up a chair."';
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
