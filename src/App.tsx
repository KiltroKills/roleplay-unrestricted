import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppState,
  Character,
  ChatMessage,
  ChatPlace,
  ChatThread,
  GemPack,
  HomeTile,
  MediaItem,
  Memory,
  Persona,
  TabId,
  Theme,
} from './types';
import { ASSETS } from './data/assets';
import {
  anotherLine,
  COST,
  createInitialState,
  generateReply,
  getRestartMessagesForChat,
  MAX_CHAT_CHARACTERS,
  openingLines,
  SILHOUETTES,
} from './data/seed';
import { arrangeBy, arrangeSome, mergeOrder, pinnedFirst } from './lib/arrange';
import {
  allCharacters,
  chatName,
  chatTagline,
  editCharacter,
  editChat,
  removeCharacter,
  typedName,
  type ChatEdit,
} from './lib/cast';
import { copyText } from './lib/copy';
import { formatPreview, formatTileLabel, moreGems, nameByCast, sceneTitle } from './lib/format';
import { nextId } from './lib/id';
import { cardToCome, chatsWith, keepIdeas, PULL_COUNT, pullCharacters, ROLL_EVERY, withCharacters } from './lib/ideas';
import { memoriesWith, rememberFrom, togglePin } from './lib/memories';
import { copiedChatId, copyChat, editMessage, removeMessage, rewindChat } from './lib/messages';
import { INCOGNITO, personaOf, removePersona, savePersona } from './lib/personas';
import { clearSavedState, loadState, saveState } from './lib/storage';
import { sceneColors } from './lib/describeStyle';
import type { Reference } from './lib/art';
import { makeClip } from './lib/clip';
import { BACKGROUND_SIDE, drawBackdrop } from './lib/photo';
import { asShown, optionOf, withoutFill } from './lib/looks';
import {
  arrangePages,
  draftPage,
  forgetChatPicks,
  isPageChanged,
  isSameBackground,
  pageOf,
  removePage,
  removePageAndChats,
  saveLook,
  savePage,
  tabSpot,
  backgroundOf,
  ownBackground,
  wearBackground,
  withDraftLook,
  withOwnBackground,
  type PageDraft,
  type Spot,
} from './lib/pages';
import { pageNameFor } from './lib/pageNames';
import { arrangeCards, foldersOn, moveCard, putInFolder, removeFolder, saveFolder, takeOut, togglePinned, type FilledFolder } from './lib/folders';
import { FolderSheets, type FolderAsk } from './components/FolderSheets';
import type { ChatRowActions } from './lib/chatRows';
import {
  draftsOf,
  editPlacesOf,
  fileOf,
  forgetFiles,
  isSamePlaces,
  placeNamedIn,
  placeOf,
  placesOf,
  shownInChat,
  wearPlace,
  withBackground,
  withPlaces,
  withShape,
  type PlaceDraft,
  type PlaceEdit,
  type PlacesEdit,
} from './lib/places';
import {
  cleanTheme,
  getDrawerParts,
  getMenuParts,
  isSameTheme,
  resolveColors,
  themeAttributes,
  themeStyle,
  type Arrangement,
} from './lib/theme';
import { chatPageLook, usesUpload } from './lib/own';
import { ownCss } from './lib/ownStyles';
import { isWindow, type PickPage } from './lib/parts';
import { themeCss } from './lib/partStyles';
import {
  addClip,
  addPlacePhoto,
  addUpload,
  clearUploads,
  findUpload,
  loadUploads,
  removeUpload,
  sweepUploads,
  useUploads,
  type Upload,
} from './lib/uploads';
import { Icon, IconSprite } from './components/Icons';
import { Sidebar } from './components/Sidebar';
import { MobileDock } from './components/MobileDock';
import { Area, Backdrop, LookContext, MenuCover } from './components/Covers';
import { HomeView } from './components/HomeView';
import { ChatView, type MessageAction } from './components/ChatView';
import { TabsView } from './components/TabsView';
import { CreateChatSheet } from './components/CreateChatSheet';
import { AddCharacterFlow, type AddCharacterMode } from './components/AddCharacterFlow';
import { IdeasSheet } from './components/IdeasSheet';
import { PhotoSource, type PhotoStep } from './components/PhotoSource';
import { QuickChatSheet } from './components/QuickChatSheet';
import { ShopSheets } from './components/ShopSheets';
import { AppDialogs } from './components/AppDialogs';
import { ChatPlacesSheet, PageBackgroundSheet, PlaceSheet } from './components/BackgroundSheet';
import { EditChatSheet } from './components/EditChatSheet';
import { BehaviorSheet } from './components/BehaviorSheet';
import { MemoriesSheet } from './components/MemoriesSheet';
import { PersonaSheet, type PersonaAsk, type PersonaStep } from './components/PersonaSheet';
import { ReportSheet } from './components/ReportSheet';
import { PageSheet } from './components/PageSheet';
import { LoginScreen } from './components/LoginScreen';
import { CustomizeSheet } from './components/CustomizeSheet';

const OWN_LOOK: Theme = {};

/** Puts one of the visitor's uploads behind everything. The background only names it. */
const wearUpload =
  ({ id, kind, tone }: Upload) =>
  (from: Theme): Theme =>
    cleanTheme({
      ...from,
      backgroundImage: undefined,
      looks: { ...from.looks, background: { ...from.looks?.background, fill: { kind, id, tone } } },
    });

/** What a new chat can have besides its characters and its scene. */
interface NewChatDetails {
  name?: string;
  tagline?: string;
  greetings?: string[];
  places?: ChatPlace[];
  /** Who the visitor plays as: a persona, or `INCOGNITO`. */
  personaId?: string;
}

/** How long a sent behavior takes to be applied. */
const APPLYING_MS = 3200;
/** How long a roll takes at least, so that its card does not only flash up. */
const ROLL_MS = 1100;

const NOBODY = 'Nobody is in this chat. Add a character in Edit Chat to get a reply.';
const NOT_KEPT = 'This browser has no room to keep it. It lasts until you close the page.';

/** Bare background: a right click on any of these opens its options. */
const BARE_BACKGROUND =
  '.home-layer, .home-scroll, .home-grid, .home-pages, .home-topbar, .home-search-wrap, .tab-layer, .tab-inner, .tab-head, .pf-pane, .chat-main, .msgs, .msgs-in, .chat-cast, .m, .empty-state';

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    setMatches(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

/** Leans the card under the pointer toward it. */
function useCardTilt(isOn: boolean) {
  useEffect(() => {
    if (!isOn) return;
    let card: HTMLElement | null = null;
    const level = () => {
      card?.style.removeProperty('--tilt-x');
      card?.style.removeProperty('--tilt-y');
    };
    const onMove = (e: PointerEvent) => {
      const next = e.target instanceof Element ? e.target.closest<HTMLElement>('.tile, .pf-cell') : null;
      if (next !== card) level();
      card = next;
      if (!card || e.pointerType === 'touch') return;
      const box = card.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - 0.5;
      const y = (e.clientY - box.top) / box.height - 0.5;
      card.style.setProperty('--tilt-x', `${(-y * 16).toFixed(1)}deg`);
      card.style.setProperty('--tilt-y', `${(x * 16).toFixed(1)}deg`);
    };
    document.addEventListener('pointermove', onMove);
    return () => {
      document.removeEventListener('pointermove', onMove);
      level();
    };
  }, [isOn]);
}

export function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [displayGems, setDisplayGems] = useState(state.gems);
  const [gemPulseKey, setGemPulseKey] = useState(0);

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [homeTopKey, setHomeTopKey] = useState(0);

  // Create Chat flow
  const [createOpen, setCreateOpen] = useState(false);
  const [createChars, setCreateChars] = useState<Character[]>([]);
  const [createPlaces, setCreatePlaces] = useState<PlaceDraft[]>([]);

  // A background in New chat or Edit chat: holds the unsaved one while its dialog is open
  const [placeEdit, setPlaceEdit] = useState<PlaceEdit | null>(null);
  // The same for all the backgrounds of the open chat
  const [placesEdit, setPlacesEdit] = useState<PlacesEdit | null>(null);

  // Add character flow (launched from CreateChat, QuickChat, or Profile)
  const [addCharMode, setAddCharMode] = useState<AddCharacterMode>('closed');
  const [addCharTarget, setAddCharTarget] = useState<
    'create' | 'quick' | 'profile' | 'edit-chat' | 'edit-character'
  >('create');

  /** What was dragged to another place in the menu, until Save or Reset. */
  const [arranged, setArranged] = useState<Arrangement>({});

  // Customize dialog: holds the unsaved look while it is open
  const [themeDraft, setThemeDraft] = useState<Theme | null>(null);
  const [isLeavingTheme, setIsLeavingTheme] = useState(false);
  /** Something on the page is being picked for Customize. */
  const [isPicking, setIsPicking] = useState(false);
  /** The saved look is on show for a moment, to compare the unsaved one with. */
  const [isComparing, setIsComparing] = useState(false);
  // Background picture sheet (right click on the background, or Customize)
  const [backgroundStep, setBackgroundStep] = useState<PhotoStep>('closed');
  const [generates, setGenerates] = useState<'image' | 'video'>('image');

  // New page, Edit page and the background of a page or tab: holds the unsaved one while it is open
  const [pageDraft, setPageDraft] = useState<PageDraft | null>(null);
  const [removePageId, setRemovePageId] = useState<string | null>(null);
  /** The folder that is open on the page, and the window about one. */
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [folderAsk, setFolderAsk] = useState<FolderAsk | null>(null);
  /** A chat that was asked for while there was no page to put it on. It opens once there is one. */
  const [waitingChat, setWaitingChat] = useState<{ characterId?: string; isRoll?: boolean } | null>(null);
  /** The card of Home that is being rolled. */
  const [rolling, setRolling] = useState<HomeTile | null>(null);

  // Quick Chat sheet (launched from a character in Profile)
  const [quickChatCharId, setQuickChatCharId] = useState<string | null>(null);

  // Shop / Pay sheets
  const [shopOpen, setShopOpen] = useState(false);
  const [selectedPack, setSelectedPack] = useState<GemPack | null>(null);
  const [pendingUnlock, setPendingUnlock] = useState<{ chatId: string; messageId: string } | null>(null);

  // Edit chat: the chat it is open for, who will be in it, its backgrounds, and the character being changed
  const [editChatId, setEditChatId] = useState<string | null>(null);
  const [behaviorChatId, setBehaviorChatId] = useState<string | null>(null);
  /** The chats whose behavior was just sent. It is applied on its own time, with that window open or not. */
  const [applyingChatIds, setApplyingChatIds] = useState<string[]>([]);
  const [memoriesChatId, setMemoriesChatId] = useState<string | null>(null);

  // Personas: what the window is open for, which step of it shows, and the one that is about to be removed
  const [personaAsk, setPersonaAsk] = useState<PersonaAsk | null>(null);
  const [personaStep, setPersonaStep] = useState<PersonaStep>('closed');
  const [removePersonaId, setRemovePersonaId] = useState<string | null>(null);

  /** The message a question is about: whether to remove it, to go back to it, or why it is reported. */
  const [messageAsk, setMessageAsk] = useState<{
    what: 'remove' | 'rewind' | 'report';
    chatId: string;
    messageId: string;
  } | null>(null);
  const [editCastIds, setEditCastIds] = useState<string[]>([]);
  const [editPlaces, setEditPlaces] = useState<PlaceDraft[]>([]);
  const [editCharId, setEditCharId] = useState<string | null>(null);
  /** What was typed there before pressing Reset or Duplicate, which save it first. */
  const [unsavedEdit, setUnsavedEdit] = useState<ChatEdit | null>(null);

  // Alerts, settings modals, lightbox
  const [removeChatId, setRemoveChatId] = useState<string | null>(null);
  const [removeCharId, setRemoveCharId] = useState<string | null>(null);
  const [restartChatId, setRestartChatId] = useState<string | null>(null);
  const [duplicateChatId, setDuplicateChatId] = useState<string | null>(null);
  const [settingsModal, setSettingsModal] = useState<
    'account' | 'language' | 'privacy' | 'help' | 'signout' | null
  >(null);
  const [lightboxItem, setLightboxItem] = useState<MediaItem | null>(null);

  // Status announcements (screen reader + brief banner)
  const [liveStatus, setLiveStatus] = useState('');
  const [bannerText, setBannerText] = useState('');
  const bannerTimerRef = useRef<number | null>(null);

  const isDesktop = useMediaQuery('(min-width: 840px) and (min-height: 520px)');
  const stateRef = useRef(state);
  stateRef.current = state;

  const activeChat = useMemo(
    () => (activeChatId ? state.chats.find((c) => c.id === activeChatId) ?? null : null),
    [activeChatId, state.chats],
  );

  const { pages, tabBackgrounds, openPageId } = state;
  const openPage = useMemo(() => pageOf(pages, openPageId), [openPageId, pages]);
  const setOpenPageId = useCallback((openPageId: string) => setState((prev) => ({ ...prev, openPageId })), []);
  /** Those of the open page, with who is in them. */
  const pageFolders = useMemo(() => foldersOn(openPage.id, state.tiles, state.folders), [openPage.id, state.folders, state.tiles]);
  const openFolder = pageFolders.find((f) => f.id === openFolderId);
  useEffect(() => setOpenFolderId(null), [openPage.id]);
  /** The page that the window about folders is for. A chat list shows the chats and folders of every page. */
  const askedPageId = useRef(openPage.id);
  if (folderAsk) {
    const asked = 'tileId' in folderAsk ? state.tiles.find((t) => t.id === folderAsk.tileId) : state.folders?.find((f) => f.id === folderAsk.folderId);
    askedPageId.current = asked?.pageId ?? openPage.id;
  }
  const askedPage = pageOf(pages, askedPageId.current);
  /** A chat that is made while a folder is open goes into it. */
  const madeIn = activeTab === 'home' ? openFolder : undefined;
  /** The saved look of the app. A page, a tab or a chat can have another background, for itself alone. */
  const app = useMemo(() => cleanTheme({ ...state.theme, ...arranged }), [arranged, state.theme]);
  const homeSpot: Spot = openPage.id || tabSpot('home');
  /** What fills the main area, where that is not a chat. */
  const frontSpot = activeTab === 'home' ? homeSpot : tabSpot(activeTab);
  const keptLooks = useMemo(() => {
    const places = [
      ...state.chats.flatMap((c) => c.places ?? []),
      ...(createOpen ? createPlaces : []),
      ...(editChatId ? editPlaces : []),
    ];
    return [
      state.theme,
      ...Object.values(tabBackgrounds ?? {}),
      ...pages.map((p) => p.background),
      ...places.map((p): Theme => ({ looks: { background: p.look } })),
    ].filter((t): t is Theme => !!t);
  }, [createOpen, createPlaces, editChatId, editPlaces, pages, state.chats, state.theme, tabBackgrounds]);

  const uploads = useUploads();
  /** The look of the app as it is on show: the one being picked, if there is one. */
  const theme = isComparing ? app : (themeDraft ?? app);
  // A background that is being picked for the app shows everywhere for that long.
  const isNewBackground = useMemo(() => !isSameBackground(theme, app), [app, theme]);
  // A chat with backgrounds of its own is at one of them.
  const place = useMemo(() => placeOf(activeChat), [activeChat, uploads]);
  const chatTheme = useMemo(() => {
    const isNew = isNewBackground || JSON.stringify(chatPageLook(theme)) !== JSON.stringify(chatPageLook(app));
    const shown = placesEdit ? placesEdit.places.find((p) => p.id === placesEdit.at) : isNew ? undefined : place;
    return shown ? wearPlace(theme, shown) : shownInChat(theme);
  }, [app, isNewBackground, place, placesEdit, theme, uploads]);
  const areas = useMemo(() => {
    const at = (spot: Spot) => {
      if (pageDraft && (pageDraft.isNew ? spot === homeSpot : spot === pageDraft.id)) return backgroundOf(pageDraft.look);
      return isNewBackground ? undefined : ownBackground({ pages, tabBackgrounds }, spot);
    };
    const wear = (own: Theme | undefined) => asShown(wearBackground(theme, own), theme);
    return { home: wear(at(homeSpot)), tab: wear(at(tabSpot(activeTab))), chat: asShown(chatTheme, theme) };
  }, [activeTab, chatTheme, homeSpot, isNewBackground, pageDraft, pages, tabBackgrounds, theme, uploads]);
  /** The same for the app itself: its menu and its windows. */
  const shellLook = useMemo(() => asShown(theme), [theme, uploads]);
  const front = activeChatId ? ('chat' as const) : activeTab === 'home' ? ('home' as const) : ('tab' as const);
  const isStill = useMediaQuery('(prefers-reduced-motion: reduce)');
  const moves = !isStill && state.settings.autoplayVideos;
  // The addresses of uploads come from outside the theme, so they count too.
  const shellTheme = useMemo(
    () => ({ style: themeStyle(shellLook, moves), ...themeAttributes(shellLook) }),
    [shellLook, moves, uploads],
  );
  const partCss = useMemo(
    () => themeCss(shellLook, moves, areas.chat) + ownCss(shellLook, moves),
    [areas, shellLook, moves, uploads],
  );
  const look = useMemo(() => ({ theme: shellLook, areas, moves, front }), [areas, front, moves, shellLook, uploads]);
  useCardTilt(optionOf('cards', theme.looks?.cards, 'hover') === 'tilt' && !isStill);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('reset')) clearUploads();
    else {
      const videos = [...allCharacters(state), ...state.personas].flatMap((c) => c.videoId ?? []);
      const backgrounds = state.chats.flatMap((c) => c.places ?? []).flatMap((p) => fileOf(p) ?? []);
      void loadUploads(new Set([...videos, ...backgrounds]));
    }
  }, []);

  // While a look is being changed, Undo and Cancel can still go back to a deleted file.
  const isChangingLook = !!(themeDraft || pageDraft || placeEdit || placesEdit);
  useEffect(() => {
    if (!isChangingLook) sweepUploads((id) => keptLooks.some((kept) => usesUpload(kept, id)));
  }, [isChangingLook, keptLooks, uploads]);

  // The browser's own bars and the page behind the app take the background of what is in front.
  const isSignedIn = !!state.account;
  const frontTheme = areas[front];
  useEffect(() => {
    const { background } = resolveColors(isSignedIn ? frontTheme : OWN_LOOK);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
    document.body.style.background = background;
  }, [frontTheme, isSignedIn]);

  // Animate displayed gem count smoothly
  const displayGemsRef = useRef(displayGems);
  displayGemsRef.current = displayGems;

  useEffect(() => {
    const target = state.gems;
    const from = displayGemsRef.current;
    if (from === target) return;

    setGemPulseKey((k) => k + 1);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayGems(target);
      return;
    }

    const start = performance.now();
    const dur = 560;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayGems(Math.round(from + (target - from) * eased));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state.gems]);

  const showBanner = useCallback((text: string) => {
    setLiveStatus(text);
    setBannerText(text);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setBannerText(''), 2600);
  }, []);

  // Persist state, and say so once when the browser has no room left for it
  const wasSavedRef = useRef(true);
  useEffect(() => {
    const isSaved = saveState(state);
    if (!isSaved && wasSavedRef.current) {
      showBanner('This browser is out of room. New changes are lost when you close the page.');
    }
    wasSavedRef.current = isSaved;
  }, [showBanner, state]);

  // Build character lookup map
  const charactersById = useMemo(() => {
    const map: Record<string, Character> = {};
    for (const c of state.previousUploads) map[c.id] = c;
    for (const c of state.characters) map[c.id] = c;
    return map;
  }, [state.characters, state.previousUploads]);
  const everyone = useMemo(() => Object.values(charactersById), [charactersById]);

  // The newest come first, until the visitor drags them into an order of their own.
  const recentChats = useMemo(
    () => [...state.chats].sort((a, b) => b.updatedAt - a.updatedAt),
    [state.chats],
  );
  const listedChats = useMemo(() => arrangeBy(recentChats, theme.chatOrder), [recentChats, theme.chatOrder]);
  /** The visitor's own, as every list shows them: pinned ones first. */
  const listCharacters = useCallback(
    (order: string[] | undefined) => pinnedFirst(arrangeBy(state.characters, order)),
    [state.characters],
  );
  const listedCharacters = useMemo(() => listCharacters(theme.characterOrder), [listCharacters, theme.characterOrder]);

  const editedChat = useMemo(
    () => (editChatId ? state.chats.find((c) => c.id === editChatId) ?? null : null),
    [editChatId, state.chats],
  );
  const editCast = editCastIds.flatMap((id) => charactersById[id] ?? []);

  const removeChat = useMemo(
    () => (removeChatId ? state.chats.find((c) => c.id === removeChatId) ?? null : null),
    [removeChatId, state.chats],
  );

  const restartChat = useMemo(
    () => (restartChatId ? state.chats.find((c) => c.id === restartChatId) ?? null : null),
    [restartChatId, state.chats],
  );

  const duplicateChat = useMemo(
    () => (duplicateChatId ? state.chats.find((c) => c.id === duplicateChatId) ?? null : null),
    [duplicateChatId, state.chats],
  );

  const currentSilhouette = SILHOUETTES[state.silIndex % SILHOUETTES.length];
  const bumpSilhouette = useCallback(() => {
    setState((prev) => ({ ...prev, silIndex: prev.silIndex + 1 }));
  }, []);

  /** False once the chat was removed or restarted while a reply was on its way. */
  const hasMessage = useCallback(
    (chatId: string, messageId: string) =>
      !!stateRef.current.chats
        .find((c) => c.id === chatId)
        ?.messages.some((m) => m.id === messageId),
    [],
  );

  // Stream a character message character-by-character: a new one, or in place of what this one said
  const streamCharacterMessage = useCallback(
    (chatId: string, characterId: string, fullText: string, onDone?: () => void, inPlaceOf?: string) => {
      const msgId = inPlaceOf ?? `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const waiting: ChatMessage = { id: msgId, role: 'character', characterId, typing: true, pending: fullText };
      /** The lists show the last message, so another one leaves them as they are. */
      const listed = (chat: ChatThread) =>
        chat.messages.at(-1)?.id === msgId
          ? { preview: formatPreview(charName, fullText), updatedAt: Date.now() }
          : undefined;
      const charName = charactersById[characterId]?.name ?? 'Character';
      setLiveStatus(`${charName} is replying`);

      // Add typing indicator
      setState((prev) => ({
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                messages: inPlaceOf
                  ? c.messages.map((m) => (m.id === msgId ? waiting : m))
                  : [...c.messages, waiting],
              }
            : c,
        ),
      }));

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.setTimeout(() => {
        if (!hasMessage(chatId, msgId)) return;
        if (reduced) {
          setState((prev) => ({
            ...prev,
            chats: prev.chats.map((c) =>
              c.id === chatId
                ? {
                    ...c,
                    ...listed(c),
                    messages: c.messages.map((m) =>
                      m.id === msgId
                        ? { id: msgId, role: 'character', characterId, text: fullText }
                        : m,
                    ),
                  }
                : c,
            ),
          }));
          setLiveStatus(`${charName} replied`);
          onDone?.();
          return;
        }

        let count = 0;
        // Long greetings come in faster, so none takes more than a few seconds.
        const stepSize = Math.max(3, Math.ceil(fullText.length / 160));
        const timer = window.setInterval(() => {
          if (!hasMessage(chatId, msgId)) {
            window.clearInterval(timer);
            return;
          }
          count = Math.min(fullText.length, count + stepSize);
          const done = count >= fullText.length;
          setState((prev) => ({
            ...prev,
            chats: prev.chats.map((c) =>
              c.id === chatId
                ? {
                    ...c,
                    ...(done && listed(c)),
                    messages: c.messages.map((m) =>
                      m.id === msgId
                        ? {
                            id: msgId,
                            role: 'character',
                            characterId,
                            text: fullText.slice(0, count),
                            streaming: !done,
                            pending: done ? undefined : fullText,
                          }
                        : m,
                    ),
                  }
                : c,
            ),
          }));
          if (done) {
            window.clearInterval(timer);
            setLiveStatus(`${charName} replied`);
            onDone?.();
          }
        }, 28);
      }, reduced ? 120 : 680);
    },
    [charactersById, hasMessage],
  );

  // Generate photo or video inside chat
  const triggerMediaInChat = useCallback(
    (chatId: string, characterId: string, kind: 'photo' | 'video') => {
      const cost = kind === 'photo' ? COST.photo : COST.video;
      const ch = charactersById[characterId];
      if (!ch) return;
      const charName = ch.name;
      const photoSrc = ch.photo;
      const msgId = `med-msg-${Date.now()}`;
      const mediaId = `med-${Date.now()}`;

      const initialMedia: NonNullable<ChatMessage['media']> =
        kind === 'photo'
          ? {
              id: mediaId,
              kind: 'photo',
              src: photoSrc,
              alt: `Photo from ${charName}`,
              status: 'generating',
              cost,
            }
          : {
              id: mediaId,
              kind: 'video',
              src: ASSETS.clip,
              poster: photoSrc,
              alt: `Video from ${charName}`,
              status: 'generating',
              cost,
              duration: '0:06',
            };

      setState((prev) => ({
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                messages: [
                  ...c.messages,
                  { id: msgId, role: 'character', characterId, media: initialMedia },
                ],
              }
            : c,
        ),
      }));

      window.setTimeout(() => {
        // Nothing to pay for once the chat is gone.
        if (!hasMessage(chatId, msgId)) return;
        const canAfford = stateRef.current.gems >= cost;
        setState((prev) => {
          const affordable = prev.gems >= cost;
          const nextGems = affordable ? prev.gems - cost : prev.gems;
          const nextStatus = affordable ? 'done' : 'locked';
          const nextMedia: MediaItem[] = affordable
            ? [
                {
                  id: mediaId,
                  kind,
                  src: initialMedia.src,
                  thumb: photoSrc,
                  alt: initialMedia.alt,
                  duration: kind === 'video' ? '0:06' : undefined,
                  characterName: charName,
                },
                ...prev.media,
              ]
            : prev.media;

          return {
            ...prev,
            gems: nextGems,
            media: nextMedia,
            chats: prev.chats.map((c) =>
              c.id === chatId
                ? {
                    ...c,
                    // The lists show the last message, which can be a later one by now.
                    ...(c.messages.at(-1)?.id === msgId && {
                      preview: `${charName}: Sent a ${kind}`,
                      updatedAt: Date.now(),
                    }),
                    messages: c.messages.map((m) =>
                      m.id === msgId && m.media
                        ? { ...m, media: { ...m.media, status: nextStatus } }
                        : m,
                    ),
                  }
                : c,
            ),
          };
        });

        if (!canAfford) {
          setLiveStatus(`${kind === 'photo' ? 'Photo' : 'Video'} locked. Get more gems to unlock.`);
        } else {
          setLiveStatus(`${kind === 'photo' ? 'Photo' : 'Video'} ready`);
        }
      }, 1500);
    },
    [charactersById, hasMessage],
  );

  // Unlock an existing locked media card
  const handleUnlockMedia = useCallback(
    (chatId: string, messageId: string) => {
      const chat = stateRef.current.chats.find((c) => c.id === chatId);
      const msg = chat?.messages.find((m) => m.id === messageId);
      if (!msg?.media || msg.media.status !== 'locked') return;
      const cost = msg.media.cost;
      if (stateRef.current.gems < cost) {
        setPendingUnlock({ chatId, messageId });
        setShopOpen(true);
        return;
      }
      const ch = msg.characterId ? charactersById[msg.characterId] : undefined;
      const charName = ch?.name ?? 'Character';
      const med = msg.media;

      setState((prev) => ({
        ...prev,
        gems: prev.gems - cost,
        media: [
          {
            id: med.id,
            kind: med.kind,
            src: med.src,
            thumb: med.poster ?? med.src,
            alt: med.alt,
            duration: med.duration,
            characterName: charName,
          },
          ...prev.media,
        ],
        chats: prev.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === messageId && m.media
                    ? { ...m, media: { ...m.media, status: 'done' } }
                    : m,
                ),
              }
            : c,
        ),
      }));
      setPendingUnlock(null);
      setLiveStatus(`Unlocked ${med.kind} for ${cost} gems`);
    },
    [charactersById],
  );

  // Send user message in active chat
  const handleSendMessage = useCallback(
    (chatId: string, text: string) => {
      const chat = stateRef.current.chats.find((c) => c.id === chatId);
      if (!chat) return;
      const message: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text };

      setState((prev) => ({
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                preview: text,
                updatedAt: Date.now(),
                // Naming one of its places goes there.
                placeAt: placeNamedIn(text, c.places) ?? c.placeAt,
                memories: rememberFrom(c.memories, message),
                messages: [...c.messages, message],
              }
            : c,
        ),
      }));
      if (rememberFrom(chat.memories, message).length > (chat.memories?.length ?? 0)) showBanner('Added to memories.');

      if (chat.characterIds.length === 0) {
        showBanner(NOBODY);
        return;
      }
      const turnIndex = chat.messages.filter((m) => m.role === 'user').length;
      const speakerId = chat.characterIds[turnIndex % chat.characterIds.length];
      const speaker = charactersById[speakerId] ?? stateRef.current.characters[0];
      if (!speaker) return;

      const reply = generateReply(speaker, text, turnIndex, chat.characterIds.length > 1, chat.messages);
      streamCharacterMessage(chatId, speaker.id, reply.text, () => {
        if (reply.mediaKind) {
          triggerMediaInChat(chatId, speaker.id, reply.mediaKind);
        }
      });
    },
    [charactersById, showBanner, streamCharacterMessage, triggerMediaInChat],
  );

  /** Lets a character say something else in place of one of their messages. */
  const handleRefreshMessage = useCallback(
    (chatId: string, messageId: string) => {
      const chat = stateRef.current.chats.find((c) => c.id === chatId);
      const message = chat?.messages.find((m) => m.id === messageId);
      const speaker = message?.characterId ? charactersById[message.characterId] : undefined;
      if (!chat || !message || !speaker || message.typing || message.streaming) return;
      streamCharacterMessage(chatId, speaker.id, anotherLine(chat, message, speaker), undefined, messageId);
    },
    [charactersById, streamCharacterMessage],
  );

  // Request photo or video directly from composer button
  const handleRequestMedia = useCallback(
    (chatId: string, kind: 'photo' | 'video') => {
      if (stateRef.current.chats.find((c) => c.id === chatId)?.characterIds.length === 0) {
        showBanner(NOBODY);
        return;
      }
      const prompt =
        kind === 'photo'
          ? 'Send me a photo right now'
          : 'Send me a quick video right now';
      handleSendMessage(chatId, prompt);
    },
    [handleSendMessage, showBanner],
  );

  // Open an existing chat
  const handleOpenChat = useCallback((chatId: string) => {
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => (c.id === chatId ? { ...c, unread: 0 } : c)),
    }));
    setActiveChatId(chatId);
    const tile = stateRef.current.tiles.find((t) => t.chatId === chatId);
    if (tile) setOpenPageId(tile.pageId);
    setDrawerOpen(false);
  }, []);

  // Back from a chat: what it was opened from is still there under it, scrolled as it was.
  const handleCloseChat = useCallback(() => {
    setActiveChatId(null);
    setDrawerOpen(false);
  }, []);

  // Select top-level tab. Home has no bottom, so tapping it again goes to the top.
  const handleSelectTab = useCallback((tab: TabId) => {
    if (tab === 'home' && activeTab === 'home' && !activeChatId) {
      setOpenFolderId(null);
      setHomeTopKey((k) => k + 1);
    }
    setActiveChatId(null);
    setDrawerOpen(false);
    setActiveTab(tab);
    if (tab === 'profile') {
      bumpSilhouette();
    }
  }, [activeChatId, activeTab, bumpSilhouette]);

  // Open one of the pages. The one that is open goes to the top.
  const handleSelectPage = useCallback((pageId: string) => {
    if (activeTab === 'home' && !activeChatId && pageId === openPage.id) {
      setHomeTopKey((k) => k + 1);
    }
    setOpenFolderId(null);
    setOpenPageId(pageId);
    setActiveChatId(null);
    setDrawerOpen(false);
    setActiveTab('home');
  }, [activeChatId, activeTab, openPage.id]);

  // Open the Create Chat sheet, or the Quick Chat one for a character
  const openNewChat = useCallback(({ characterId }: { characterId?: string }) => {
    bumpSilhouette();
    if (characterId) {
      setQuickChatCharId(characterId);
      return;
    }
    setCreateChars([]);
    setCreatePlaces([]);
    setCreateOpen(true);
  }, [bumpSilhouette]);

  // Create a brand new chat (from CreateChatSheet or QuickChatSheet)
  const createNewChatWith = useCallback(
    (
      chars: Character[],
      sceneText: string,
      {
        name = '',
        tagline: typed = '',
        greetings = [],
        places = [],
        personaId,
      }: NewChatDetails = {},
    ) => {

      const id = `chat-${Date.now()}`;
      const tileId = `tl-${Date.now()}`;
      // The suggested name goes on changing with who is in the chat, also when it was said yes to.
      const label = name && name !== nameByCast(chars) ? typedName(name) : formatTileLabel(chars.map((c) => c.name));
      const fromScene = name ? '' : sceneTitle(sceneText);
      const title = fromScene || label;
      const isNameTitle = !fromScene;

      const tagline = typed || chatTagline(chars, sceneText);

      const newChat: ChatThread = {
        id,
        title,
        isNameTitle,
        characterIds: chars.map((c) => c.id),
        avatars: chars.slice(0, 2).map((c) => c.face),
        scene: sceneText,
        places: places.length > 0 ? places : undefined,
        personaId,
        memories: [],
        tagline,
        isTaglineSet: typed ? true : undefined,
        greetings: greetings.length > 0 ? greetings : undefined,
        preview: `${chars[0].name}: Starting scene...`,
        updatedAt: Date.now(),
        homeTileId: tileId,
        messages: [],
      };

      const newTile: HomeTile = {
        id: tileId,
        chatId: id,
        characterIds: chars.map((c) => c.id),
        photos: chars.map((c) => c.photo),
        label,
        isGroup: chars.length > 1,
        groupCount: chars.length > 1 ? chars.length : undefined,
        tagline,
        pageId: openPage.id,
      };

      // Each chat with a character takes their next opening.
      const openingFor = (char: Character, isSecondInGroup: boolean) => {
        const lines = openingLines(char, sceneText, isSecondInGroup);
        const chatsBefore = stateRef.current.chats.filter((c) => c.characterIds.includes(char.id));
        return lines[chatsBefore.length % lines.length];
      };
      // Greetings that were typed for this chat open it alone, the first one now.
      const [greeting] = greetings;
      const firstLine = greeting || openingFor(chars[0], false);
      const secondLine = chars.length > 1 && !greeting ? openingFor(chars[1], true) : '';

      setState((prev) => {
        const next = { ...prev, gems: prev.gems - COST.create, chats: [newChat, ...prev.chats], tiles: [newTile, ...prev.tiles] };
        return madeIn ? putInFolder(next, [tileId], madeIn.id, true) : next;
      });

      setCreateOpen(false);
      setQuickChatCharId(null);
      setActiveChatId(id);
      setActiveTab('home');

      // Stream opening line(s)
      streamCharacterMessage(id, chars[0].id, firstLine, () => {
        if (secondLine) streamCharacterMessage(id, chars[1].id, secondLine);
      });
    },
    [madeIn?.id, openPage.id, streamCharacterMessage],
  );

  /** Opens the shop when there are too few gems for a new chat. */
  const canPayForChat = () => {
    if (state.gems >= COST.create) return true;
    showBanner(`You need ${moreGems(COST.create - state.gems)} to start a chat.`);
    setShopOpen(true);
    return false;
  };

  /** The last step of a new chat asks who the visitor plays as in it. */
  const handleStartChat = (chars: Character[], sceneText: string, details: NewChatDetails = {}) => {
    if (chars.length === 0 || !canPayForChat()) return;
    askPersona({
      for: 'start',
      start: (personaId) => createNewChatWith(chars, sceneText, { ...details, personaId }),
    });
  };

  // Personas
  const askPersona = (ask: PersonaAsk) => {
    if (ask.for !== 'form' || !ask.personaId) bumpSilhouette();
    setPersonaAsk(ask);
    setPersonaStep(ask.for === 'form' ? 'form' : 'pick');
  };

  /** The photo steps sit on top of the form, and the form comes from the list, unless only it was asked for. */
  const handlePersonaBack = () =>
    setPersonaStep((step) =>
      step === 'source' || step === 'generate' ? 'form' : step === 'form' && personaAsk?.for !== 'form' ? 'pick' : 'closed',
    );

  const handlePickPersona = (personaId: string) => {
    const name = [INCOGNITO, ...state.personas].find((p) => p.id === personaId)?.name;
    if (!name) return;
    // A photo generated for a new persona can have used up what the chat costs.
    if (personaAsk?.for === 'start' && !canPayForChat()) return;
    setPersonaStep('closed');
    if (personaAsk?.for === 'start') {
      personaAsk.start(personaId);
    } else if (personaAsk?.for === 'chat') {
      const { chatId } = personaAsk;
      setState((prev) => ({ ...prev, chats: prev.chats.map((c) => (c.id === chatId ? { ...c, personaId } : c)) }));
      showBanner(`You play as ${name} here.`);
    } else {
      setState((prev) => ({ ...prev, defaultPersonaId: personaId }));
      showBanner(`${name} is the default for all chats.`);
    }
  };

  const handleSavePersona = (persona: Persona, isDefault: boolean) => {
    const isNew = !state.personas.some((p) => p.id === persona.id);
    setState((prev) => savePersona(prev, persona, isDefault));
    // One that was made to be the default is all that was asked for.
    const isDone = personaAsk?.for === 'form' || (personaAsk?.for === 'default' && isDefault);
    setPersonaStep(isDone ? 'closed' : 'pick');
    if (isDone) showBanner(isNew ? `Added ${persona.name} to your personas.` : `Saved ${persona.name}.`);
  };

  const handleToggleDefaultPersona = (personaId: string) =>
    setState((prev) => ({
      ...prev,
      defaultPersonaId: prev.defaultPersonaId === personaId ? undefined : personaId,
    }));

  const handleConfirmRemovePersona = (personaId: string) => {
    const gone = state.personas.find((p) => p.id === personaId);
    setState((prev) => removePersona(prev, personaId));
    if (gone?.videoId) removeUpload(gone.videoId);
    setRemovePersonaId(null);
    // It can be removed from its form too, which then has nothing left to change.
    setPersonaStep((step) => (step === 'closed' || personaAsk?.for === 'form' ? 'closed' : 'pick'));
    showBanner(`Removed ${gone?.name}.`);
  };

  // Backgrounds of a chat. A new one starts with the colour of the app.
  const openPlace = (on: PlaceEdit['on'], id?: string, file?: File) => {
    const from = (on === 'edit' ? editPlaces : createPlaces).find((p) => p.id === id);
    const look = wearPlace(app, from ?? { name: '' });
    setPlaceEdit({ on, id: id ?? nextId(), isNew: !from, look, start: look, file });
  };

  const handleSavePlace = async () => {
    if (!placeEdit) return;
    const { on, id, look } = placeEdit;
    const [places, put] = on === 'edit' ? [editPlaces, setEditPlaces] : [createPlaces, setCreatePlaces];
    const from = places.find((p) => p.id === id) ?? { id, name: '' };
    const next = await withShape(withBackground(from, look, app));
    put((prev) => (prev.some((p) => p.id === id) ? prev.map((p) => (p.id === id ? next : p)) : [...prev, next]));
    setPlaceEdit(null);
  };

  // All the backgrounds of the open chat at once. The one that is open shows behind the dialog.
  const dressPlace = <T extends ChatPlace>(from: T, update: (now: Theme) => Theme): T =>
    withBackground(from, update(wearPlace(app, from)), app);
  const dressIn = (places: PlaceDraft[], id: string, update: (now: Theme) => Theme) =>
    places.map((p) => (p.id === id ? dressPlace(p, update) : p));

  /** For a chat without any too, so a right click in a chat never changes its page. */
  const handleOpenChatPlaces = async (chat: ChatThread) => {
    let shown = shownInChat(app);
    // A picture that was generated for the app is in its look itself. A chat keeps one as a file.
    if (!chat.places && shown.backgroundImage) {
      const { upload } = await addPlacePhoto(shown.backgroundImage);
      shown = wearUpload(upload)(shown);
    }
    setPlacesEdit(editPlacesOf(chat, shown, app));
  };

  const handleOpenChatPlace = (id?: string, file?: File) => {
    const added = id ? undefined : dressPlace({ id: nextId(), name: '' }, (now) => now);
    setPlacesEdit(
      (prev) => prev && { ...prev, places: added ? [...prev.places, added] : prev.places, at: added?.id ?? id, file },
    );
  };

  const handleChangeChatPlace = (id: string, update: (now: Theme) => Theme) =>
    setPlacesEdit((prev) => prev && { ...prev, places: dressIn(prev.places, id, update) });

  /** Resolves to the chats as they are then. */
  const keepChatPlaces = async (chatId: string, drafts: PlaceDraft[], atId?: string) => {
    const kept = placesOf(await Promise.all(drafts.map(withShape)), atId);
    const keep = (chats: ChatThread[]) => chats.map((c) => (c.id === chatId ? { ...c, ...kept } : c));
    setState((prev) => ({ ...prev, chats: keep(prev.chats) }));
    return keep(stateRef.current.chats);
  };

  const handleSaveChatPlaces = async () => {
    if (!placesEdit) return;
    const { chatId, places, start, at } = placesEdit;
    const before = stateRef.current.chats.find((c) => c.id === chatId)?.places ?? start;
    forgetFiles(before, await keepChatPlaces(chatId, places, at));
    setPlacesEdit(null);
    showBanner('Backgrounds saved.');
  };

  const arePlacesChanged = !!placesEdit && !isSamePlaces(placesEdit.places, placesEdit.start);

  // Each is shown in the shape of its picture, which is read once it has another one.
  const unshaped = placesEdit?.places.filter((p) => !p.ratio).flatMap((p) => findUpload(p.look?.fill)?.id ?? []).join();
  useEffect(() => {
    if (!placesEdit || !unshaped) return;
    let isOn = true;
    void Promise.all(placesEdit.places.map(withShape)).then((read) => {
      if (!isOn) return;
      const ratioOf = (p: PlaceDraft) => read.find((r) => r.id === p.id && fileOf(r) === fileOf(p))?.ratio;
      setPlacesEdit(
        (prev) => prev && { ...prev, places: prev.places.map((p) => (p.ratio ? p : { ...p, ratio: ratioOf(p) })) },
      );
    });
    return () => {
      isOn = false;
    };
  }, [unshaped]);

  const handlePay = useCallback((cost: number) => {
    setState((prev) => ({ ...prev, gems: prev.gems - cost }));
  }, []);

  // Add Character flow callbacks
  const handleCharacterCreated = useCallback(
    (char: Character) => {
      setState((prev) => ({
        ...prev,
        characters: [char, ...prev.characters.filter((c) => c.id !== char.id)],
        previousUploads: [char, ...prev.previousUploads.filter((c) => c.id !== char.id)],
      }));
      bumpSilhouette();
      if (addCharTarget === 'create') {
        setCreateChars((prev) => [...prev, char].slice(0, MAX_CHAT_CHARACTERS));
      } else if (addCharTarget === 'quick') {
        setQuickChatCharId(char.id);
      } else if (addCharTarget === 'edit-chat') {
        setEditCastIds((prev) => [...prev, char.id].slice(0, MAX_CHAT_CHARACTERS));
      } else {
        showBanner(`Added ${char.name} to your characters.`);
      }
      setAddCharMode('closed');
    },
    [addCharTarget, bumpSilhouette, showBanner],
  );

  // Customize dialog
  const handleOpenCustomize = useCallback(() => {
    setThemeDraft(app);
  }, [app]);

  /** The windows that are up to pick from, and the menu on phones. */
  const closeWindows = useCallback(() => {
    setDrawerOpen(false);
    setCreateOpen(false);
    setEditChatId(null);
    setAddCharMode('closed');
    setShopOpen(false);
  }, []);

  /** While something is picked for Customize, its bar turns the pages. */
  const handlePickPage = (page: PickPage) => {
    closeWindows();
    setDrawerOpen(page === 'menu');
    if (page === 'menu') return;
    if (isWindow(page)) {
      setActiveChatId(null);
      setActiveTab('home');
    }
    if (page === 'new-chat') {
      openNewChat({});
      // Someone is in it, so that can be picked too.
      setCreateChars(state.characters.slice(0, 1));
    } else if (page === 'edit-chat') {
      if (state.chats[0]) handleOpenEditChat(state.chats[0].id);
    } else if (page === 'new-character') {
      setAddCharTarget('profile');
      setAddCharMode('form');
    } else if (page === 'get-gems') {
      setShopOpen(true);
    }
    if (isWindow(page)) return;
    const chat = page === 'conversation' ? (activeChat ?? state.chats[0]) : undefined;
    setActiveChatId(chat?.id ?? null);
    // A chat takes its page along, for when Customize is closed on it.
    setOpenPageId(state.tiles.find((t) => t.chatId === chat?.id)?.pageId ?? openPage.id);
    if (page !== 'conversation') setActiveTab(page);
  };
  const handlePicking = useCallback((next: boolean) => {
    setIsPicking(next);
    setIsComparing(false);
    closeWindows();
  }, [closeWindows]);

  const handleDiscardTheme = useCallback(() => {
    // What a chat without backgrounds started from is no chat's file unless it was saved.
    forgetFiles(placesEdit?.start, stateRef.current.chats);
    setIsPicking(false);
    setIsLeavingTheme(false);
    setThemeDraft(null);
    setPageDraft(null);
    setPlaceEdit(null);
    setPlacesEdit(null);
    setWaitingChat(null);
  }, [placesEdit]);

  /** Cancel, a click outside and Escape all come here, so none loses changes. */
  const handleCancelTheme = useCallback(() => {
    const isChanged = placesEdit
      ? arePlacesChanged
      : placeEdit
        ? !isSameTheme(asShown(placeEdit.look), asShown(placeEdit.start))
        : pageDraft
          ? isPageChanged(pageDraft)
          : themeDraft && !isSameTheme(asShown(themeDraft), asShown(app));
    if (isChanged) setIsLeavingTheme(true);
    else handleDiscardTheme();
  }, [app, arePlacesChanged, handleDiscardTheme, pageDraft, placeEdit, placesEdit, themeDraft]);

  /** The page or tab a look is picked on, which shows its background from then on. A chat goes back to its own. */
  const pickedOn = activeChatId ? undefined : frontSpot;

  const handleSaveTheme = useCallback(() => {
    if (!themeDraft) return;
    setState((prev) => saveLook(prev, themeDraft, pickedOn));
    setArranged({});
    setThemeDraft(null);
    if (isPicking) handlePicking(false);
    showBanner('Your look is saved.');
  }, [handlePicking, isPicking, pickedOn, showBanner, themeDraft]);

  const handleApplyStyle = useCallback((next: Theme) => {
    setState((prev) => saveLook({ ...prev, gems: prev.gems - COST.style }, next, pickedOn));
    setThemeDraft(next);
    setArranged({});
    // Applying saves, so there is nothing left to ask about.
    setIsLeavingTheme(false);
  }, [pickedOn]);

  const handleGenerateBackground = useCallback((kind: 'image' | 'video') => {
    setGenerates(kind);
    setBackgroundStep('generate');
  }, []);

  /** Gems were spent on it, so it is kept at once. It takes the place of a gradient or an upload. */
  const keepGenerated = (wear: (from: Theme) => Theme) => {
    setBackgroundStep('closed');
    if (placeEdit) {
      // In New chat and Edit chat it is kept with the rest of the form. Leaving it asks first.
      setPlaceEdit((prev) => prev && { ...prev, look: wear(prev.look) });
      return;
    }
    if (placesEdit?.at) {
      const { chatId, at, startAt } = placesEdit;
      const start = dressIn(placesEdit.start, at, wear);
      setPlacesEdit((prev) => prev && { ...prev, places: dressIn(prev.places, at, wear), start });
      // A background that was only added now is kept with the others. Leaving them asks first.
      if (start.some((p) => p.id === at)) void keepChatPlaces(chatId, start, startAt);
      return;
    }
    if (pageDraft) {
      // A new page is not there to keep it on yet. Leaving it asks first.
      const { id, isNew } = pageDraft;
      const start = isNew ? pageDraft.start : { ...pageDraft.start, look: wear(pageDraft.start.look), isOwn: true };
      setPageDraft((prev) => prev && { ...withDraftLook(prev, wear), start });
      if (!isNew) setState((prev) => withOwnBackground(prev, id, backgroundOf(start.look)));
      return;
    }
    setThemeDraft((prev) => prev && wear(prev));
    setState((prev) => saveLook(prev, wear(cleanTheme(prev.theme)), pickedOn));
  };

  const handleGeneratedUpload = (upload: Upload) => keepGenerated(wearUpload(upload));

  const handleGeneratedImage = async (backgroundImage: string) => {
    if (!placeEdit && !placesEdit) {
      keepGenerated((from) => cleanTheme({ ...withoutFill(from, 'background'), backgroundImage }));
      return;
    }
    const { upload, isKept } = await addPlacePhoto(backgroundImage);
    if (!isKept) showBanner(NOT_KEPT);
    handleGeneratedUpload(upload);
  };

  const makeBackgroundVideo = async (reference: Reference | undefined, description: string, signal: AbortSignal) => {
    const owner = placeEdit || placesEdit ? 'place' : undefined;
    const { upload, isKept } = reference?.video
      ? await addUpload(reference.video, owner)
      : await addClip(await makeClip(reference?.src, sceneColors(description), signal, !owner), owner);
    if (!isKept) showBanner(NOT_KEPT);
    return upload;
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    if (!(e.target instanceof Element) || !e.target.matches(BARE_BACKGROUND)) return;
    e.preventDefault();
    if (activeChat) {
      void handleOpenChatPlaces(activeChat);
      return;
    }
    setPageDraft(draftSpot(frontSpot, openPage.name, true));
  };

  // Pages, and the backgrounds of tabs. One without a background of its own has the app's.
  const draftSpot = (id: Spot, name: string, isBackgroundOnly?: boolean) => {
    const own = ownBackground(state, id);
    return draftPage({ id, isNew: false, name, look: wearBackground(app, own), isOwn: !!own, isBackgroundOnly });
  };

  /** The first page takes over the background of a Home that had no page. */
  const handleNewPage = () => {
    const own = pages.length > 0 ? undefined : ownBackground(state, tabSpot('home'));
    const look = wearBackground(app, own);
    setPageDraft(draftPage({ id: `page-${Date.now()}`, isNew: true, name: '', look, isOwn: !!own }));
  };

  /** Back to the background of the app. */
  const handleFollowApp = () => setPageDraft((prev) => prev && { ...prev, look: app, isOwn: false });

  /** A chat needs a page to be on, so without one the page comes first. */
  const handleNewChat = (characterId?: string) => {
    if (pages.length > 0) {
      openNewChat({ characterId });
      return;
    }
    setWaitingChat({ characterId });
    handleNewPage();
  };

  const handleEditPage = (pageId: string) => {
    const page = pages.find((p) => p.id === pageId);
    if (!page) return;
    setPageDraft(draftSpot(pageId, page.name));
  };

  /** For a new page without a name. */
  const sparePageName = pageNameFor(pages, openPage.id);

  const pageNote =
    pages.length > 0
      ? undefined
      : [
          waitingChat && 'You have no pages. Make one first, and your new chat goes on it.',
          state.tiles.length > 0 && 'The chats you already have go on it too.',
        ]
          .filter(Boolean)
          .join(' ');

  const handleSavePage = () => {
    if (!pageDraft) return;
    const draft = { ...pageDraft, name: pageDraft.name.trim() || sparePageName };
    setState((prev) => savePage(prev, draft));
    setPageDraft(null);
    if (draft.isNew) handleSelectPage(draft.id);
    if (waitingChat?.isRoll) void roll(draft.id);
    else if (waitingChat) openNewChat(waitingChat);
    setWaitingChat(null);
    showBanner(draft.isNew ? `${draft.name} is ready.` : draft.isBackgroundOnly ? 'Background saved.' : 'Page saved.');
  };

  const chatsOnPage = (pageId: string | null) => state.tiles.filter((t) => t.pageId === pageId).length;
  /** The page goes, and its chats to another. */
  const handleTransferPage = (pageId: string, toId?: string) => {
    const [moved, to] = [chatsOnPage(pageId), pages.find((p) => p.id === toId)];
    setState((prev) => removePage(prev, pageId, toId));
    setRemovePageId(null);
    setPageDraft(null);
    showBanner(`Page removed.${to ? ` ${moved === 1 ? '1 chat is' : `${moved} chats are`} on ${to.name} now.` : ''}`);
  };
  /** The page goes, and its chats with it. */
  const handleRemovePage = (pageId: string) => {
    const before = stateRef.current;
    const { chats: left } = removePageAndChats(before, pageId);
    const gone = before.chats.filter((c) => !left.includes(c));
    const isGone = (id: string | null) => gone.some((c) => c.id === id);
    setState((prev) => removePageAndChats(prev, pageId));
    gone.forEach((c) => forgetFiles(c.places, left));
    if (isGone(activeChatId)) setActiveChatId(null);
    if (isGone(editChatId)) setEditChatId(null);
    setRemovePageId(null);
    setPageDraft(null);
    showBanner(gone.length > 0 ? `Page and ${gone.length === 1 ? '1 chat' : `${gone.length} chats`} removed.` : 'Page removed.');
  };

  const handleReorderPages = (order: string[], movedId: string) => {
    // Until a page is picked the first one is open, and it stays open when another comes first.
    setState((prev) => ({ ...prev, openPageId: openPage.id, pages: arrangePages(prev.pages, order) }));
    const name = pages.find((p) => p.id === movedId)?.name;
    setLiveStatus(`${name} is now ${order.indexOf(movedId) + 1} of ${order.length}.`);
  };

  /** Dropped under Chats, where it is kept at once. In the menu it waits for Save. */
  const handleReorderChats = (order: string[], note: string) => {
    // Hidden ones are not among them, and keep their places.
    const all = mergeOrder(arrangeBy(recentChats, theme.chatOrder).map((c) => c.id), order);
    setState((prev) => ({ ...prev, theme: { ...prev.theme, chatOrder: all } }));
    setArranged(({ chatOrder: _, ...rest }) => rest);
    setLiveStatus(note);
  };

  const handleReorderTiles = (order: string[], movedId: string) => {
    setState((prev) => arrangeCards(prev, order));
    const label = state.tiles.find((t) => t.id === movedId)?.label ?? pageFolders.find((f) => f.id === movedId)?.title;
    setLiveStatus(`${label} is now ${order.indexOf(movedId) + 1} of ${order.length}.`);
  };

  /** Kept as soon as one is dropped, as tiles are. An order from the menu that waits for Save is part of what was on show. */
  const handleReorderCharacters = (order: string[], movedId: string) => {
    setState((prev) => ({ ...prev, theme: { ...prev.theme, characterOrder: order } }));
    setArranged(({ characterOrder: _, ...rest }) => rest);
    setLiveStatus(`${charactersById[movedId]?.name} is now ${order.indexOf(movedId) + 1} of ${order.length}.`);
  };

  // Media in Profile
  const changeMedia = (id: string, change: Partial<MediaItem>) =>
    setState((prev) => ({ ...prev, media: prev.media.map((m) => (m.id === id ? { ...m, ...change } : m)) }));
  const handleReorderMedia = (order: string[], movedId: string) => {
    setState((prev) => ({ ...prev, media: arrangeSome(prev.media, order) }));
    const alt = state.media.find((m) => m.id === movedId)?.alt;
    setLiveStatus(`${alt} is now ${order.indexOf(movedId) + 1} of ${order.length}.`);
  };

  // The menu. What is dragged there is only kept with Save.
  const handleArrange = (what: keyof Arrangement, order: string[], note: string) => {
    const kept = state.theme ?? OWN_LOOK;
    const idsOf = (items: { id: string }[]) => items.map((item) => item.id);
    const before = {
      menuOrder: () => getMenuParts(kept),
      drawerOrder: () => getDrawerParts(kept),
      characterOrder: () => idsOf(listCharacters(kept.characterOrder)),
      chatOrder: () => idsOf(arrangeBy(recentChats, kept.chatOrder)),
    }[what]();
    // Dragged back to where it was, there is nothing to save.
    const isBack = order.every((id, i) => id === before[i]);
    setArranged(({ [what]: _, ...rest }) => (isBack ? rest : { ...rest, [what]: order }));
    setLiveStatus(note);
  };

  const handleSaveArranged = () => {
    setState((prev) => ({ ...prev, theme: cleanTheme({ ...prev.theme, ...arranged }, true) }));
    setArranged({});
    showBanner('Your order is saved.');
  };

  const handleResetArranged = () => {
    setArranged({});
    setLiveStatus('Everything is back where it was.');
  };

  /** A chat or a folder that was dropped on a page. */
  const handleMoveTile = (tileId: string, pageId: string) => {
    setState((prev) => moveCard(prev, tileId, pageId));
    showBanner(`Moved to ${pages.find((p) => p.id === pageId)?.name}.`);
  };

  // Folders
  const handleFolder = (tileId: string) => {
    const pageId = state.tiles.find((t) => t.id === tileId)?.pageId ?? openPage.id;
    setFolderAsk({ what: foldersOn(pageId, state.tiles, state.folders).length > 0 ? 'move' : 'new', tileId });
  };
  const handleMoveToFolder = (tileId: string, folder?: FilledFolder) => {
    setFolderAsk(null);
    setState((prev) => (folder ? putInFolder(prev, [tileId], folder.id) : takeOut(prev, tileId)));
    // One without a name is called something else with one more in it.
    showBanner(`Moved to ${folder ? (folder.name ?? 'the folder') : askedPage.name}.`);
  };
  const handleSaveFolder = ({ id, name }: { id?: string; name?: string }, tileIds: string[]) => {
    const folderId = id ?? `folder-${Date.now()}`;
    setFolderAsk(null);
    setState((prev) => saveFolder(prev, { id: folderId, name, pageId: askedPage.id }, tileIds));
    if (id) {
      showBanner('Folder saved.');
      return;
    }
    // Made out of one that was in another folder, it is on the page.
    setOpenFolderId(null);
    showBanner(`Folder made with ${tileIds.length} ${tileIds.length === 1 ? 'chat' : 'chats'} in it.`);
    window.requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`.home-grid [data-tile="${folderId}"] .tile-open:not([tabindex="-1"])`)?.focus({ preventScroll: true }),
    );
  };
  const handleRemoveFolder = (folderId: string) => {
    setFolderAsk(null);
    setState((prev) => removeFolder(prev, folderId));
    showBanner('Folder removed.');
  };
  const askFolder = (what: 'edit' | 'remove') => (folderId: string) => setFolderAsk({ what, folderId });

  const handleCloseShop = useCallback(() => {
    setShopOpen(false);
    setPendingUnlock(null);
  }, []);

  // Gem purchase completion
  const handleCompletePurchase = useCallback(
    (pack: GemPack) => {
      setSelectedPack(null);
      setShopOpen(false);
      setState((prev) => ({ ...prev, gems: prev.gems + pack.gems }));
      showBanner(`Added ${pack.gems.toLocaleString()} gems.`);

      if (pendingUnlock) {
        const target = pendingUnlock;
        setPendingUnlock(null);
        window.setTimeout(() => {
          handleUnlockMedia(target.chatId, target.messageId);
        }, 680);
      }
    },
    [handleUnlockMedia, pendingUnlock, showBanner],
  );

  // Home tile: Pin
  const handleTogglePin = useCallback((tileId: string) => {
    setState((prev) => togglePinned(prev, tileId));
  }, []);

  // Edit chat
  const handleOpenEditChat = useCallback((chatId: string) => {
    const chat = stateRef.current.chats.find((c) => c.id === chatId);
    if (!chat) return;
    bumpSilhouette();
    setEditCastIds(chat.characterIds);
    setEditPlaces(draftsOf(chat));
    setEditChatId(chatId);
  }, [bumpSilhouette]);

  const handleSaveChat = useCallback(
    (chatId: string, edit: ChatEdit) => {
      const before = stateRef.current;
      setState((prev) => editChat(prev, chatId, edit));
      forgetFiles(before.chats.find((c) => c.id === chatId)?.places, editChat(before, chatId, edit).chats);
      // An open chat takes its page along, and that page's background.
      if (activeChatId === chatId) setOpenPageId(edit.pageId);
      setEditChatId(null);
      showBanner('Chat saved.');
    },
    [activeChatId, showBanner],
  );

  const handleSendBehavior = useCallback(
    (chatId: string, typed: string) => {
      const { gems } = stateRef.current;
      if (gems < COST.behavior) {
        showBanner(`You need ${moreGems(COST.behavior - gems)} to send this.`);
        setShopOpen(true);
        return;
      }
      // Paid for and saved together, so closing the page in between loses neither.
      const behavior = typed.trim() || undefined;
      setState((prev) => ({
        ...prev,
        gems: prev.gems - COST.behavior,
        chats: prev.chats.map((c) => (c.id === chatId ? { ...c, behavior } : c)),
      }));
      setApplyingChatIds((prev) => [...prev, chatId]);
      window.setTimeout(() => {
        setApplyingChatIds((prev) => prev.filter((id) => id !== chatId));
        setBehaviorChatId((openId) => (openId === chatId ? null : openId));
        const { chats, tiles } = stateRef.current;
        const chat = chats.find((c) => c.id === chatId);
        if (chat) showBanner(`Changes applied to ${chatName(chat, tiles)}.`);
      }, APPLYING_MS);
    },
    [showBanner],
  );

  const handleSaveMemories = useCallback(
    (chatId: string, memories: Memory[]) => {
      setState((prev) => ({ ...prev, chats: prev.chats.map((c) => (c.id === chatId ? { ...c, memories } : c)) }));
      setMemoriesChatId(null);
      showBanner('Memories saved.');
    },
    [showBanner],
  );

  // The menu beside a message
  const handleCopy = async (text: string) => {
    showBanner((await copyText(text)) ? 'Copied.' : 'This browser does not let the app copy.');
  };

  const handleMessageAction = (action: MessageAction, chatId: string, messageId: string) => {
    if (action === 'new-chat') {
      const stamp = Date.now();
      setState((prev) => copyChat(prev, chatId, stamp, messageId));
      setActiveChatId(copiedChatId(stamp));
      showBanner('This new chat goes on from that message.');
    } else if (action === 'pin') {
      const chat = state.chats.find((c) => c.id === chatId);
      const message = chat?.messages.find((m) => m.id === messageId);
      if (!chat || !message) return;
      const isPinnedNow = !!chat.memories?.some((m) => m.isPinned && m.messageId === messageId);
      setState((prev) => ({ ...prev, chats: prev.chats.map((c) => (c.id === chatId ? togglePin(c, message) : c)) }));
      showBanner(isPinnedNow ? 'Message unpinned.' : 'Pinned, and kept in memories.');
    } else {
      setMessageAsk({ what: action, chatId, messageId });
    }
  };

  const handleReport = (reason: string) => {
    if (!messageAsk) return;
    const { chatId, messageId } = messageAsk;
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === chatId
          ? { ...c, messages: c.messages.map((m) => (m.id === messageId ? { ...m, report: reason } : m)) }
          : c,
      ),
    }));
    setMessageAsk(null);
    showBanner('Message reported.');
  };

  const handleConfirmMessageAsk = () => {
    if (!messageAsk) return;
    const { what, chatId, messageId } = messageAsk;
    setState((prev) => (what === 'remove' ? removeMessage : rewindChat)(prev, chatId, messageId));
    setMessageAsk(null);
    showBanner(what === 'remove' ? 'Message removed.' : 'Back at that message.');
  };

  const handleSaveCharacter = useCallback(
    (char: Character) => {
      setState((prev) => editCharacter(prev, char));
      setAddCharMode('closed');
      showBanner(`Saved ${char.name}.`);
    },
    [showBanner],
  );

  const handleEditCharacter = (id: string) => {
    setEditCharId(id);
    setAddCharTarget('edit-character');
    setAddCharMode('form');
  };

  const handleTogglePinCharacter = (id: string) =>
    setState((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === id ? { ...c, pinned: !c.pinned || undefined } : c)),
    }));

  const handleConfirmRemoveCharacter = (id: string) => {
    const gone = charactersById[id];
    setState((prev) => removeCharacter(prev, id));
    const left = allCharacters(removeCharacter(stateRef.current, id));
    if (gone?.videoId && !left.some((c) => c.videoId === gone.videoId)) removeUpload(gone.videoId);
    setRemoveCharId(null);
    showBanner(`Removed ${gone?.name}.`);
  };

  const withUnsavedEdit = useCallback(
    (from: AppState, chatId: string) => (unsavedEdit ? editChat(from, chatId, unsavedEdit) : from),
    [unsavedEdit],
  );

  const handleRestartChat = useCallback(
    (chatId: string) => {
      const targetChat = withUnsavedEdit(stateRef.current, chatId).chats.find((c) => c.id === chatId);
      if (!targetChat) return;
      const { messages, preview } = getRestartMessagesForChat(targetChat, charactersById, !!unsavedEdit?.greetings);
      setState((prev) => {
        const edited = withUnsavedEdit(prev, chatId);
        return {
          ...edited,
          ...forgetChatPicks(prev, prev.chats.find((c) => c.id === chatId) ?? targetChat, false),
          chats: edited.chats.map((c) =>
            c.id === chatId
              ? {
                  ...c,
                  messages,
                  memories: memoriesWith(c.memories, messages),
                  preview,
                  placeAt: undefined,
                  updatedAt: Date.now(),
                  unread: undefined,
                }
              : c,
          ),
        };
      });
      if (activeChatId === chatId && unsavedEdit) setOpenPageId(unsavedEdit.pageId);
      setRestartChatId(null);
      setEditChatId(null);
      showBanner('Chat reset.');
    },
    [activeChatId, charactersById, showBanner, unsavedEdit, withUnsavedEdit],
  );

  const handleDuplicateChat = useCallback(
    (chatId: string) => {
      const { chats, tiles } = withUnsavedEdit(stateRef.current, chatId);
      const source = chats.find((c) => c.id === chatId);
      if (!source) return;
      const stamp = Date.now();
      setState((prev) => copyChat(withUnsavedEdit(prev, chatId), chatId, stamp));
      if (activeChatId === chatId && unsavedEdit) setOpenPageId(unsavedEdit.pageId);
      // From Home the copy joins the tiles; from inside a chat it opens.
      setActiveChatId((openId) => openId && copiedChatId(stamp));
      setDuplicateChatId(null);
      setEditChatId(null);
      showBanner(`Duplicated ${chatName(source, tiles)}.`);
    },
    [activeChatId, showBanner, unsavedEdit, withUnsavedEdit],
  );

  const handleConfirmRemoveChat = useCallback(
    (chatId: string) => {
      const targetChat = stateRef.current.chats.find((c) => c.id === chatId);
      setState((prev) => ({
        ...prev,
        ...(targetChat && forgetChatPicks(prev, targetChat, true)),
        chats: prev.chats.filter((c) => c.id !== chatId),
        tiles: targetChat?.homeTileId
          ? prev.tiles.filter((t) => t.id !== targetChat.homeTileId)
          : prev.tiles,
      }));
      forgetFiles(targetChat?.places, stateRef.current.chats.filter((c) => c.id !== chatId));
      if (activeChatId === chatId) {
        setActiveChatId(null);
      }
      setRemoveChatId(null);
      setEditChatId(null);
      showBanner('Chat removed.');
    },
    [activeChatId, showBanner],
  );

  // Global Escape key closes topmost modal/overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (lightboxItem) {
        setLightboxItem(null);
      } else if (folderAsk) {
        setFolderAsk(null);
      } else if (removeChatId) {
        setRemoveChatId(null);
      } else if (removeCharId) {
        setRemoveCharId(null);
      } else if (removePersonaId) {
        setRemovePersonaId(null);
      } else if (messageAsk) {
        setMessageAsk(null);
      } else if (restartChatId) {
        setRestartChatId(null);
      } else if (duplicateChatId) {
        setDuplicateChatId(null);
      } else if (removePageId) {
        setRemovePageId(null);
      } else if (settingsModal) {
        setSettingsModal(null);
      } else if (selectedPack) {
        setSelectedPack(null);
      } else if (shopOpen) {
        handleCloseShop();
      } else if (backgroundStep !== 'closed') {
        setBackgroundStep('closed');
      } else if (themeDraft || pageDraft || placeEdit || placesEdit) {
        handleCancelTheme();
      } else if (personaStep !== 'closed') {
        handlePersonaBack();
      } else if (addCharMode !== 'closed') {
        // The photo steps sit on top of the form, and the list and the ideas on the choice.
        if (addCharMode === 'source' || addCharMode === 'generate') setAddCharMode('form');
        else setAddCharMode(addCharMode === 'existing' || addCharMode === 'ideas' ? 'choose' : 'closed');
      } else if (quickChatCharId) {
        setQuickChatCharId(null);
      } else if (createOpen) {
        setCreateOpen(false);
      } else if (editChatId) {
        setEditChatId(null);
      } else if (behaviorChatId) {
        setBehaviorChatId(null);
      } else if (memoriesChatId) {
        setMemoriesChatId(null);
      } else if (drawerOpen) {
        setDrawerOpen(false);
      } else if (openFolderId && activeTab === 'home' && !activeChatId) {
        setOpenFolderId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeChatId,
    activeTab,
    addCharMode,
    folderAsk,
    openFolderId,
    backgroundStep,
    behaviorChatId,
    createOpen,
    drawerOpen,
    lightboxItem,
    editChatId,
    memoriesChatId,
    messageAsk,
    personaAsk,
    personaStep,
    quickChatCharId,
    duplicateChatId,
    handleCancelTheme,
    handleCloseShop,
    pageDraft,
    placeEdit,
    placesEdit,
    removeCharId,
    removeChatId,
    removePageId,
    removePersonaId,
    restartChatId,
    selectedPack,
    settingsModal,
    shopOpen,
    themeDraft,
  ]);

  /** Who is already in the chat a character would be added to. */
  const joining = addCharTarget === 'edit-chat' ? editCast : createChars;
  /** The sheet a photo or video can be dropped on to add a character to it. */
  const isPersonaOpen = personaStep !== 'closed';
  const dropTarget = isPicking || isPersonaOpen
    ? null
    : quickChatCharId
    ? 'quick'
    : placeEdit
      ? null
      : createOpen && createChars.length < MAX_CHAT_CHARACTERS
        ? 'create'
        : editChatId && editCast.length < MAX_CHAT_CHARACTERS
          ? 'edit-chat'
          : null;
  const joinable = listedCharacters.filter((c) => !joining.some((p) => p.id === c.id));
  /** Whoever was picked for the chat that is being made or edited. */
  const joinChat = (chars: Character[]) => {
    // Whoever is in it already is not in it twice.
    if (chars.every((char) => joining.some((c) => c.id === char.id))) showBanner(`${chars.length === 1 ? `${chars[0].name} is` : 'They are'} in this chat already.`);
    if (addCharTarget === 'edit-chat') {
      setEditCastIds((prev) => [...new Set([...prev, ...chars.map((c) => c.id)])].slice(0, MAX_CHAT_CHARACTERS));
    } else {
      setCreateChars((prev) => [...prev, ...chars.filter((c) => !prev.some((p) => p.id === c.id))].slice(0, MAX_CHAT_CHARACTERS));
    }
  };
  /** The ones that were picked under Generate characters join that chat, which is not made before Next. */
  const handleAddIdeas = async (picked: Character[]) => {
    setAddCharMode('closed');
    const chars = await keepIdeas(picked, state.characters);
    if (chars.length === 0) {
      showBanner('The photo did not load. Try again.');
      return;
    }
    setState((prev) => withCharacters(prev, chars));
    joinChat(chars);
  };

  /**
   * Rolls one of the app's own characters, who has a chat on that page right away. A card with nobody
   * on it has the place until the photo can be shown, and then the chat is there at once.
   */
  const roll = async (pageId: string, folderId?: string) => {
    const at = Date.now();
    const card = cardToCome(pageId, folderId, at);
    const pause = new Promise((resolve) => window.setTimeout(resolve, ROLL_MS));
    bumpSilhouette();
    setRolling(card);
    setState((prev) => ({ ...prev, rolledAt: at }));
    const [char] = await keepIdeas(pullCharacters(state.characters.map((c) => c.name), 1), state.characters, at);
    if (char) await Object.assign(new Image(), { src: char.photo }).decode().catch(() => undefined);
    await pause;
    setRolling(null);
    if (!char) {
      // Nobody came, so that was no roll.
      setState((prev) => ({ ...prev, rolledAt: undefined }));
      showBanner('The photo did not load. Try again.');
      return;
    }
    setState((prev) => {
      // Its page can be removed meanwhile.
      const { chats, tiles } = chatsWith([char], pageOf(prev.pages, pageId).id, at);
      const next = { ...withCharacters(prev, [char]), chats: [...chats, ...prev.chats], tiles: [...tiles, ...prev.tiles] };
      return folderId ? putInFolder(next, [card.id], folderId, true) : next;
    });
    setLiveStatus(`${char.name} is here.`);
  };
  const rollReadyAt = (state.rolledAt ?? 0) + ROLL_EVERY * 1000;

  /** It comes on Home, in the folder that is open there. */
  const handleRoll = () => {
    setActiveChatId(null);
    setDrawerOpen(false);
    setActiveTab('home');
    if (pages.length > 0) {
      void roll(openPage.id, openFolder?.id);
      return;
    }
    setWaitingChat({ isRoll: true });
    handleNewPage();
  };
  const currentSceneSummary = activeChat?.scene ?? '';
  const nameOf = (chat: ChatThread) => chatName(chat, state.tiles);
  /** From the menu on phones a window opens in its place. */
  const outOfMenu = (act: (id: string) => void) => (id: string) => {
    setDrawerOpen(false);
    act(id);
  };
  const rowActions: ChatRowActions = {
    onFolder: outOfMenu(handleFolder),
    onEditChat: outOfMenu(handleOpenEditChat),
    onTogglePin: handleTogglePin,
    onRemoveChat: setRemoveChatId,
    onEditFolder: outOfMenu(askFolder('edit')),
    onRemoveFolder: askFolder('remove'),
  };
  /** How many messages come after the one a question is about. */
  const askedMessages = state.chats.find((c) => c.id === messageAsk?.chatId)?.messages ?? [];
  const rewindCount = askedMessages.length - 1 - askedMessages.findIndex((m) => m.id === messageAsk?.messageId);
  /** The cards of the open page can have a height of their own. */
  const cardHeight =
    theme.own?.[`card|page:${openPage.id}|box|normal`]?.tall ?? theme.own?.['card|all|box|normal']?.tall;

  if (!state.account) {
    return (
      <div className="app-shell">
        <IconSprite />
        <LoginScreen
          onLogin={(provider) => setState((prev) => ({ ...prev, account: { provider } }))}
        />
      </div>
    );
  }

  return (
    <LookContext value={look}>
    <div className="app-shell" {...shellTheme} data-picking={isPicking ? 'on' : undefined}>
      {partCss && <style>{partCss}</style>}
      <IconSprite />
      <div role="status" aria-live="polite" className="sr-only">
        {liveStatus}
      </div>

      {/* Behind the menu, for when it is see-through. */}
      {isDesktop && !!theme.looks?.menu?.levels?.clear && <Backdrop place="shell" />}
      <MenuCover open={drawerOpen} />
      <Sidebar
        open={drawerOpen}
        isDesktop={isDesktop}
        activeTab={activeTab}
        activeChatId={activeChatId}
        charactersById={charactersById}
        chats={listedChats}
        tiles={state.tiles}
        folders={state.folders}
        theme={theme}
        isArranged={!themeDraft && Object.keys(arranged).length > 0}
        canArrange={!themeDraft}
        onCloseDrawer={() => setDrawerOpen(false)}
        onSelectTab={handleSelectTab}
        onOpenCreate={() => handleNewChat()}
        rollReadyAt={rollReadyAt}
        onRoll={handleRoll}
        onOpenCustomize={handleOpenCustomize}
        onOpenChat={handleOpenChat}
        rowActions={rowActions}
        onArrange={handleArrange}
        onSaveArranged={handleSaveArranged}
        onResetArranged={handleResetArranged}
      />

      <main className="main-area" onContextMenu={handleContextMenu}>
        <Area place="home">
        <HomeView
          tiles={state.tiles}
          rolling={rolling}
          // One of those in Generate characters, another one each time.
          silhouette={SILHOUETTES[(state.silIndex % PULL_COUNT) * 2]}
          folders={state.folders}
          pages={pages}
          pageId={openPage.id}
          openFolderId={openFolderId}
          chats={state.chats}
          characters={everyone}
          gems={displayGems}
          gemPulseKey={gemPulseKey}
          behind={createOpen || (!!themeDraft && !isPicking) || !!pageDraft}
          layoutKey={`${theme.tileSize}/${theme.tileSpacing}/${cardHeight}`}
          scrollTopKey={homeTopKey}
          onOpenCreate={() => handleNewChat()}
          rollReadyAt={rollReadyAt}
          onRoll={handleRoll}
          onOpenShop={() => setShopOpen(true)}
          onOpenTileChat={handleOpenChat}
          onOpenFolder={setOpenFolderId}
          onFolder={handleFolder}
          onDropInFolder={(tileId, folderId) => handleMoveToFolder(tileId, pageFolders.find((f) => f.id === folderId))}
          onEditFolder={askFolder('edit')}
          onRemoveFolder={askFolder('remove')}
          onEditChat={handleOpenEditChat}
          onTogglePin={handleTogglePin}
          onRemoveChat={setRemoveChatId}
          onSelectPage={handleSelectPage}
          onEditPage={handleEditPage}
          onNewPage={handleNewPage}
          onReorder={handleReorderTiles}
          onReorderPages={handleReorderPages}
          onMoveTile={handleMoveTile}
        />
        </Area>

        {activeTab !== 'home' && !activeChatId && (
          <Area place="tab">
          <Backdrop place="tab" />
          <TabsView
            activeTab={activeTab}
            gems={displayGems}
            gemPulseKey={gemPulseKey}
            characters={listedCharacters}
            charactersById={charactersById}
            chats={listedChats}
            tiles={state.tiles}
            folders={state.folders}
            rowActions={rowActions}
            onReorderChats={handleReorderChats}
            media={pinnedFirst(state.media)}
            onTogglePinMedia={(id) => changeMedia(id, { pinned: !state.media.find((m) => m.id === id)?.pinned || undefined })}
            onBlurMedia={(id, isBlurred) => changeMedia(id, { isBlurred: isBlurred || undefined })}
            onReorderMedia={handleReorderMedia}
            settings={state.settings}
            accountProvider={state.account.provider}
            silhouette={currentSilhouette}
            onOpenShopSheet={() => setShopOpen(true)}
            onSelectPack={(pack) => setSelectedPack(pack)}
            onOpenChat={handleOpenChat}
            onOpenQuickChat={handleNewChat}
            onAddNewCharacter={() => {
              setAddCharTarget('profile');
              setAddCharMode('form');
            }}
            onEditCharacter={handleEditCharacter}
            onTogglePinCharacter={handleTogglePinCharacter}
            onRemoveCharacter={setRemoveCharId}
            canReorder={!themeDraft}
            onReorderCharacters={handleReorderCharacters}
            personas={state.personas}
            defaultPersonaId={state.defaultPersonaId}
            onNewPersona={() => askPersona({ for: 'form' })}
            onEditPersona={(personaId) => askPersona({ for: 'form', personaId })}
            onToggleDefaultPersona={handleToggleDefaultPersona}
            onRemovePersona={setRemovePersonaId}
            onSwitchDefault={() => {
              if (state.defaultPersonaId) handleToggleDefaultPersona(state.defaultPersonaId);
              else askPersona({ for: 'default' });
            }}
            onOpenLightbox={(item) => setLightboxItem(item)}
            onToggleSetting={(key) => {
              setState((prev) => ({
                ...prev,
                settings: { ...prev.settings, [key]: !prev.settings[key] },
              }));
            }}
            onOpenSettingsModal={(which) => setSettingsModal(which)}
            onRestorePurchases={() => showBanner('All purchases are up to date.')}
            onOpenCustomize={handleOpenCustomize}
          />
          </Area>
        )}

        <Area place="chat">
        <ChatView
          chat={activeChat}
          persona={activeChat ? personaOf(state, activeChat) : undefined}
          name={activeChat ? nameOf(activeChat) : undefined}
          charactersById={charactersById}
          gems={displayGems}
          gemPulseKey={gemPulseKey}
          drawerOpen={drawerOpen}
          autoplayVideos={state.settings.autoplayVideos}
          onBack={handleCloseChat}
          onOpenDrawer={() => setDrawerOpen(true)}
          onOpenShop={() => setShopOpen(true)}
          onSendMessage={handleSendMessage}
          onRequestMedia={handleRequestMedia}
          onUnlockMedia={handleUnlockMedia}
          onOpenLightbox={(item) => setLightboxItem(item)}
          onEditChat={handleOpenEditChat}
          onChangeBehavior={setBehaviorChatId}
          onEditMemories={setMemoriesChatId}
          onResetChat={(chatId) => {
            // What was once typed in Edit chat and left there is not saved along with it.
            setUnsavedEdit(null);
            setRestartChatId(chatId);
          }}
          onChoosePersona={(chatId) => askPersona({ for: 'chat', chatId })}
          onCopy={handleCopy}
          onRefresh={handleRefreshMessage}
          onMessageAction={handleMessageAction}
          onEditMessage={(chatId, messageId, text, scene) =>
            setState((prev) => editMessage(prev, chatId, messageId, text, scene))
          }
        />
        </Area>

        {!activeChatId && (
          <Area place={front}>
          <MobileDock
            activeTab={activeTab}
            theme={theme}
            onSelectTab={handleSelectTab}
            onOpenCreate={() => handleNewChat()}
            onOpenCustomize={handleOpenCustomize}
          />
          </Area>
        )}
      </main>

      <CreateChatSheet
        open={createOpen}
        behind={addCharMode !== 'closed' || !!placeEdit || isPersonaOpen}
        selectedCharacters={createChars}
        silhouette={currentSilhouette}
        places={createPlaces}
        showsAll={isPicking}
        onClose={() => setCreateOpen(false)}
        onOpenAddCharacter={() => {
          setAddCharTarget('create');
          setAddCharMode('choose');
        }}
        onRemoveCharacter={(id) =>
          setCreateChars((prev) => prev.filter((c) => c.id !== id))
        }
        onOpenPlace={(id, file) => openPlace('create', id, file)}
        onChangePlaces={setCreatePlaces}
        onNext={({ name, tagline, scene, greetings }) =>
          handleStartChat(createChars, scene, { name, tagline, greetings, places: placesOf(createPlaces).places })
        }
      />

      <QuickChatSheet
        open={!!quickChatCharId}
        behind={addCharMode !== 'closed' || isPersonaOpen}
        initialCharacterId={quickChatCharId}
        characters={listedCharacters}
        currentSceneSummary={currentSceneSummary}
        silhouette={currentSilhouette}
        onClose={() => setQuickChatCharId(null)}
        onAddCharacter={() => {
          setAddCharTarget('quick');
          setAddCharMode('form');
        }}
        onNext={(charIds, scene, isSameScene) => {
          const cast = charIds
            .map((id) => charactersById[id])
            .filter((c): c is Character => !!c);
          handleStartChat(cast, scene, { places: isSameScene ? activeChat?.places : undefined });
        }}
      />

      <EditChatSheet
        chat={editedChat}
        name={editedChat ? nameOf(editedChat) : ''}
        behind={addCharMode !== 'closed' || !!placeEdit}
        pages={pages}
        pageId={state.tiles.find((t) => t.chatId === editChatId)?.pageId ?? openPage.id}
        characters={editCast}
        silhouette={currentSilhouette}
        places={editPlaces}
        onClose={() => setEditChatId(null)}
        onAddCharacter={() => {
          setAddCharTarget('edit-chat');
          setAddCharMode('choose');
        }}
        onEditCharacter={handleEditCharacter}
        onRemoveCharacter={(id) => setEditCastIds((prev) => prev.filter((x) => x !== id))}
        onOpenPlace={(id, file) => openPlace('edit', id, file)}
        onChangePlaces={setEditPlaces}
        onRestart={(id, edit) => {
          setUnsavedEdit(edit);
          setRestartChatId(id);
        }}
        onDuplicate={(id, edit) => {
          setUnsavedEdit(edit);
          setDuplicateChatId(id);
        }}
        onRemove={setRemoveChatId}
        onSave={handleSaveChat}
      />

      <BehaviorSheet
        chat={state.chats.find((c) => c.id === behaviorChatId) ?? null}
        isApplying={!!behaviorChatId && applyingChatIds.includes(behaviorChatId)}
        onClose={() => setBehaviorChatId(null)}
        onSend={handleSendBehavior}
      />

      <MemoriesSheet
        chat={state.chats.find((c) => c.id === memoriesChatId) ?? null}
        onClose={() => setMemoriesChatId(null)}
        onSave={handleSaveMemories}
      />

      <ReportSheet open={messageAsk?.what === 'report'} onClose={() => setMessageAsk(null)} onReport={handleReport} />

      <PersonaSheet
        ask={personaAsk}
        step={personaStep}
        personas={state.personas}
        defaultId={state.defaultPersonaId}
        startId={
          (personaAsk?.for === 'chat' && activeChat ? personaOf(state, activeChat)?.id : state.defaultPersonaId) ??
          (personaAsk?.for === 'default' ? '' : INCOGNITO.id)
        }
        isDesktop={isDesktop}
        gems={state.gems}
        silhouette={currentSilhouette}
        onStep={setPersonaStep}
        onBack={handlePersonaBack}
        onClose={() => setPersonaStep('closed')}
        onPick={handlePickPersona}
        onSave={handleSavePersona}
        onRemove={setRemovePersonaId}
        onNeedGems={() => setShopOpen(true)}
        onPay={handlePay}
      />

      <AddCharacterFlow
        mode={addCharMode}
        isDesktop={isDesktop}
        gems={state.gems}
        silhouette={currentSilhouette}
        editing={addCharTarget === 'edit-character' && editCharId ? charactersById[editCharId] : undefined}
        offersExisting={addCharTarget === 'create' || addCharTarget === 'edit-chat'}
        isNewChat={addCharTarget !== 'edit-chat'}
        existing={joinable}
        room={MAX_CHAT_CHARACTERS - joining.length}
        takesDrops={!isPicking && !isPersonaOpen}
        onModeChange={setAddCharMode}
        onDropOpen={
          dropTarget
            ? () => {
                setAddCharTarget(dropTarget);
                setAddCharMode('form');
              }
            : undefined
        }
        onNeedGems={() => setShopOpen(true)}
        onPay={handlePay}
        onCreateCharacter={handleCharacterCreated}
        onSaveCharacter={handleSaveCharacter}
        onPickExisting={(chars) => {
          joinChat(chars);
          setAddCharMode('closed');
        }}
      />

      <IdeasSheet
        open={addCharMode === 'ideas'}
        names={state.characters.map((c) => c.name)}
        isNewChat={addCharTarget !== 'edit-chat'}
        room={MAX_CHAT_CHARACTERS - joining.length}
        onBack={() => setAddCharMode('choose')}
        onClose={() => setAddCharMode('closed')}
        onAdd={(picked) => void handleAddIdeas(picked)}
      />

      <CustomizeSheet
        open={!!themeDraft}
        isDesktop={isDesktop}
        gems={state.gems}
        character={state.characters[0]}
        silhouette={currentSilhouette}
        draft={themeDraft ?? app}
        saved={app}
        onChange={(update) => setThemeDraft((prev) => prev && update(prev))}
        onCancel={handleCancelTheme}
        isLeaving={isLeavingTheme}
        onStay={() => setIsLeavingTheme(false)}
        onDiscard={handleDiscardTheme}
        onSave={handleSaveTheme}
        onApply={handleApplyStyle}
        onNeedGems={() => setShopOpen(true)}
        isGenerating={backgroundStep !== 'closed'}
        onGenerateBackground={handleGenerateBackground}
        onCompare={setIsComparing}
        isPicking={isPicking}
        onPicking={handlePicking}
        page={
          createOpen
            ? 'new-chat'
            : editChatId
              ? 'edit-chat'
              : addCharMode === 'form'
                ? 'new-character'
                : shopOpen
                  ? 'get-gems'
                  : drawerOpen
                    ? 'menu'
                    : activeChatId
                      ? 'conversation'
                      : activeTab
        }
        missingPages={[
          ...(isDesktop ? ['menu' as const] : []),
          ...(state.chats.length === 0 ? ['conversation' as const, 'edit-chat' as const] : []),
        ]}
        onGo={handlePickPage}
      />

      <PageBackgroundSheet
        behind={backgroundStep !== 'closed'}
        silhouette={currentSilhouette}
        draft={pageDraft?.isBackgroundOnly ? pageDraft : null}
        onChange={(update) => setPageDraft((prev) => prev && update(prev))}
        onFollowApp={handleFollowApp}
        onGenerate={handleGenerateBackground}
        onCancel={handleCancelTheme}
        onSave={handleSavePage}
      />

      <PlaceSheet
        edit={placeEdit}
        behind={backgroundStep !== 'closed'}
        silhouette={currentSilhouette}
        onChange={(update) => setPlaceEdit((prev) => prev && { ...prev, look: update(prev.look) })}
        onGenerate={handleGenerateBackground}
        onCancel={handleCancelTheme}
        onSave={handleSavePlace}
      />

      <ChatPlacesSheet
        edit={placesEdit}
        draft={chatTheme}
        behind={backgroundStep !== 'closed'}
        silhouette={currentSilhouette}
        canSave={arePlacesChanged || placesEdit?.at !== placesEdit?.startAt}
        onOpen={handleOpenChatPlace}
        onChange={handleChangeChatPlace}
        onChangePlaces={(update) => setPlacesEdit((prev) => prev && withPlaces(prev, update(prev.places)))}
        onGenerate={handleGenerateBackground}
        onCancel={handleCancelTheme}
        onSave={handleSaveChatPlaces}
      />

      <PageSheet
        draft={pageDraft?.isBackgroundOnly ? null : pageDraft}
        behind={backgroundStep !== 'closed'}
        spareName={sparePageName}
        note={pageNote}
        silhouette={currentSilhouette}
        onChange={(update) => setPageDraft((prev) => prev && update(prev))}
        onFollowApp={handleFollowApp}
        onGenerate={handleGenerateBackground}
        onCancel={handleCancelTheme}
        onRemove={setRemovePageId}
        onSave={handleSavePage}
      />

      <PhotoSource
        // Another chat's background is another picture, so Generate starts empty for it.
        key={placesEdit ? `place-${placesEdit.at}` : placeEdit ? 'place' : (pageDraft?.id ?? 'app')}
        step={backgroundStep}
        name="background"
        gems={state.gems}
        describeLabel="Describe it"
        placeholder="Rainy city street at night, neon signs, soft blur"
        slotArt={<Icon name="image" />}
        maxSide={BACKGROUND_SIDE}
        draw={(description) => drawBackdrop(sceneColors(description))}
        // Back leads to the dialog Generate was opened from.
        onStepChange={() => setBackgroundStep('closed')}
        onNeedGems={() => setShopOpen(true)}
        onPay={handlePay}
        onPhoto={handleGeneratedImage}
        video={generates === 'video' ? { make: makeBackgroundVideo, onVideo: handleGeneratedUpload } : undefined}
      />

      <ShopSheets
        shopOpen={shopOpen}
        selectedPack={selectedPack}
        currentGems={state.gems}
        onCloseShop={handleCloseShop}
        onSelectPack={(pack) => setSelectedPack(pack)}
        onClosePay={() => setSelectedPack(null)}
        onCompletePurchase={handleCompletePurchase}
      />

      <FolderSheets
        ask={folderAsk}
        tiles={state.tiles.filter((t) => t.pageId === askedPage.id)}
        folders={foldersOn(askedPage.id, state.tiles, state.folders)}
        charactersById={charactersById}
        onAsk={setFolderAsk}
        onMove={handleMoveToFolder}
        onSave={handleSaveFolder}
        onRemove={handleRemoveFolder}
      />

      <AppDialogs
        removeChat={removeChat}
        restartChat={restartChat}
        duplicateChat={duplicateChat}
        nameOf={nameOf}
        removeCharacter={state.characters.find((c) => c.id === removeCharId) ?? null}
        removeCharacterChats={state.chats.filter((c) => !!removeCharId && c.characterIds.includes(removeCharId)).length}
        removePersona={state.personas.find((p) => p.id === removePersonaId) ?? null}
        removePersonaChats={
          state.chats.filter((c) => !!removePersonaId && personaOf(state, c)?.id === removePersonaId).length
        }
        messageAsk={messageAsk && messageAsk.what !== 'report' ? messageAsk.what : null}
        rewindCount={rewindCount}
        removePage={pages.find((p) => p.id === removePageId) ?? null}
        removePageChats={chatsOnPage(removePageId)}
        removePageOthers={pages.filter((p) => p.id !== removePageId)}
        settingsModal={settingsModal}
        accountProvider={state.account.provider}
        currentLanguage={state.settings.language}
        lightboxItem={lightboxItem}
        onCloseRemoveChat={() => setRemoveChatId(null)}
        onConfirmRemoveChat={handleConfirmRemoveChat}
        onCloseRestartChat={() => setRestartChatId(null)}
        onConfirmRestartChat={handleRestartChat}
        onCloseDuplicateChat={() => setDuplicateChatId(null)}
        onConfirmDuplicateChat={handleDuplicateChat}
        onCloseRemoveCharacter={() => setRemoveCharId(null)}
        onConfirmRemoveCharacter={handleConfirmRemoveCharacter}
        onCloseRemovePersona={() => setRemovePersonaId(null)}
        onConfirmRemovePersona={handleConfirmRemovePersona}
        onCloseMessageAsk={() => setMessageAsk(null)}
        onConfirmMessageAsk={handleConfirmMessageAsk}
        onCloseRemovePage={() => setRemovePageId(null)}
        onConfirmRemovePage={handleRemovePage}
        onTransferPage={handleTransferPage}
        onCloseSettingsModal={() => setSettingsModal(null)}
        onSelectLanguage={(lang) => {
          setState((prev) => ({
            ...prev,
            settings: { ...prev.settings, language: lang },
          }));
          showBanner(`Language set to ${lang}.`);
        }}
        onResetDemoData={() => {
          clearSavedState();
          clearUploads();
          const fresh = createInitialState();
          setState((prev) => ({ ...fresh, account: prev.account }));
          setArranged({});
          setDisplayGems(fresh.gems);
          setActiveChatId(null);
          setActiveTab('home');
          setHomeTopKey((k) => k + 1);
          setSettingsModal(null);
          showBanner('Demo data reset.');
        }}
        onSignOut={() => {
          setSettingsModal(null);
          setActiveChatId(null);
          setActiveTab('home');
          setState((prev) => ({ ...prev, account: undefined }));
        }}
        onCloseLightbox={() => setLightboxItem(null)}
      />

      {bannerText && (
        <div className="status-banner" aria-hidden="true">
          <span>{bannerText}</span>
        </div>
      )}
    </div>
    </LookContext>
  );
}
