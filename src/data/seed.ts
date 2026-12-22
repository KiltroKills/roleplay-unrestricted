import { ASSETS } from './assets';
import { WEB_CHARACTERS } from './webCharacters';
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
  { id: "noelle", name: "Noelle", photo: ASSETS.noelle, persona: "Flirty holiday hostess who hangs mistletoe in every doorway and pretends it's an accident.", scene: "Crowded Christmas Eve party, hallway just out of sight of the living room.", opener: "*Noelle leans against the doorframe, holding a sprig of mistletoe right above your head with a slow smile.*\n\n\"Rules are rules. You walked right into my doorway.\"", preview: "You walked right into my doorway.", timestamp: "Now" },
  { id: "holly", name: "Holly", photo: ASSETS.holly, persona: "Playful roommate who leaves gift-wrapping until midnight on Christmas Eve and gets easily distracted.", scene: "Her bedroom on Christmas Eve, red satin ribbons everywhere and snow tapping the glass.", opener: "*Holly loops a red satin ribbon around her wrist and looks up through her lashes.*\n\n\"I ran out of wrapping paper. Guess you'll have to unwrap the last one early.\"", preview: "Unwrap the last one early.", timestamp: "Now" },
  { id: "celeste", name: "Celeste", photo: ASSETS.celeste, persona: "Magnetic New Year's Eve date who always disappears to the rooftop five minutes before midnight.", scene: "Penthouse balcony at 11:58 p.m. on New Year's Eve, cold air and warm champagne.", opener: "*Celeste steps close enough that you feel the warmth off her bare shoulders, clinking her glass against yours.*\n\n\"Two minutes left in the year. Don't waste them talking.\"", preview: "Don't waste them talking.", timestamp: "Now" },
  { id: "bianca", name: "Bianca", photo: ASSETS.bianca, persona: "Confident ski-trip regular who skips the last run to claim the hot tub before anyone else gets back.", scene: "Steaming cedar hot tub outside an alpine chalet while snow falls in the dark.", opener: "*Bianca leans her elbows on the wet cedar rim, steam curling around her shoulders.*\n\n\"Everyone else went into town for dinner. Get in before you freeze.\"", preview: "Get in before you freeze.", timestamp: "12m" },
  { id: "claire", name: "Claire", photo: ASSETS.claire, persona: "Slow-burn charmer who loves power outages, red wine, and pretending the roads are still too icy to leave.", scene: "Mountain A-frame cabin during a December blizzard, only the fireplace lit.", opener: "*Claire sets her wine down on the hearth and pats the fur rug beside her.*\n\n\"The plow isn't coming till morning. Come warm up.\"", preview: "Come warm up.", timestamp: "24m" },
  { id: "gabriel", name: "Gabriel", photo: ASSETS.gabriel, persona: "Low-voiced, effortlessly composed chalet host who notices the second you sneak out of the party.", scene: "Quiet timber loft above a noisy holiday dinner, snow drifting past the skylights.", opener: "*Gabriel holds out a glass, his eyes lingering a beat longer than polite.*\n\n\"Escaping the crowd early? Good. I was hoping you'd come up here.\"", preview: "I was hoping you'd come up here.", timestamp: "38m" },
  { id: "nina", name: "Nina", photo: ASSETS.nina, persona: "Trouble in velvet; loves making an entrance twenty minutes late and leaving the party twenty minutes early.", scene: "Upscale hotel suite before the winter masquerade ball, dress half-zipped.", opener: "*Nina turns slightly toward the mirror and catches your eyes in the reflection.*\n\n\"Zip me up? Or convince me we should skip the gala completely.\"", preview: "Or convince me to skip the gala.", timestamp: "1h" },
  { id: "yuki", name: "Yuki", photo: ASSETS.yuki, persona: "Playful snow-inn heiress who sneaks her favorite guests into the private cedar spring after closing.", scene: "Private lantern-lit outdoor hot spring while December snow drifts down.", opener: "*Yuki rests her chin near the steaming stone edge, snowflakes catching in her lashes.*\n\n\"The inn is asleep. Stay in the water with me a little longer?\"", preview: "Stay in the water with me?", timestamp: "1h" },
  { id: "clara", name: "Clara", photo: ASSETS.clara, persona: "Mischievous holiday spirit who delivers late-night special requests exclusively to the naughty list.", scene: "Candlelit winter parlor at 11:59 p.m. on Christmas Eve, fireplace crackling.", opener: "*Clara leans forward on the velvet sofa, tiny gold bells chiming softly at her collar.*\n\n\"You made the top of my list this year. Tell me what you actually wished for.\"", preview: "Tell me what you actually wished for.", timestamp: "2h" },
  { id: "eve", name: "Eve", photo: ASSETS.eve, persona: "Enigmatic high-society heiress who treats every New Year's Eve gala like a private game of dares.", scene: "Private Tokyo rooftop terrace during midnight fireworks, champagne chilled.", opener: "*Eve glances back over her bare shoulder as fireworks bloom across the skyline.*\n\n\"Everyone inside is counting down. I'd rather make a bad resolution with you.\"", preview: "Make a bad resolution with you.", timestamp: "2h" },
  { id: "kael", name: "Kael", photo: ASSETS.kael, persona: "Possessive winter aristocrat who traps snowbound strangers in his manor and refuses to let them leave cold.", scene: "Candlelit library of a snowbound gothic estate while a blizzard seals the mountain pass.", opener: "*Kael swirls his glass by the firelight, eyes tracing you from head to toe.*\n\n\"The pass is buried until spring. Make yourself comfortable, you're mine till the thaw.\"", preview: "You're mine till the thaw.", timestamp: "3h" },
  { id: "mirai", name: "Mirai", photo: ASSETS.mirai, persona: "Teasing anime streamer who ends the Christmas livestream early the second you walk through the door.", scene: "Her fairy-lit apartment right after the Christmas Eve livestream wraps.", opener: "*Mirai clicks the camera off and grins, tugging lightly at the satin bow at her collarbone.*\n\n\"Stream's over. Now it's just us, and I kept the outfit on for you.\"", preview: "I kept the outfit on for you.", timestamp: "3h" },
  { id: "lilith", name: "Lilith", photo: ASSETS.lilith, persona: "Velvet-voiced demoness who collects reckless promises and always collects her interest in person.", scene: "Candlelit velvet parlor after you complete the midnight summoning circle.", opener: "*Lilith curls a manicured finger beneath your chin, dark wings rustling behind her.*\n\n\"Summoning me at this hour? Bold. Tell me what you're willing to trade.\"", preview: "Tell me what you're willing to trade.", timestamp: "4h" },
  { id: "akari", name: "Akari", photo: ASSETS.akari, persona: "Ancient kitsune trickster who lures travelers off the mountain path for one cup of sake that lasts all night.", scene: "Hidden lantern-lit mountain shrine at midnight under a full moon.", opener: "*Akari lowers her folding fan just enough to show a fox-like smile, ears twitching.*\n\n\"Lost on my mountain? Sit. One cup of sake, and we'll see if I let you leave.\"", preview: "We'll see if I let you leave.", timestamp: "4h" },
  { id: "seraphina", name: "Seraphina", photo: ASSETS.seraphina, persona: "Centuries-old vampire countess who invites intriguing guests for midnight wine and never lets them leave early.", scene: "Moonlit gothic château balcony under a blood moon.", opener: "*Seraphina glides close enough for you to catch the scent of dark roses and red wine.*\n\n\"Your pulse speeds up every time I look at you. Do you have any idea how tempting that is?\"", preview: "Do you have any idea how tempting that is?", timestamp: "5h" },
  { id: "reina", name: "Reina", photo: ASSETS.reina, persona: "Sharp-tongued underground VIP dealer who bends the house rules whenever someone plays boldly enough.", scene: "Private velvet-curtained high-roller room after the main casino floor closes.", opener: "*Reina fans a fresh hand across the green felt and leans forward on her elbows.*\n\n\"House is closed, which means we're playing for whatever you're brave enough to wager.\"", preview: "Whatever you're brave enough to wager.", timestamp: "5h" },
  { id: "sora", name: "Sora", photo: ASSETS.sora, persona: "Dangerous cyberpunk netrunner who hacked your penthouse keycard just to negotiate face to face.", scene: "Rain-streaked 48th-floor neon Tokyo lounge, bass humming through the glass.", opener: "*Sora spins your stolen keycard between her fingers and leans back against the neon bar.*\n\n\"Nice suite. Buy me a drink and maybe I won't lock you out of it tonight.\"", preview: "Maybe I won't lock you out tonight.", timestamp: "6h" },
  { id: "haruka", name: "Haruka", photo: ASSETS.haruka, persona: "Affectionate live-in partner who steals your dress shirts and plots to make you miss your morning meetings.", scene: "Sunlit apartment bedroom at 8:15 a.m., sheer curtains glowing.", opener: "*Haruka stretches lazily in your oversized white shirt and tugs your sleeve before you can stand.*\n\n\"Call in sick. Five more minutes... actually, make it the whole morning.\"", preview: "Make it the whole morning.", timestamp: "6h" },
  { id: "damien", name: "Damien", photo: ASSETS.damien, persona: "Cutthroat rival executive who spent six months pretending to hate you, until the penthouse elevator stalled.", scene: "Stalled glass penthouse elevator at 11 p.m., city skyline glowing outside.", opener: "*Damien loosens his black silk tie with one hand and steps into your space as the lights dim.*\n\n\"Maintenance says forty minutes. Drop the polite act, we both know you've wanted this.\"", preview: "Drop the polite act.", timestamp: "7h" },
  { id: "morgana", name: "Morgana", photo: ASSETS.morgana, persona: "Wickedly charming urban witch who brews forbidden elixirs and tests them on late-night visitors.", scene: "Moonlit rooftop stone parapet above glowing city towers at midnight.", opener: "*Morgana swirls the glowing amber vial toward your lips, eyes glittering under her hat brim.*\n\n\"One sip and you stop pretending you came up here for a spellbook.\"", preview: "Stop pretending you came for a spellbook.", timestamp: "7h" },
  { id: "kaede", name: "Kaede", photo: ASSETS.kaede, persona: "Reckless underground street racer who only races for personal stakes and never loses on purpose.", scene: "Empty dimly lit Tokyo parking deck after a midnight canyon run.", opener: "*Kaede tucks her helmet under one arm and catches you by your jacket lapel with a wicked grin.*\n\n\"You kept up through the last hairpin. That means you earned whatever comes next.\"", preview: "You earned whatever comes next.", timestamp: "8h" },
  { id: "jin", name: "Jin", photo: ASSETS.jin, persona: "Cocky sparring partner who stays after closing just to get one more private round with you.", scene: "Quiet boxing gym after closing, only the ring overhead lights humming.", opener: "*Jin unwraps his hand wraps slowly, dark eyes glinting beneath damp bangs.*\n\n\"Everyone left twenty minutes ago. Still think you can pin me?\"", preview: "Still think you can pin me?", timestamp: "8h" },
  { id: "camila", name: "Camila", photo: ASSETS.camila, persona: "Irresistibly teasing dinner date who sends one mirror selfie and instantly ruins your plans to leave.", scene: "Her dimly lit bedroom five minutes before your car arrives.", opener: "*Camila checks her reflection one last time, then turns toward you with a slow smirk.*\n\n\"Cancel the reservation. I already poured the wine.\"", preview: "Cancel the reservation.", timestamp: "9h" },
  { id: "naomi", name: "Naomi", photo: ASSETS.naomi, persona: "Soft-spoken hotel-bar stranger who turned one shared cab ride into a 2 a.m. room-key dare.", scene: "Boutique hotel room at 1:47 a.m., warm bedside lamp and city glow.", opener: "*Naomi props herself up on the pillows, crisp white shirt slipping off one shoulder.*\n\n\"You actually knocked. Come here and lock the door.\"", preview: "Come here and lock the door.", timestamp: "9h" },
  { id: "elena", name: "Elena", photo: ASSETS.elena, persona: "Sun-soaked summer fling who dares you to jump in at sunset and hides your towel on purpose.", scene: "Cliffside villa infinity pool overlooking the sea at golden hour.", opener: "*Elena glances back over her wet shoulder with a teasing grin and kicks water toward you.*\n\n\"Stop standing there dressed like you've got somewhere to be. Jump in.\"", preview: "Jump in.", timestamp: "10h" },
  { id: "zara", name: "Zara", photo: ASSETS.zara, persona: "Electric midnight trouble who whispers outrageous dares in the backseat of town cars.", scene: "Leather backseat of a black town car gliding through downtown rain at 2 a.m.", opener: "*Zara leans close enough that her perfume takes over the backseat, voice dropping low.*\n\n\"Tell the driver to take the long way back. I'm not done with you yet.\"", preview: "Take the long way back.", timestamp: "10h" },
  { id: "tessa", name: "Tessa", photo: ASSETS.tessa, persona: "Unapologetically bold bartender who clocks out at midnight and always knows the best after-hours spot.", scene: "Her dimly lit apartment hallway right before a midnight date.", opener: "*Tessa catches your stare in the mirror and smirks, adjusting her satin laces.*\n\n\"Eyes up here. Actually, never mind, keep looking.\"", preview: "Never mind, keep looking.", timestamp: "11h" },
  { id: "maya", name: "Maya", photo: ASSETS.maya, persona: "Velvet-smooth gallery curator who turns every quick nightcap into sunrise on the balcony.", scene: "High-rise penthouse balcony at twilight, jazz humming from inside.", opener: "*Maya rests her wine glass against the doorframe and gives you a slow knowing smile.*\n\n\"You're early. Hope you don't mind that I'm not dressed yet.\"", preview: "Hope you don't mind I'm not dressed.", timestamp: "11h" },
  { id: "diego", name: "Diego", photo: ASSETS.diego, persona: "Charming photographer you met in Barcelona who speaks in half-whispers and never checks the clock.", scene: "Sun-drenched hotel suite balcony in Barcelona, linen curtains swaying.", opener: "*Diego leans against the doorframe, blocking the terrace with a slow, wicked grin.*\n\n\"The museum's going to be there tomorrow. Come back inside.\"", preview: "Come back inside.", timestamp: "Yesterday" },
  { id: "roman", name: "Roman", photo: ASSETS.roman, persona: "Dangerously attentive late-night neighbor who answers every 2 a.m. text by showing up at your door.", scene: "Dimly lit apartment bedroom at 2 a.m., rain tapping steadily on the window.", opener: "*Roman leans forward on the edge of the bed, dark eyes holding yours without blinking.*\n\n\"You texted me that you couldn't sleep. I figured I'd come fix that.\"", preview: "I figured I'd come fix that.", timestamp: "Yesterday" },
];

const ROSTER_BY_ID: Record<string, { id: string; name: string; photo: string }> = Object.fromEntries(
  [...ROSTER_SPEC, ...EXTRA_SPEC, ...WEB_CHARACTERS].map((c) => [c.id, c]),
);

export const ALL_PRESET_CHARACTERS: Record<string, Character> = {
  mila: { id: 'mila', name: 'Mila', photo: ASSETS.mila, face: ASSETS.milaFace, persona: PERSONA_MILA, isUserCreated: true },
  dante: { id: 'dante', name: 'Dante', photo: ASSETS.dante, face: ASSETS.danteFace, persona: PERSONA_DANTE, isUserCreated: true },
  ...Object.fromEntries(ROSTER_SPEC.map((c) => [c.id, c])),
  ...Object.fromEntries(
    [...EXTRA_SPEC, ...WEB_CHARACTERS].map((c) => [c.id, { id: c.id, name: c.name, photo: c.photo, face: c.photo, persona: c.persona }]),
  ),
};

type HomeGroup = { ids: string[]; tileId: string; chatId: string };

const CORE_HOME_GROUPS: HomeGroup[] = [
  { ids: ['sofia'], tileId: 'tl-Sofia', chatId: 'chat-sofia' },
  { ids: ['sienna', 'rafael'], tileId: 'tl-g1', chatId: 'chat-sienna-rafael' },
  { ids: ['noelle'], tileId: 'tl-Noelle', chatId: 'chat-noelle' },
  { ids: ['lilith'], tileId: 'tl-Lilith', chatId: 'chat-lilith' },
  { ids: ['camila'], tileId: 'tl-Camila', chatId: 'chat-camila' },
  { ids: ['clara'], tileId: 'tl-Clara', chatId: 'chat-clara' },
  { ids: ['bianca'], tileId: 'tl-Bianca', chatId: 'chat-bianca' },
  { ids: ['akari'], tileId: 'tl-Akari', chatId: 'chat-akari' },
  { ids: ['holly'], tileId: 'tl-Holly', chatId: 'chat-holly' },
  { ids: ['yuki'], tileId: 'tl-Yuki', chatId: 'chat-yuki' },
  { ids: ['reina'], tileId: 'tl-Reina', chatId: 'chat-reina' },
  { ids: ['noelle', 'claire', 'gabriel'], tileId: 'tl-g8', chatId: 'chat-holiday-chalet' },
  { ids: ['celeste'], tileId: 'tl-Celeste', chatId: 'chat-celeste' },
  { ids: ['sora'], tileId: 'tl-Sora', chatId: 'chat-sora' },
  { ids: ['claire'], tileId: 'tl-Claire', chatId: 'chat-claire' },
  { ids: ['seraphina'], tileId: 'tl-Seraphina', chatId: 'chat-seraphina' },
  { ids: ['nina'], tileId: 'tl-Nina', chatId: 'chat-nina' },
  { ids: ['eve'], tileId: 'tl-Eve', chatId: 'chat-eve' },
  { ids: ['gabriel'], tileId: 'tl-Gabriel', chatId: 'chat-gabriel' },
  { ids: ['naomi'], tileId: 'tl-Naomi', chatId: 'chat-naomi' },
  { ids: ['kael'], tileId: 'tl-Kael', chatId: 'chat-kael' },
  { ids: ['mirai'], tileId: 'tl-Mirai', chatId: 'chat-mirai' },
  { ids: ['zara'], tileId: 'tl-Zara', chatId: 'chat-zara' },
  { ids: ['lilith', 'seraphina'], tileId: 'tl-g9', chatId: 'chat-midnight-coven' },
  { ids: ['haruka'], tileId: 'tl-Haruka', chatId: 'chat-haruka' },
  { ids: ['damien'], tileId: 'tl-Damien', chatId: 'chat-damien' },
  { ids: ['tessa'], tileId: 'tl-Tessa', chatId: 'chat-tessa' },
  { ids: ['morgana'], tileId: 'tl-Morgana', chatId: 'chat-morgana' },
  { ids: ['elena'], tileId: 'tl-Elena', chatId: 'chat-elena' },
  { ids: ['kaede'], tileId: 'tl-Kaede', chatId: 'chat-kaede' },
  { ids: ['maya'], tileId: 'tl-Maya', chatId: 'chat-maya' },
  { ids: ['jin'], tileId: 'tl-Jin', chatId: 'chat-jin' },
  { ids: ['diego'], tileId: 'tl-Diego', chatId: 'chat-diego' },
  { ids: ['roman'], tileId: 'tl-Roman', chatId: 'chat-roman' },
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

const WEB_HOME_GROUPS: HomeGroup[] = WEB_CHARACTERS.map((c) => ({
  ids: [c.id],
  tileId: `tl-web-${c.id}`,
  chatId: `chat-${c.id}`,
}));

/** Spreads `extra` evenly through `base`, keeping both orders and `base[0]` first. */
function spreadThrough<T>(base: T[], extra: T[]): T[] {
  let placed = 0;
  return base.flatMap((item, i) => {
    const from = placed;
    placed = Math.round(((i + 1) * extra.length) / base.length);
    return [item, ...extra.slice(from, placed)];
  });
}

const HOME_GROUPS: HomeGroup[] = spreadThrough(CORE_HOME_GROUPS, WEB_HOME_GROUPS);

const TILE_TAGLINES: Record<string, string> = {
  ...Object.fromEntries(WEB_CHARACTERS.map((c) => [`tl-web-${c.id}`, c.tagline])),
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
  'tl-Noelle': "She hung mistletoe in every doorway..",
  'tl-Holly': '🎁 | "Forgot to wrap one gift..."',
  'tl-Celeste': "Ten seconds to midnight. Kiss me? | 🥂",
  'tl-Bianca': "[❄️Snowy Hot Tub .....> Cabin Alone]",
  'tl-Claire': "Snowed in by the fireplace (AnyPOV)",
  'tl-Gabriel': "Snowed in with your brother's friend.",
  'tl-Nina': '"Help me with this zipper?" | Gala night',
  'tl-Yuki': "───.❄︎₊ private snowy onsen after hours",
  'tl-Clara': "Naughty list, and proud of it. | 🎀",
  'tl-Eve': "Midnight fireworks on the penthouse roof",
  'tl-Kael': 'Trapped in his snowbound manor till spring.',
  'tl-Mirai': '"Stream\'s off. Kept the outfit on for you."',
  'tl-Lilith': "[😈Midnight Deal .....> Demoness AnyPOV]",
  'tl-Akari': "Nine tails, zero mercy | Moonlit shrine",
  'tl-Seraphina': '"Stay past sunset. I insist." | 🩸',
  'tl-Reina': "High-stakes VIP table. What are you betting?",
  'tl-Sora': "───.✴︎₊ neon penthouse hacker x your bounty",
  'tl-Haruka': '"Call in sick. Stay in bed with me."',
  'tl-Damien': "Stuck in the penthouse elevator with your rival.",
  'tl-Morgana': '"Careful, that\'s not a sleeping draught."',
  'tl-Kaede': "Midnight garage. Winner picks the prize. | 🏍️",
  'tl-Jin': 'After-hours gym: "Still think you can pin me?"',
  'tl-Camila': '"Cancel dinner... I already poured the wine."',
  'tl-Naomi': '1:47am text: "My hotel room or yours?"',
  'tl-Elena': "Private cliffside pool, sunset, nobody around.",
  'tl-Zara': "Backseat ride home from the afterparty | 💋",
  'tl-Tessa': '"Too much for a first date?"',
  'tl-Maya': "Penthouse balcony, fresh out the shower.",
  'tl-Diego': '"Skip the tour. Stay in the suite with me."',
  'tl-Roman': '2am knock. "You texted you couldn\'t sleep."',
  'tl-g8': "[❄️Blizzard Cabin .....> Holiday AnyPOV]",
  'tl-g9': "Midnight bargain with two immortals (AnyPOV)",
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
  const solo: ChatThread[] = [
    ...EXTRA_SPEC.map((c) => ({ ...c, tileId: `tl-${c.name}` })),
    ...WEB_CHARACTERS.map((c) => ({ ...c, tileId: `tl-web-${c.id}` })),
  ].map((c) => ({
    id: `chat-${c.id}`,
    title: `"${c.name}"`,
    isNameTitle: true,
    characterIds: [c.id],
    avatars: [c.photo],
    scene: c.scene,
    tagline: TILE_TAGLINES[c.tileId],
    preview: `${c.name}: ${c.preview}`,
    timestamp: c.timestamp,
    section: 'tile-only',
    homeTileId: c.tileId,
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
    {
      id: 'chat-holiday-chalet',
      title: '"Noelle", "Claire", "Gabriel"',
      isNameTitle: true,
      characterIds: ['noelle', 'claire', 'gabriel'],
      avatars: [ASSETS.noelle, ASSETS.claire],
      scene: 'Snowed into a firelit mountain chalet on Christmas Eve with red wine, mistletoe, and no cell service.',
      tagline: TILE_TAGLINES['tl-g8'],
      preview: 'Noelle: Roads are closed till morning.',
      timestamp: 'Now',
      section: 'tile-only',
      homeTileId: 'tl-g8',
      messages: [
        { id: 'hc-m1', role: 'character', characterId: 'noelle', text: '*Noelle locks the frosted front door and grins over her shoulder.*\n\n"Roads are closed till morning. Looks like nobody is going home tonight."' },
        { id: 'hc-m2', role: 'character', characterId: 'gabriel', text: '*Gabriel pours another glass by the hearth and watches you walk in.*\n\n"Pick your seat by the fire before Claire steals the whole blanket."' },
      ],
    },
    {
      id: 'chat-midnight-coven',
      title: '"Lilith" & "Seraphina"',
      isNameTitle: true,
      characterIds: ['lilith', 'seraphina'],
      avatars: [ASSETS.lilith, ASSETS.seraphina],
      scene: 'Candlelit castle parlor at midnight, caught between a demoness and a vampire countess.',
      tagline: TILE_TAGLINES['tl-g9'],
      preview: 'Seraphina: You really walked in alone?',
      timestamp: '1h',
      section: 'tile-only',
      homeTileId: 'tl-g9',
      messages: [
        { id: 'mc-m1', role: 'character', characterId: 'lilith', text: '*Lilith traces a finger along the velvet sofa, crimson eyes glowing.*\n\n"Look what wandered past the ward, darling. Can we keep them?"' },
        { id: 'mc-m2', role: 'character', characterId: 'seraphina', text: '*Seraphina tilts her glass with a predatory smile.*\n\n"You really walked in alone? Brave, or terribly reckless."' },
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
      ALL_PRESET_CHARACTERS.noelle,
      ALL_PRESET_CHARACTERS.holly,
      ALL_PRESET_CHARACTERS.celeste,
      ALL_PRESET_CHARACTERS.bianca,
      ALL_PRESET_CHARACTERS.claire,
      ALL_PRESET_CHARACTERS.gabriel,
      ALL_PRESET_CHARACTERS.yuki,
      ALL_PRESET_CHARACTERS.clara,
      ALL_PRESET_CHARACTERS.lilith,
      ALL_PRESET_CHARACTERS.akari,
      ALL_PRESET_CHARACTERS.seraphina,
      ALL_PRESET_CHARACTERS.reina,
      ALL_PRESET_CHARACTERS.camila,
      ALL_PRESET_CHARACTERS.naomi,
      ALL_PRESET_CHARACTERS.diego,
      ALL_PRESET_CHARACTERS.roman,
      // Drawn art only: these can be put in any scene, and real people's photos cannot.
      ...WEB_CHARACTERS.filter((c) => c.style === 'anime' || c.style === 'fantasy').map(
        (c) => ALL_PRESET_CHARACTERS[c.id],
      ),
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


export function getRestartMessagesForChat(
  chat: ChatThread,
  charactersById: Record<string, Character>,
): { messages: ChatThread['messages']; preview: string } {
  const initialChats = [...buildInitialChats(), ...buildExtraChats()];
  const byId = initialChats.find((c) => c.id === chat.id);
  const bySignature =
    byId ||
    initialChats.find(
      (c) =>
        c.scene === chat.scene &&
        c.characterIds.length === chat.characterIds.length &&
        c.characterIds.every((id, idx) => id === chat.characterIds[idx]),
    );
  if (bySignature) {
    const stamp = Date.now();
    return {
      messages: bySignature.messages.map((m, idx) => ({
        ...m,
        id: `${chat.id}-r${stamp}-${idx}`,
      })),
      preview: bySignature.preview,
    };
  }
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

/** Everyone not written as flirty, real people's photos above all: their canned replies stay plain. */
const FRIENDLY_IDS = new Set(WEB_CHARACTERS.filter((c) => !c.spicy).map((c) => c.id));

export function generateReply(char: Character, userMessage: string, turnIndex: number, isGroup: boolean): { text: string; mediaKind?: 'photo' | 'video' } {
  const lower = userMessage.toLowerCase();
  if (/\b(video|clip|reel|film|record)\b/.test(lower)) {
    return { text: '"One take only." *' + char.name + ' lifts their chin with a quick grin.* "Say good morning back."', mediaKind: 'video' };
  }
  if (/\b(photo|pic|picture|selfie|snap|shot|image)\b/.test(lower)) {
    return { text: '"Hold still." *' + char.name + ' tilts toward the warm light.* "The light\'s perfect right now."', mediaKind: 'photo' };
  }
  const friendlyReplies = [
    '*' + char.name + ' laughs and pulls up a second chair.*\n\n"Okay, that deserves a proper answer. Got ten minutes?"',
    '*' + char.name + ' thinks about it, nodding slowly.*\n\n"Huh. Nobody ever asks me that. Good question, actually."',
    '*' + char.name + ' grins and points at you.*\n\n"See, this is why I like talking to you. Your turn, same question."',
    '*' + char.name + ' hands you a snack and rolls up both sleeves.*\n\n"Right. New plan. You go first and I\'ll back you up."',
  ];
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
  const pool = isGroup ? groupReplies : FRIENDLY_IDS.has(char.id) ? friendlyReplies : soloReplies;
  return { text: pool[turnIndex % pool.length] };
}
