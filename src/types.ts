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
  photo: string;
  face: string;
  /** The description from the form, or a plain line when it was left empty. */
  persona: string;
  tagline?: string;
  /** Opening messages. Each new chat takes the next one. */
  greetings?: string[];
  /** Open each chat with a newly written line instead of a saved greeting. */
  aiGreeting?: boolean;
  /** One of VOICES in lib/voice.ts. */
  voiceId?: string;
  tags?: string[];
  isUserCreated?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'character';
  characterId?: string;
  text?: string;
  streaming?: boolean;
  typing?: boolean;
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

export interface ChatThread {
  id: string;
  title: string;
  isNameTitle: boolean;
  characterIds: string[];
  avatars: string[];
  scene: string;
  tagline?: string;
  messages: ChatMessage[];
  preview: string;
  timestamp: string;
  unread?: number;
  section: 'today' | 'earlier' | 'tile-only';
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
  searchNames: string;
  tagline?: string;
  pinned?: boolean;
  /** The page it is on. Missing on Home. */
  pageId?: string;
}

export interface MediaItem {
  id: string;
  kind: 'photo' | 'video';
  src: string;
  thumb: string;
  alt: string;
  duration?: string;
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

/** Menu parts a visitor can hide or move: every one of them. */
export type HideableMenuItem = TabId | 'search';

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
  | 'composer'
  | 'chatTop';

/** Lettering that takes a fill, an effect and a font. */
export type TextPart = 'text' | 'names';

/** Parts of a chat that can be left out. */
export type ChatBit = 'faces' | 'edit';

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
  menuOrder?: HideableMenuItem[];
  hiddenMenu?: HideableMenuItem[];
  messageSize?: number;
  /** Of the room there is, in percent. */
  messageWidth?: number;
  messageGap?: number;
  faceSize?: number;
  faceShape?: 'soft' | 'square';
  hiddenChat?: ChatBit[];
}

/** What the visitor changed on a page's Create tile. A missing key means the app's own. */
export interface CreateLook {
  text?: string;
  /** Colour of the plus and the text. Missing while it follows what is behind them. */
  ink?: string;
  /** Its colour, gradient, image or video, kept as the background part of a theme. */
  look?: Theme;
}

/** A page of tiles the visitor made, beside Home. */
export interface HomePage {
  id: string;
  name: string;
  /** The background part of a theme. It is the page's own, so changing Home's leaves it alone. */
  background: Theme;
  create?: CreateLook;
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
  tiles: HomeTile[];
  /** What Home itself is called and its Create tile. Its background is the app's. */
  home?: { name?: string; create?: CreateLook };
  /** The pages beside Home, in the order they were made. */
  pages?: HomePage[];
  chats: ChatThread[];
  media: MediaItem[];
  settings: AppSettings;
  /** Saved from the Customize dialog. Missing while the app wears its own look. */
  theme?: Theme;
  silIndex: number;
  /** Missing while signed out: the app then opens on the login screen. */
  account?: { provider: AuthProvider };
  /** Version of the clean-up this saved state has already been through. */
  seedVersion?: number;
}
