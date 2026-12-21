import { ASSETS } from './assets';
import type { AppState, Character, ChatThread, GemPack, HomeTile, MediaItem, SilhouetteId } from '../types';
import { formatTileLabel } from '../lib/format';

export const COST = { create: 25, photo: 37, video: 150 } as const;

export const SILHOUETTES: SilhouetteId[] = ['witch', 'knight', 'vampire', 'cowboy', 'elf', 'samurai', 'astronaut'];

export const GEM_PACKS: GemPack[] = [
  { id: 'pack-100', gems: 100, label: '100 gems', subtitle: 'Enough for a photo', price: '$4.99' },
  { id: 'pack-550', gems: 550, label: '550 gems', subtitle: 'Includes 50 bonus gems', price: '$19.99', popular: true },
  { id: 'pack-1200', gems: 1200, label: '1,200 gems', subtitle: 'Includes 200 bonus gems', price: '$39.99' },
];

export const LANGUAGES = ['English', 'Español', 'Français', 'Italiano', 'Deutsch', '日本語'] as const;

export const PERSONA_MILA = "Warm, teasing and a little guarded. Says what she means, then laughs it off. Grew up above her family's café in Positano and still knows every regular by name. Fiercely loyal to her friends, slow to trust anyone new, and allergic to small talk. Hides a soft heart behind quick jokes. Loves late-night swims, old film cameras and arguing about books she pretends she hasn't read. Never forgave Dante for leaving that summer, but has never stopped wondering why. Goes quiet when she's hurt and loud when she's happy.";

export const PERSONA_DANTE = "Calm, wry and hard to read until the mask slips. Left Positano ten summers ago without saying goodbye and has carried the letter he never mailed ever since. Dry humor, steady voice, notices every small detail in a room.";

export const DEFAULT_SCENE = "Summer party at a cliffside villa in Positano. Mila and Dante meet again on the terrace, ten years after the summer that ended them.";

const ROSTER_SPEC: { id: string; name: string; photo: string; face: string; persona: string }[] = [
  { id: 'luca', name: 'Luca', photo: ASSETS.t00, face: ASSETS.t00, persona: 'Quiet harbor regular who fixes wooden boats and never rushes a conversation.' },
  { id: 'sienna', name: 'Sienna', photo: ASSETS.t01, face: ASSETS.t01, persona: 'Sunlit, impulsive, always the first to suggest staying one more night.' },
  { id: 'mateo', name: 'Mateo', photo: ASSETS.t02, face: ASSETS.t02, persona: 'Warm laugh, restless energy, keeps a late-night playlist for every drive.' },
  { id: 'valentina', name: 'Valentina', photo: ASSETS.t03, face: ASSETS.t03, persona: 'Sharp wit and effortless poise; knows everyone at the table before they introduce themselves.' },
  { id: 'rafael', name: 'Rafael', photo: ASSETS.t04, face: ASSETS.t04, persona: 'Thoughtful and dryly funny, speaks softly and means every word.' },
  { id: 'scarlett', name: 'Scarlett', photo: ASSETS.t05, face: ASSETS.t05, persona: 'Bold, magnetic, thrives in crowded rooms and quiet rooftop corners alike.' },
  { id: 'kai', name: 'Kai', photo: ASSETS.t06, face: ASSETS.t06, persona: 'Easygoing competitive streak, always up for a wager and a late walk home.' },
  { id: 'isabela', name: 'Isabela', photo: ASSETS.t07, face: ASSETS.t07, persona: 'Observant storyteller who remembers the exact song playing during every memory.' },
  { id: 'dominic', name: 'Dominic', photo: ASSETS.t08, face: ASSETS.t08, persona: 'Measured, skeptical at first, unexpectedly generous once he decides you are in.' },
  { id: 'chloe', name: 'Chloe', photo: ASSETS.t09, face: ASSETS.t09, persona: 'Quick with a dare and quicker with a comeback, hates sitting still.' },
  { id: 'julian', name: 'Julian', photo: ASSETS.t10, face: ASSETS.t10, persona: 'Late-night architect who sketches strangers on napkins and forgets the time.' },
];

export const ALL_PRESET_CHARACTERS: Record<string, Character> = {
  mila: { id: 'mila', name: 'Mila', photo: ASSETS.mila, face: ASSETS.milaFace, persona: PERSONA_MILA, isUserCreated: true },
  dante: { id: 'dante', name: 'Dante', photo: ASSETS.dante, face: ASSETS.danteFace, persona: PERSONA_DANTE, isUserCreated: true },
  ...Object.fromEntries(ROSTER_SPEC.map((c) => [c.id, c])),
};

const HOME_GROUPS: { indices: number[]; tileId: string; chatId: string }[] = [
  { indices: [0], tileId: 'tl-Luca', chatId: 'chat-luca' },
  { indices: [1, 4], tileId: 'tl-g1', chatId: 'chat-sienna-rafael' },
  { indices: [2], tileId: 'tl-Mateo', chatId: 'chat-mateo' },
  { indices: [3, 8, 10, 7], tileId: 'tl-g3', chatId: 'chat-valentina-group' },
  { indices: [5], tileId: 'tl-Scarlett', chatId: 'chat-scarlett' },
  { indices: [6, 9, 0], tileId: 'tl-g5', chatId: 'chat-kai-group' },
  { indices: [4], tileId: 'tl-Rafael', chatId: 'chat-rafael' },
  { indices: [7], tileId: 'tl-Isabela', chatId: 'chat-isabela' },
  { indices: [8], tileId: 'tl-Dominic', chatId: 'chat-dominic' },
  { indices: [9], tileId: 'tl-Chloe', chatId: 'chat-chloe' },
  { indices: [10], tileId: 'tl-Julian', chatId: 'chat-julian' },
];

function buildInitialTiles(): HomeTile[] {
  return HOME_GROUPS.map(({ indices, tileId, chatId }) => {
    const members = indices.map((idx) => ROSTER_SPEC[idx]);
    const names = members.map((m) => m.name);
    const isGroup = members.length > 1;
    return {
      id: tileId,
      chatId,
      characterIds: members.map((m) => m.id),
      photos: members.map((m) => m.photo),
      label: formatTileLabel(names),
      isGroup,
      groupCount: isGroup ? members.length : undefined,
      searchNames: names.join(' '),
    };
  });
}

function buildInitialChats(): ChatThread[] {
  return [
    {
      id: 'c2',
      title: 'Morning espresso',
      isNameTitle: false,
      characterIds: ['mila'],
      avatars: [ASSETS.milaFace],
      scene: "The next morning on Mila's balcony. Just the two of you.",
      preview: 'Mila: Sent a video',
      timestamp: 'Now',
      section: 'today',
      messages: [
        { id: 'c2-m1', role: 'character', characterId: 'mila', text: "*Mila steps onto the balcony with two espressos, hair still messy from sleep.*\n\n\"You're up early. Couldn't sleep either?\"" },
        { id: 'c2-m2', role: 'user', text: 'Not after last night. Coffee, just the two of us?' },
        { id: 'c2-m3', role: 'character', characterId: 'mila', text: "\"Just us. Dante's asleep on the couch.\" *She hands you a cup and leans in.* \"So... what did the note say?\"" },
        { id: 'c2-m4', role: 'user', text: 'Send me a photo of you on the balcony with your coffee' },
        { id: 'c2-m5', role: 'character', characterId: 'mila', text: "\"Hold still.\" *She tilts her face toward the sun.* \"The light's perfect right now.\"" },
        { id: 'c2-m6', role: 'character', characterId: 'mila', media: { id: 'med-balcony', kind: 'photo', src: ASSETS.balcony, alt: 'Mila on a sunny balcony holding an espresso', status: 'done', cost: COST.photo } },
        { id: 'c2-m7', role: 'user', text: 'Now send me a quick video of your morning' },
        { id: 'c2-m8', role: 'character', characterId: 'mila', text: "\"One take only.\" *She lifts her cup with a grin.* \"Say good morning back.\"" },
        { id: 'c2-m9', role: 'character', characterId: 'mila', media: { id: 'med-clip', kind: 'video', src: ASSETS.clip, poster: ASSETS.balcony, alt: 'Video from Mila on the balcony', status: 'done', cost: COST.video, duration: '0:06' } },
      ],
    },
    {
      id: 'c1',
      title: 'Terrace reunion',
      isNameTitle: false,
      characterIds: ['mila', 'dante'],
      avatars: [ASSETS.milaFace, ASSETS.danteFace],
      scene: DEFAULT_SCENE,
      preview: "Mila: He's the one who left.",
      timestamp: '9m',
      section: 'today',
      messages: [
        { id: 'c1-m1', role: 'character', characterId: 'mila', text: "*Mila leans on the stone railing, wine glass in hand, and doesn't turn around.*\n\n\"Ten years, and you still show up uninvited.\"" },
        { id: 'c1-m2', role: 'character', characterId: 'dante', text: "*Dante slides his hands into his pockets, a slow grin spreading.*\n\n\"You still leave the gate open. I took that as an invitation.\"" },
        { id: 'c1-m3', role: 'user', text: "I walk over with two glasses. So who's going to explain that summer?" },
        { id: 'c1-m4', role: 'character', characterId: 'mila', text: "*She takes a glass without looking at him.*\n\n\"Ask him.\" *A small sip.* \"He's the one who left.\"" },
      ],
    },
    {
      id: 'chat-sienna-rafael',
      title: '"Sienna" & "Rafael"',
      isNameTitle: true,
      characterIds: ['sienna', 'rafael'],
      avatars: [ASSETS.t01, ASSETS.t04],
      scene: 'Late evening on the coastal train platform after the last ferry leaves.',
      preview: 'Rafael: Then stay one more night.',
      timestamp: '1h',
      unread: 2,
      section: 'earlier',
      homeTileId: 'tl-g1',
      messages: [
        { id: 'sr-m1', role: 'character', characterId: 'sienna', text: "*Sienna checks the departure board and drops her bag onto the bench.*\n\n\"Missed it by four minutes. Tell me you're not secretly relieved.\"" },
        { id: 'sr-m2', role: 'character', characterId: 'rafael', text: "*Rafael glances out toward the dark water, half smiling.*\n\n\"Then stay one more night.\"" },
      ],
    },
    {
      id: 'chat-valentina-group',
      title: '"Valentina", "Dominic" +2',
      isNameTitle: true,
      characterIds: ['valentina', 'dominic', 'julian', 'isabela'],
      avatars: [ASSETS.t03, ASSETS.t08],
      scene: 'A rainstorm traps four friends inside a candlelit mountain cabin.',
      preview: 'Dominic: Who brought the cards?',
      timestamp: '3h',
      section: 'earlier',
      homeTileId: 'tl-g3',
      messages: [
        { id: 'vg-m1', role: 'character', characterId: 'valentina', text: "*Valentina sets a second lantern on the long wooden table as thunder rolls outside.*\n\n\"The road is washed out until morning. We may as well get comfortable.\"" },
        { id: 'vg-m2', role: 'character', characterId: 'dominic', text: "*Dominic leans back in his chair and scans the room.*\n\n\"Who brought the cards?\"" },
      ],
    },
    {
      id: 'chat-luca',
      title: '"Luca"',
      isNameTitle: true,
      characterIds: ['luca'],
      avatars: [ASSETS.t00],
      scene: 'Golden hour down by the quiet stone pier.',
      preview: 'See you at the harbor.',
      timestamp: 'Yesterday',
      section: 'earlier',
      homeTileId: 'tl-Luca',
      messages: [
        { id: 'lu-m1', role: 'character', characterId: 'luca', text: "*Luca wipes sawdust from his hands and ties off the line along the pier.*\n\n\"Engine finally turned over on the first try. See you at the harbor.\"" },
      ],
    },
    {
      id: 'chat-kai-group',
      title: '"Kai", "Chloe" +1',
      isNameTitle: true,
      characterIds: ['kai', 'chloe', 'luca'],
      avatars: [ASSETS.t06, ASSETS.t09],
      scene: 'Midnight rooftop above the old quarter after the festival closes.',
      preview: 'Chloe: You started this.',
      timestamp: 'Mon',
      unread: 1,
      section: 'earlier',
      homeTileId: 'tl-g5',
      messages: [
        { id: 'kc-m1', role: 'character', characterId: 'kai', text: "*Kai balances on the low ledge, tossing a coin from hand to hand.*\n\n\"Heads we go back down. Tails we wait for sunrise.\"" },
        { id: 'kc-m2', role: 'character', characterId: 'chloe', text: "*Chloe catches the coin mid-air.*\n\n\"You started this.\"" },
      ],
    },
    {
      id: 'chat-scarlett',
      title: '"Scarlett"',
      isNameTitle: true,
      characterIds: ['scarlett'],
      avatars: [ASSETS.t05],
      scene: 'Backstage before the gallery opening begins.',
      preview: 'Bring the red one.',
      timestamp: 'Sun',
      section: 'earlier',
      homeTileId: 'tl-Scarlett',
      messages: [
        { id: 'sc-m1', role: 'character', characterId: 'scarlett', text: "*Scarlett adjusts her cuff by the tall mirror and catches your reflection.*\n\n\"Doors open in twenty. Bring the red one.\"" },
      ],
    },
    {
      id: 'chat-mateo',
      title: '"Mateo"',
      isNameTitle: true,
      characterIds: ['mateo'],
      avatars: [ASSETS.t02],
      scene: 'Open convertible parked along the coast road at dusk.',
      preview: 'Mateo: Pick the first song.',
      timestamp: 'Sun',
      section: 'tile-only',
      homeTileId: 'tl-Mateo',
      messages: [
        { id: 'ma-m1', role: 'character', characterId: 'mateo', text: "*Mateo leans an arm over the steering wheel and hands you the aux cable.*\n\n\"No highway tonight. Pick the first song.\"" },
      ],
    },
    {
      id: 'chat-rafael',
      title: '"Rafael"',
      isNameTitle: true,
      characterIds: ['rafael'],
      avatars: [ASSETS.t04],
      scene: 'Quiet courtyard café just before closing time.',
      preview: 'Rafael: You always sit by the window.',
      timestamp: 'Sat',
      section: 'tile-only',
      homeTileId: 'tl-Rafael',
      messages: [
        { id: 'ra-m1', role: 'character', characterId: 'rafael', text: "*Rafael pulls out the opposite chair before you even ask.*\n\n\"You always sit by the window.\"" },
      ],
    },
    {
      id: 'chat-isabela',
      title: '"Isabela"',
      isNameTitle: true,
      characterIds: ['isabela'],
      avatars: [ASSETS.t07],
      scene: 'Warm afternoon beside the cove.',
      preview: 'Isabela: Wait until you hear what happened.',
      timestamp: 'Fri',
      section: 'tile-only',
      homeTileId: 'tl-Isabela',
      messages: [
        { id: 'is-m1', role: 'character', characterId: 'isabela', text: "*Isabela shades her eyes against the salt glare and grins.*\n\n\"You're finally here. Wait until you hear what happened.\"" },
      ],
    },
    {
      id: 'chat-dominic',
      title: '"Dominic"',
      isNameTitle: true,
      characterIds: ['dominic'],
      avatars: [ASSETS.t08],
      scene: 'Quiet hotel lobby bar past midnight.',
      preview: 'Dominic: Thought I recognized you.',
      timestamp: 'Thu',
      section: 'tile-only',
      homeTileId: 'tl-Dominic',
      messages: [
        { id: 'do-m1', role: 'character', characterId: 'dominic', text: "*Dominic sets his glass down and studies you for a beat.*\n\n\"Thought I recognized you.\"" },
      ],
    },
    {
      id: 'chat-chloe',
      title: '"Chloe"',
      isNameTitle: true,
      characterIds: ['chloe'],
      avatars: [ASSETS.t09],
      scene: 'Sun-drenched terrace overlooking the plaza.',
      preview: 'Chloe: Tell me you brought sunglasses.',
      timestamp: 'Wed',
      section: 'tile-only',
      homeTileId: 'tl-Chloe',
      messages: [
        { id: 'ch-m1', role: 'character', characterId: 'chloe', text: "*Chloe tips her chair back into the sun.*\n\n\"Tell me you brought sunglasses. We're not heading inside for hours.\"" },
      ],
    },
    {
      id: 'chat-julian',
      title: '"Julian"',
      isNameTitle: true,
      characterIds: ['julian'],
      avatars: [ASSETS.t10],
      scene: 'Corner booth of an all-night diner with blueprints spread across the table.',
      preview: 'Julian: Coffee is still warm.',
      timestamp: 'Tue',
      section: 'tile-only',
      homeTileId: 'tl-Julian',
      messages: [
        { id: 'ju-m1', role: 'character', characterId: 'julian', text: "*Julian slides a folded sketch aside to make space for your cup.*\n\n\"Coffee is still warm. Tell me what you actually think.\"" },
      ],
    },
  ];
}

const INITIAL_MEDIA: MediaItem[] = [
  { id: 'med-balcony', kind: 'photo', src: ASSETS.balcony, thumb: ASSETS.balcony, alt: 'Mila on the balcony', characterName: 'Mila' },
  { id: 'med-clip', kind: 'video', src: ASSETS.clip, thumb: ASSETS.vthumb, alt: 'Video from Mila', duration: '0:06', characterName: 'Mila' },
];

export function createInitialState(): AppState {
  return {
    gems: 84,
    characters: [ALL_PRESET_CHARACTERS.mila, ALL_PRESET_CHARACTERS.dante],
    previousUploads: [
      ALL_PRESET_CHARACTERS.luca,
      ALL_PRESET_CHARACTERS.dante,
      ALL_PRESET_CHARACTERS.sienna,
      ALL_PRESET_CHARACTERS.mateo,
      ALL_PRESET_CHARACTERS.valentina,
      ALL_PRESET_CHARACTERS.rafael,
      ALL_PRESET_CHARACTERS.scarlett,
      ALL_PRESET_CHARACTERS.kai,
    ],
    tiles: buildInitialTiles(),
    chats: buildInitialChats(),
    media: INITIAL_MEDIA,
    settings: { notifications: true, autoplayVideos: true, language: 'English' },
    silIndex: 0,
  };
}

export function generateOpeningLine(char: Character, scene: string, isSecondInGroup: boolean): string {
  const cleanScene = scene.trim();
  if (char.id === 'mila' && cleanScene.toLowerCase().includes('positano')) {
    return "*Mila leans on the stone railing, wine glass in hand, and doesn't turn around.*\n\n\"Ten years, and you still show up uninvited.\"";
  }
  if (char.id === 'dante' && cleanScene.toLowerCase().includes('positano')) {
    return "*Dante slides his hands into his pockets, a slow grin spreading.*\n\n\"You still leave the gate open. I took that as an invitation.\"";
  }
  if (char.id === 'mila' && cleanScene.toLowerCase().includes('morning')) {
    return "*Mila steps onto the balcony with two espressos, hair still messy from sleep.*\n\n\"You're up early. Couldn't sleep either?\"";
  }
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
