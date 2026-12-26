import type { FontId } from './data/fonts';

export type AuthProvider = 'google' | 'apple';

export type TabId = 'home' | 'chat' | 'profile' | 'shop' | 'settings';

export type SilhouetteId =
  | 'witch'
  | 'knight'
  | 'vampire'
  | 'cowboy'
  | 'elf'
  | 'samurai'
  | 'astronaut';

export interface Character {
  id: string;
  name: string;
  /** With a video, a still from it. */
  photo: string;
  face: string;
  /** Their video, by the id it has among the uploads. */
  videoId?: string;
  /** The description from the form, or a plain line when it was left empty. */
  persona: string;
  tagline?: string;
  /** Opening messages. Each new chat takes the next one. */
  greetings?: string[];
  /** Open each chat with a newly written line instead of a saved greeting. */
  aiGreeting?: boolean;
  /** One of VOICES in data/voices.ts. */
  voiceId?: string;
  tags?: string[];
  isUserCreated?: boolean;
  /** Stands in front wherever the characters are listed. */
  pinned?: boolean;
}

/** Someone the visitor plays as in their chats. */
export interface Persona {
  id: string;
  name: string;
  /** With a video, a still from it. */
  photo: string;
  /** Their video, by the id it has among the uploads. */
  videoId?: string;
  description?: string;
}

/** Something a chat keeps in mind. */
export interface Memory {
  id: string;
  text: string;
  /** The message it is from, which it is forgotten with. Missing when it was typed. */
  messageId?: string;
  /** That message was pinned. Without this it was picked up from what the message says. */
  isPinned?: true;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'character';
  characterId?: string;
  text?: string;
  /** What the visitor said is wrong with it, under Report. */
  report?: string;
  streaming?: boolean;
  typing?: boolean;
  /** The whole line, while it is still being typed out. */
  pending?: string;
  media?: {
    id: string;
    kind: 'photo' | 'video';
    src: string;
    poster?: string;
    alt: string;
    status: 'generating' | 'locked' | 'done';
    cost: number;
    duration?: string;
  };
}

/** A background a chat can have, named after the place it shows. */
export interface ChatPlace {
  name: string;
  /** Its colour. Missing when it is covered and the app's own colour is under that. */
  color?: string;
  /** The gradient, image or video over the colour, and its options. */
  look?: Look;
  /** Width over height of that image or video. */
  ratio?: number;
  /** It has the star: the chat starts with it. */
  isStart?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  isNameTitle: boolean;
  characterIds: string[];
  avatars: string[];
  /** As it was typed for the start of the chat. It opens the chat, in full. */
  scene: string;
  /** What it can open with, in turn, as typed for this chat. Empty for nothing, missing for the characters' own. */
  greetings?: string[];
  /** How the characters should act, as it was typed under Change Behavior. */
  behavior?: string;
  /** What it keeps in mind, the newest first. */
  memories?: Memory[];
  /** Who the visitor plays as here, a persona or `INCOGNITO`. Missing for the one for all chats. */
  personaId?: string;
  /** Its own backgrounds. Without any it has the app's. */
  places?: ChatPlace[];
  /** Which of them it is at. Missing for the one it starts with. */
  placeAt?: number;
  tagline?: string;
  /** The tagline was typed, or emptied, by the visitor. Nothing writes over it. */
  isTaglineSet?: true;
  messages: ChatMessage[];
  preview: string;
  /** When something last happened in it, in ms. */
  updatedAt: number;
  unread?: number;
  homeTileId?: string;
}

export interface HomeTile {
  id: string;
  chatId: string;
  characterIds: string[];
  photos: string[];
  label: string;
  isGroup: boolean;
  groupCount?: number;
  tagline?: string;
  pinned?: boolean;
  /** The page it is on. */
  pageId: string;
  /** The folder it is in. Only one on the same page counts. */
  folderId?: string;
}

/** Several tiles of a page as one card. It stands where the first of them does, and is gone once nobody is in it. */
export interface TileFolder {
  id: string;
  /** As it was typed. Missing while it goes by who is in it. */
  name?: string;
  pageId: string;
  pinned?: boolean;
}

export interface MediaItem {
  id: string;
  kind: 'photo' | 'video';
  src: string;
  thumb: string;
  alt: string;
  duration?: string;
  /** In front of the others in Profile. */
  pinned?: boolean;
  /** The eye on its card is on. */
  isBlurred?: boolean;
  characterName: string;
}

export interface GemPack {
  id: string;
  gems: number;
  label: string;
  subtitle: string;
  price: string;
  popular?: boolean;
}

/** Menu parts a visitor can hide: its pages and the search box. */
export type HideableMenuItem = TabId | 'search';

/** Everything in the menu that can be dragged to another place. The last one is a whole list. */
export type MenuPart = HideableMenuItem | 'logo' | 'create' | 'customize' | 'chats';

/** The parts of the app that have a colour, and a dropdown under Customize. */
export type LookPart =
  | 'background'
  | 'menu'
  | 'cards'
  | 'text'
  | 'names'
  | 'buttons'
  | 'theirs'
  | 'yours'
  | 'composer';

/** Lettering that takes a fill, an effect and a font. */
export type TextPart = 'text' | 'names';

/** Parts of a chat that can be left out. */
export type ChatBit = 'faces' | 'edit' | 'behavior' | 'memories' | 'reset';

/** A colour and where it sits along a gradient, 0 to 100. */
export type GradientStop = [color: string, at: number];

/** What covers a part in place of its plain colour. */
export type Fill =
  | { kind: 'gradient'; stops: GradientStop[]; angle: number }
  /** `id` names one of the visitor's uploads; `tone` is its average colour. */
  | { kind: 'image' | 'video'; id: string; tone: string };

export interface Look {
  fill?: Fill;
  /** Picked options by name, such as the button type. See PARTS in lib/looks.ts. */
  options?: Record<string, string>;
  /** Slider values by name. */
  levels?: Record<string, number>;
  /** The colour of the words on it. Left out, it is black or white, whichever reads. */
  ink?: string;
  /** The colour of its edge line or glow. */
  rim?: string;
  /** A font for this lettering only. */
  font?: FontId;
}

/**
 * How one part of the app looks by itself, picked under Pick on page: a button's
 * box, its words, its icon or a photo. Each takes some of these: see lib/own.ts.
 */
export interface OwnLook {
  /** Words written in place of the app's. */
  says?: string;
  /** Another icon, by its name in Icons.tsx. */
  icon?: string;
  fill?: Fill | 'none';
  color?: string;
  /** How far one sees through it, in percent. */
  clear?: number;
  blur?: number;
  dim?: number;
  zoom?: number;
  /** Which height of a picture is in the middle, in percent. */
  up?: number;
  speed?: number;
  edge?: 'none' | 'line' | 'dashes' | 'shadow' | 'glow';
  edgeWidth?: number;
  edgeColor?: string;
  /** All four, or each: top left, top right, bottom right, bottom left. */
  corners?: number | [number, number, number, number];
  height?: number;
  side?: number;
  around?: number;
  /** Room between a card's edge and its photo. */
  frame?: number;
  /** A card's height, in percent of its width. */
  tall?: number;
  align?: 'left' | 'middle' | 'right';
  move?: 'fade' | 'slide' | 'pop' | 'pulse';
  font?: FontId;
  size?: number;
  weight?: number;
  spacing?: number;
  form?: 'normal' | 'italic' | 'capitals';
  effect?: 'shadow' | 'outline' | 'glow' | 'raised' | 'pressed';
  strength?: number;
  line?: number;
  shine?: number;
  shape?: 'round' | 'soft' | 'square';
  ring?: number;
  ringColor?: string;
  light?: number;
  contrast?: number;
  vivid?: number;
  warm?: number;
  hide?: true;
}

/**
 * What the visitor changed under Customize. A missing key means the app's own
 * look for that part, which still adapts to the screen.
 */
export interface Theme extends Partial<Record<LookPart, string>> {
  /** What each part wears on top of its colour, from its dropdown. */
  looks?: Partial<Record<LookPart, Look>>;
  /** A picture behind every page, as a data URL. */
  backgroundImage?: string;
  tileSize?: number;
  tileCorners?: number;
  tileSpacing?: number;
  menuWidth?: number;
  menuSide?: 'right';
  textSize?: number;
  tileNameSize?: number;
  font?: FontId;
  boldText?: true;
  hideTileNames?: true;
  menuOrder?: MenuPart[];
  /** The same for the menu that slides in on phones, which has other parts. */
  drawerOrder?: MenuPart[];
  /** Ids in the order they were dragged into. One that is not among them yet comes first. */
  characterOrder?: string[];
  chatOrder?: string[];
  hiddenMenu?: HideableMenuItem[];
  messageSize?: number;
  /** Of the room there is, in percent. */
  messageWidth?: number;
  messageGap?: number;
  faceSize?: number;
  faceShape?: 'soft' | 'square';
  hiddenChat?: ChatBit[];
  /** Parts with a look of their own, by the names `ownKey` in lib/own.ts gives them. */
  own?: Record<string, OwnLook>;
}

/** A page of tiles. None is more than the others, and all of them can be removed. */
export interface HomePage {
  id: string;
  name: string;
  /** The background part of a theme, for this page alone. Missing while it has the app's. */
  background?: Theme;
}

export interface AppSettings {
  notifications: boolean;
  autoplayVideos: boolean;
  language: string;
}

export interface AppState {
  gems: number;
  characters: Character[];
  previousUploads: Character[];
  /** Who the visitor can play as, the newest first. */
  personas: Persona[];
  /** The one for all chats, which each new chat has picked as it asks. Missing for Incognito. */
  defaultPersonaId?: string;
  tiles: HomeTile[];
  /** On all pages. Missing in what was saved before there were any. */
  folders?: TileFolder[];
  /** In the order of their tabs. Without any, Home is blank and the tiles wait for the next page. */
  pages: HomePage[];
  /** The same for the other tabs, and for Home while there is no page to keep it. */
  tabBackgrounds?: Partial<Record<TabId, Theme>>;
  /** The page that was open last, which Home opens on. Missing for the first one. */
  openPageId?: string;
  chats: ChatThread[];
  media: MediaItem[];
  settings: AppSettings;
  /**
   * Saved from the Customize dialog. Its background is behind everything that has none of its own.
   * Missing while the app wears its own look.
   */
  theme?: Theme;
  silIndex: number;
  /** When the dice was rolled last. */
  rolledAt?: number;
  /** Missing while signed out: the app then opens on the login screen. */
  account?: { provider: AuthProvider };
  /** Version of the clean-up this saved state has already been through. */
  seedVersion?: number;
}
