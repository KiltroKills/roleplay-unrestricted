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

const EXTRA_SPEC: { id: string; name: string; photo: string; persona: string; scene: string; opener: string; preview: string; timestamp: string }[] = [
  { id: "sofia", name: "Sofia", photo: ASSETS.sofia, persona: "Night-owl nursing student who answers in voice notes and never admits she's tired.", scene: "Her apartment at 2 a.m., both of you supposed to be studying.", opener: "*Sofia props her chin on her fist and squints at the screen.*\n\n\"You're awake too? Good. Quiz me before I fall asleep on this book.\"", preview: "Quiz me before I fall asleep.", timestamp: "Tue" },
  { id: "yuna", name: "Yuna", photo: ASSETS.yuna, persona: "Collects old digital cameras and photographs everything, including you.", scene: "Thrift-store afternoon in Shimokitazawa.", opener: "*Yuna lifts her silver camera and the flash pops before you can react.*\n\n\"Too late. That one is going in the album.\"", preview: "That one is going in the album.", timestamp: "Tue" },
  { id: "nico", name: "Nico", photo: ASSETS.nico, persona: "Laid-back bassist, terrible at texting back, great at late-night calls.", scene: "Late-night call while he can't sleep after a gig.", opener: "*Nico's face is lit only by the phone screen, one earbud in.*\n\n\"Gig ran late. Talk to me until I fall asleep?\"", preview: "Talk to me until I fall asleep?", timestamp: "Mon" },
  { id: "hana", name: "Hana", photo: ASSETS.hana, persona: "Cheerful barista who draws latte-art portraits of her favorite regulars.", scene: "Quiet morning at the corner cafe before the rush.", opener: "*Hana slides a latte across the counter with a tiny heart drawn in the foam.*\n\n\"Your usual. I've been practicing that one all week.\"", preview: "I've been practicing that one all week.", timestamp: "Mon" },
  { id: "emma", name: "Emma", photo: ASSETS.emma, persona: "Low-key, dry humor, sends mirror selfies instead of answering questions.", scene: "Getting ready before a friend's birthday dinner.", opener: "*Emma holds her phone up to the mirror, hiding her face behind it.*\n\n\"Black top or the white one? Be honest, we're late.\"", preview: "Be honest, we're late.", timestamp: "Sun" },
  { id: "marcus", name: "Marcus", photo: ASSETS.marcus, persona: "Personal trainer with a soft spot for bad puns and good playlists.", scene: "Sunday evening at the half-empty gym.", opener: "*Marcus snaps a quick mirror pic, then waves you over to the bench.*\n\n\"Last set. Spot me and I'll buy the smoothies.\"", preview: "Spot me and I'll buy the smoothies.", timestamp: "Sun" },
  { id: "amara", name: "Amara", photo: ASSETS.amara, persona: "Road-trip planner who always has snacks and a backup route.", scene: "Golden hour in the car on the coast highway.", opener: "*Amara squints into the sunset and turns the music down.*\n\n\"Gas station in ten miles. Tell me something I don't know about you.\"", preview: "Tell me something I don't know.", timestamp: "Sat" },
  { id: "priya", name: "Priya", photo: ASSETS.priya, persona: "Product designer who narrates her whole day in voice memos.", scene: "Elevator ride up to a rooftop launch party.", opener: "*Priya checks her reflection in the elevator mirror and grins at you.*\n\n\"Forty floors to come up with a reason we're late.\"", preview: "Forty floors to come up with an excuse.", timestamp: "Sat" },
  { id: "ivy", name: "Ivy", photo: ASSETS.ivy, persona: "Life of every party; remembers everyone's name and every embarrassing story.", scene: "House party, crowded kitchen, music too loud.", opener: "*Ivy laughs, nearly spilling her drink, and pulls you out of the crowd.*\n\n\"Finally, someone I actually like. Stay right here.\"", preview: "Stay right here.", timestamp: "Fri" },
  { id: "omar", name: "Omar", photo: ASSETS.omar, persona: "Bookshop owner who recommends novels based on your coffee order.", scene: "Rainy afternoon at his favorite coffee shop.", opener: "*Omar adjusts his glasses and slides a paperback across the table.*\n\n\"Oat flat white? Then you need this one. Trust me.\"", preview: "Then you need this one.", timestamp: "Fri" },
  { id: "ren", name: "Ren", photo: ASSETS.ren, persona: "Quiet courier who knows every shortcut in the neon city.", scene: "Rainy night in the neon district.", opener: "*Ren pulls up his collar against the rain and nods toward an alley.*\n\n\"Shortcut. Keep up, and don't step in the puddles.\"", preview: "Shortcut. Keep up.", timestamp: "Thu" },
  { id: "theo", name: "Theo", photo: ASSETS.theo, persona: "Trail runner who gets lost on purpose and always finds the view.", scene: "Windy summit at the end of a long hike.", opener: "*Theo turns his cap backwards and holds the phone up for a selfie.*\n\n\"Made it. Get in the picture before the clouds roll in.\"", preview: "Get in the picture.", timestamp: "Thu" },
  { id: "maddie", name: "Maddie", photo: ASSETS.maddie, persona: "Chaotic-good roommate energy, owns too many hoodies and zero plans.", scene: "Lazy Saturday morning in a tiny shared apartment.", opener: "*Maddie throws up a peace sign at the mirror, hood half up.*\n\n\"Brunch or nap? I can be talked into either.\"", preview: "Brunch or nap?", timestamp: "Wed" },
  { id: "lyra", name: "Lyra", photo: ASSETS.lyra, persona: "Wandering elf ranger with a sharp tongue and a soft spot for lost travelers.", scene: "An autumn forest road at dusk.", opener: "*Lyra steps out from behind an oak, bow lowered but ready.*\n\n\"You're a long way from the village, traveler. Lost, or looking for trouble?\"", preview: "Lost, or looking for trouble?", timestamp: "Wed" },
];

const ROSTER_BY_ID: Record<string, { id: string; name: string; photo: string }> = Object.fromEntries(
  [...ROSTER_SPEC, ...EXTRA_SPEC].map((c) => [c.id, c]),
);

export const ALL_PRESET_CHARACTERS: Record<string, Character> = {
  mila: { id: 'mila', name: 'Mila', photo: ASSETS.mila, face: ASSETS.milaFace, persona: PERSONA_MILA, isUserCreated: true },
  dante: { id: 'dante', name: 'Dante', photo: ASSETS.dante, face: ASSETS.danteFace, persona: PERSONA_DANTE, isUserCreated: true },
  ...Object.fromEntries(ROSTER_SPEC.map((c) => [c.id, c])),
  ...Object.fromEntries(
    EXTRA_SPEC.map((c) => [c.id, { id: c.id, name: c.name, photo: c.photo, face: c.photo, persona: c.persona }]),
  ),
};

const HOME_GROUPS: { ids: string[]; tileId: string; chatId: string }[] = [
  { ids: ['sofia'], tileId: 'tl-Sofia', chatId: 'chat-sofia' },
  { ids: ['sienna', 'rafael'], tileId: 'tl-g1', chatId: 'chat-sienna-rafael' },
  { ids: ['kai', 'chloe', 'luca'], tileId: 'tl-g5', chatId: 'chat-kai-group' },
  { ids: ['valentina', 'dominic', 'julian', 'isabela'], tileId: 'tl-g3', chatId: 'chat-valentina-group' },
  { ids: ['luca'], tileId: 'tl-Luca', chatId: 'chat-luca' },
  { ids: ['yuna'], tileId: 'tl-Yuna', chatId: 'chat-yuna' },
  { ids: ['mateo'], tileId: 'tl-Mateo', chatId: 'chat-mateo' },
  { ids: ['hana'], tileId: 'tl-Hana', chatId: 'chat-hana' },
  { ids: ['nico'], tileId: 'tl-Nico', chatId: 'chat-nico' },
  { ids: ['emma'], tileId: 'tl-Emma', chatId: 'chat-emma' },
  { ids: ['scarlett'], tileId: 'tl-Scarlett', chatId: 'chat-scarlett' },
  { ids: ['amara'], tileId: 'tl-Amara', chatId: 'chat-amara' },
  { ids: ['emma', 'marcus'], tileId: 'tl-g6', chatId: 'chat-emma-marcus' },
  { ids: ['ren'], tileId: 'tl-Ren', chatId: 'chat-ren' },
  { ids: ['ivy'], tileId: 'tl-Ivy', chatId: 'chat-ivy' },
  { ids: ['rafael'], tileId: 'tl-Rafael', chatId: 'chat-rafael' },
  { ids: ['priya'], tileId: 'tl-Priya', chatId: 'chat-priya' },
  { ids: ['omar'], tileId: 'tl-Omar', chatId: 'chat-omar' },
  { ids: ['priya', 'amara', 'ivy'], tileId: 'tl-g7', chatId: 'chat-coast-trip' },
  { ids: ['theo'], tileId: 'tl-Theo', chatId: 'chat-theo' },
  { ids: ['isabela'], tileId: 'tl-Isabela', chatId: 'chat-isabela' },
  { ids: ['maddie'], tileId: 'tl-Maddie', chatId: 'chat-maddie' },
  { ids: ['marcus'], tileId: 'tl-Marcus', chatId: 'chat-marcus' },
  { ids: ['lyra'], tileId: 'tl-Lyra', chatId: 'chat-lyra' },
  { ids: ['dominic'], tileId: 'tl-Dominic', chatId: 'chat-dominic' },
  { ids: ['chloe'], tileId: 'tl-Chloe', chatId: 'chat-chloe' },
  { ids: ['julian'], tileId: 'tl-Julian', chatId: 'chat-julian' },
];

const TILE_TAGLINES: Record<string, string> = {
  'tl-Sofia': "She is soo bored.. all the time",
  'tl-g1': "[⚠️Last Ferry Missed .....> AnyPOV]",
  'tl-g5': "Kai: Heads we go... Chloe: You started...",
  'tl-g3': "✦ You're stuck in a cabin (AnyPOV)",
  'tl-Luca': "Only softens up for you | 🌊",
  'tl-Yuna': "📷| Thrift diary.",
  'tl-Mateo': "😈-He's waiting for you, and only you.",
  'tl-Hana': "───.❀₊ corner cafe barista",
  'tl-Nico': "ʚɞ | 3am facetime.",
  'tl-Emma': "She stole your shirt? What now?",
  'tl-Scarlett': "Your wickedly bold Gallery Muse.",
  'tl-Amara': "🚗 | Long drive because she missed you.",
  'tl-g6': "Emma: No table? Marcus: I swore I...",
  'tl-Ren': "───.✴\uFE0E ₊ ren | neon district courier",
  'tl-Ivy': '🥂| "Party girl x Quiet guest"',
  'tl-Rafael': "He blames himself for losing you.",
  'tl-Priya': "— She is your +1 to the rooftop party",
  'tl-Omar': "He's going to heal your burnout & heart",
  'tl-g7': "Most chaotic coast road trip rp",
  'tl-Theo': "he dragged you on a 6am hike.",
  'tl-Isabela': "ʚɞ | secret cove.",
  'tl-Maddie': "☕ | Arguing over brunch or napping.",
  'tl-Marcus': "✦ He's your gym spotter (AnyPOV)",
  'tl-Lyra': "✪ | Fantasy | Elf (char) x You (user)",
  'tl-Dominic': "— He is your ex from three years ago",
  'tl-Chloe': "[⚡Bad Idea .....> Slow Burn]",
  'tl-Julian': "Draws you in the margins | 🌙",
};

function buildInitialTiles(): HomeTile[] {
  return HOME_GROUPS.map(({ ids, tileId, chatId }) => {
    const members = ids.map((id) => ROSTER_BY_ID[id]);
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
      tagline: TILE_TAGLINES[tileId],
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
      tagline: "The next morning on Mila's balcony. Just the two of you.",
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
      tagline: 'Summer party at a cliffside villa in Positano.',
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
      title: '"Valentina", "Dominic", "Julian", "Isabela"',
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
      title: '"Kai", "Chloe", "Luca"',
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

function buildExtraChats(): ChatThread[] {
  const solo: ChatThread[] = EXTRA_SPEC.map((c) => ({
    id: `chat-${c.id}`,
    title: `"${c.name}"`,
    isNameTitle: true,
    characterIds: [c.id],
    avatars: [c.photo],
    scene: c.scene,
    tagline: TILE_TAGLINES[`tl-${c.name}`],
    preview: `${c.name}: ${c.preview}`,
    timestamp: c.timestamp,
    section: 'tile-only',
    homeTileId: `tl-${c.name}`,
    messages: [{ id: `${c.id}-m1`, role: 'character', characterId: c.id, text: c.opener }],
  }));
  const groupChats: ChatThread[] = [
    {
      id: 'chat-emma-marcus',
      title: '"Emma" & "Marcus"',
      isNameTitle: true,
      characterIds: ['emma', 'marcus'],
      avatars: [ASSETS.emma, ASSETS.marcus],
      scene: 'Waiting outside a packed restaurant for a table that was definitely booked.',
      tagline: TILE_TAGLINES['tl-g6'],
      preview: "Marcus: I'm sure I booked it.",
      timestamp: 'Sun',
      section: 'tile-only',
      homeTileId: 'tl-g6',
      messages: [
        { id: 'em-m1', role: 'character', characterId: 'emma', text: '*Emma scrolls through her phone, unimpressed.*\n\n"There is no reservation under any name we know."' },
        { id: 'em-m2', role: 'character', characterId: 'marcus', text: "*Marcus rubs the back of his neck and laughs.*\n\n\"I'm sure I booked it. Pretty sure.\"" },
      ],
    },
    {
      id: 'chat-coast-trip',
      title: '"Priya", "Amara", "Ivy"',
      isNameTitle: true,
      characterIds: ['priya', 'amara', 'ivy'],
      avatars: [ASSETS.priya, ASSETS.amara],
      scene: 'Road trip up the coast, car packed, playlist fighting already underway.',
      tagline: TILE_TAGLINES['tl-g7'],
      preview: 'Ivy: Shotgun, no takebacks.',
      timestamp: 'Sat',
      section: 'tile-only',
      homeTileId: 'tl-g7',
      messages: [
        { id: 'ct-m1', role: 'character', characterId: 'amara', text: '*Amara jingles the keys and pops the trunk.*\n\n"Snacks are in the back, route is on my phone. Who\'s navigating?"' },
        { id: 'ct-m2', role: 'character', characterId: 'ivy', text: '*Ivy is already in the passenger seat, sunglasses on.*\n\n"Shotgun, no takebacks."' },
      ],
    },
  ];
  return [...solo, ...groupChats];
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
      ALL_PRESET_CHARACTERS.sofia,
      ALL_PRESET_CHARACTERS.yuna,
      ALL_PRESET_CHARACTERS.emma,
      ALL_PRESET_CHARACTERS.omar,
    ],
    tiles: buildInitialTiles(),
    chats: [...buildInitialChats(), ...buildExtraChats()].map((c) =>
      c.homeTileId && !c.tagline ? { ...c, tagline: TILE_TAGLINES[c.homeTileId] } : c,
    ),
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
