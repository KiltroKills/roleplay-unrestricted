import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppState,
  Character,
  ChatMessage,
  ChatThread,
  GemPack,
  HomeTile,
  MediaItem,
  TabId,
  Theme,
} from './types';
import { ASSETS } from './data/assets';
import {
  COST,
  createInitialState,
  generateReply,
  getRestartMessagesForChat,
  MAX_CHAT_CHARACTERS,
  openingLines,
  SILHOUETTES,
} from './data/seed';
import { formatPreview, formatTileLabel } from './lib/format';
import { clearSavedState, loadState, saveState } from './lib/storage';
import { sceneColors } from './lib/describeStyle';
import { BACKGROUND_SIDE, drawBackdrop } from './lib/photo';
import { optionOf, withoutFill } from './lib/looks';
import { cleanTheme, isSameTheme, resolveColors, themeAttributes, themeStyle } from './lib/theme';
import { clearUploads, loadUploads, useUploads } from './lib/uploads';
import { Icon, IconSprite } from './components/Icons';
import { Sidebar } from './components/Sidebar';
import { MobileDock } from './components/MobileDock';
import { Backdrop, LookContext, MenuCover } from './components/Covers';
import { HomeView } from './components/HomeView';
import { ChatView } from './components/ChatView';
import { TabsView } from './components/TabsView';
import { CreateChatSheet } from './components/CreateChatSheet';
import { AddCharacterFlow, type AddCharacterMode } from './components/AddCharacterFlow';
import { PhotoSource, type PhotoStep } from './components/PhotoSource';
import { QuickChatSheet } from './components/QuickChatSheet';
import { ShopSheets } from './components/ShopSheets';
import { TileMenuModal } from './components/TileMenuModal';
import { LoginScreen } from './components/LoginScreen';
import { CustomizeSheet } from './components/CustomizeSheet';

const OWN_LOOK: Theme = {};

/** Bare background: a right click on any of these offers another picture. */
const BARE_BACKGROUND =
  '.home-layer, .home-scroll, .home-grid, .home-topbar, .home-search-wrap, .tab-layer, .tab-inner, .tab-head, .pf-pane, .chat-main, .msgs, .msgs-in, .m, .empty-state';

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

  // Add character flow (launched from CreateChat, QuickChat, or Profile)
  const [addCharMode, setAddCharMode] = useState<AddCharacterMode>('closed');
  const [addCharTarget, setAddCharTarget] = useState<'create' | 'quick' | 'profile'>('create');

  // Customize dialog: holds the unsaved look while it is open
  const [themeDraft, setThemeDraft] = useState<Theme | null>(null);
  const [isLeavingTheme, setIsLeavingTheme] = useState(false);
  // Background picture sheet (right click on the background, or Customize)
  const [backgroundStep, setBackgroundStep] = useState<PhotoStep>('closed');

  // Quick Chat sheet (launched from Sidebar character or Profile character)
  const [quickChatCharId, setQuickChatCharId] = useState<string | null>(null);

  // Shop / Pay sheets
  const [shopOpen, setShopOpen] = useState(false);
  const [selectedPack, setSelectedPack] = useState<GemPack | null>(null);
  const [pendingUnlock, setPendingUnlock] = useState<{ chatId: string; messageId: string } | null>(null);

  // Tile options, delete alert, rename dialog, settings modals, lightbox
  const [menuTileId, setMenuTileId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [removeChatId, setRemoveChatId] = useState<string | null>(null);
  const [restartChatId, setRestartChatId] = useState<string | null>(null);
  const [duplicateChatId, setDuplicateChatId] = useState<string | null>(null);
  const [renameChatId, setRenameChatId] = useState<string | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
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

  const theme = themeDraft ?? state.theme ?? OWN_LOOK;
  const isStill = useMediaQuery('(prefers-reduced-motion: reduce)');
  const moves = !isStill && state.settings.autoplayVideos;
  const uploads = useUploads();
  // The addresses of uploads come from outside the theme, so they count too.
  const shellTheme = useMemo(
    () => ({ style: themeStyle(theme, moves), ...themeAttributes(theme) }),
    [theme, moves, uploads],
  );
  const look = useMemo(
    () => ({
      theme,
      moves,
      front: activeChatId ? ('chat' as const) : activeTab === 'home' ? ('home' as const) : ('tab' as const),
    }),
    [activeChatId, activeTab, moves, theme, uploads],
  );
  useCardTilt(optionOf('cards', theme.looks?.cards, 'hover') === 'tilt' && !isStill);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('reset')) clearUploads();
    else void loadUploads();
  }, []);

  // The browser's own bars and the page behind the app take the background too.
  const isSignedIn = !!state.account;
  useEffect(() => {
    const { background } = resolveColors(isSignedIn ? theme : OWN_LOOK);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
    document.body.style.background = background;
  }, [isSignedIn, theme]);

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

  const activeChat = useMemo(
    () => (activeChatId ? state.chats.find((c) => c.id === activeChatId) ?? null : null),
    [activeChatId, state.chats],
  );

  const menuTile = useMemo(
    () => (menuTileId ? state.tiles.find((t) => t.id === menuTileId) ?? null : null),
    [menuTileId, state.tiles],
  );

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

  const renameChat = useMemo(
    () => (renameChatId ? state.chats.find((c) => c.id === renameChatId) ?? null : null),
    [renameChatId, state.chats],
  );

  const currentSilhouette = SILHOUETTES[state.silIndex % SILHOUETTES.length];
  const bumpSilhouette = useCallback(() => {
    setState((prev) => ({ ...prev, silIndex: prev.silIndex + 1 }));
  }, []);

  // Stream a character message character-by-character
  const streamCharacterMessage = useCallback(
    (chatId: string, characterId: string, fullText: string, onDone?: () => void) => {
      const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const charName = charactersById[characterId]?.name ?? 'Character';
      setLiveStatus(`${charName} is replying`);

      // Add typing indicator
      setState((prev) => ({
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                messages: [
                  ...c.messages,
                  { id: msgId, role: 'character', characterId, typing: true },
                ],
              }
            : c,
        ),
      }));

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.setTimeout(() => {
        if (reduced) {
          setState((prev) => ({
            ...prev,
            chats: prev.chats.map((c) =>
              c.id === chatId
                ? {
                    ...c,
                    preview: formatPreview(charName, fullText),
                    timestamp: 'Now',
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
          const liveChat = stateRef.current.chats.find((c) => c.id === chatId);
          if (!liveChat || !liveChat.messages.some((m) => m.id === msgId)) {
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
                    ...(done
                      ? {
                          preview: formatPreview(charName, fullText),
                          timestamp: 'Now',
                        }
                      : {}),
                    messages: c.messages.map((m) =>
                      m.id === msgId
                        ? {
                            id: msgId,
                            role: 'character',
                            characterId,
                            text: fullText.slice(0, count),
                            streaming: !done,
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
    [charactersById],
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
                    preview:
                      kind === 'video'
                        ? `${charName}: Sent a video`
                        : `${charName}: Sent a photo`,
                    timestamp: 'Now',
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
          setPendingUnlock({ chatId, messageId: msgId });
          setLiveStatus(`${kind === 'photo' ? 'Photo' : 'Video'} locked. Get more gems to unlock.`);
        } else {
          setLiveStatus(`${kind === 'photo' ? 'Photo' : 'Video'} ready`);
        }
      }, 1500);
    },
    [charactersById],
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
      const userMsgId = `u-${Date.now()}`;

      setState((prev) => ({
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                section: c.section === 'tile-only' ? 'today' : c.section,
                preview: text,
                timestamp: 'Now',
                messages: [...c.messages, { id: userMsgId, role: 'user', text }],
              }
            : c,
        ),
      }));

      const turnIndex = chat.messages.filter((m) => m.role === 'user').length;
      const speakerId = chat.characterIds[turnIndex % chat.characterIds.length];
      const speaker = charactersById[speakerId] ?? stateRef.current.characters[0];
      if (!speaker) return;

      const reply = generateReply(speaker, text, turnIndex, chat.characterIds.length > 1);
      streamCharacterMessage(chatId, speaker.id, reply.text, () => {
        if (reply.mediaKind) {
          triggerMediaInChat(chatId, speaker.id, reply.mediaKind);
        }
      });
    },
    [charactersById, streamCharacterMessage, triggerMediaInChat],
  );

  // Request photo or video directly from composer button
  const handleRequestMedia = useCallback(
    (chatId: string, kind: 'photo' | 'video') => {
      const prompt =
        kind === 'photo'
          ? 'Send me a photo right now'
          : 'Send me a quick video right now';
      handleSendMessage(chatId, prompt);
    },
    [handleSendMessage],
  );

  // Open an existing chat
  const handleOpenChat = useCallback((chatId: string) => {
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => (c.id === chatId ? { ...c, unread: 0 } : c)),
    }));
    setActiveChatId(chatId);
    setDrawerOpen(false);
  }, []);

  // Select top-level tab. Home has no bottom, so tapping it again goes to the top.
  const handleSelectTab = useCallback((tab: TabId) => {
    if (tab === 'home' && activeTab === 'home' && !activeChatId) {
      setHomeTopKey((k) => k + 1);
    }
    setActiveChatId(null);
    setDrawerOpen(false);
    setActiveTab(tab);
    if (tab === 'profile') {
      bumpSilhouette();
    }
  }, [activeChatId, activeTab, bumpSilhouette]);

  // Open Create Chat sheet
  const handleOpenCreate = useCallback(() => {
    bumpSilhouette();
    setCreateChars([]);
    setCreateOpen(true);
  }, [bumpSilhouette]);

  // Create a brand new chat (from CreateChatSheet or QuickChatSheet)
  const createNewChatWith = useCallback(
    (chars: Character[], sceneText: string, customTitle?: string) => {
      if (chars.length === 0) return;
      if (stateRef.current.gems < COST.create) {
        showBanner(`You need ${COST.create - stateRef.current.gems} more gems to start a chat.`);
        setShopOpen(true);
        return;
      }

      const id = `chat-${Date.now()}`;
      const tileId = `tl-${Date.now()}`;
      const names = chars.map((c) => c.name);
      const label = formatTileLabel(names);
      const title =
        customTitle ||
        (sceneText.trim()
          ? sceneText.trim().split(/[.!?]/)[0].slice(0, 28)
          : label);
      const isNameTitle = !customTitle && !sceneText.trim();

      const ownTagline = chars.length === 1 ? chars[0].tagline : undefined;
      const tagline =
        ownTagline ||
        (sceneText.trim() || chars[0].tagline || chars[0].persona || '')
          .split(/(?<=[.!?])\s/)[0]
          .trim() ||
        undefined;

      const newChat: ChatThread = {
        id,
        title,
        isNameTitle,
        characterIds: chars.map((c) => c.id),
        avatars: chars.slice(0, 2).map((c) => c.face),
        scene: sceneText,
        tagline,
        preview: `${chars[0].name}: Starting scene...`,
        timestamp: 'Now',
        section: 'today',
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
        searchNames: [...names, ...chars.flatMap((c) => c.tags ?? [])].join(' '),
        tagline,
      };

      // Each chat with a character takes their next opening.
      const openingFor = (char: Character, isSecondInGroup: boolean) => {
        const lines = openingLines(char, sceneText, isSecondInGroup);
        const chatsBefore = stateRef.current.chats.filter((c) => c.characterIds.includes(char.id));
        return lines[chatsBefore.length % lines.length];
      };
      const firstLine = openingFor(chars[0], false);
      const secondLine = chars.length > 1 ? openingFor(chars[1], true) : '';

      setState((prev) => ({
        ...prev,
        gems: prev.gems - COST.create,
        chats: [newChat, ...prev.chats],
        tiles: [newTile, ...prev.tiles],
      }));

      setCreateOpen(false);
      setQuickChatCharId(null);
      setActiveChatId(id);
      setActiveTab('home');

      // Stream opening line(s)
      streamCharacterMessage(id, chars[0].id, firstLine, () => {
        if (secondLine) streamCharacterMessage(id, chars[1].id, secondLine);
      });
    },
    [showBanner, streamCharacterMessage],
  );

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
      } else {
        showBanner(`Added ${char.name} to your characters.`);
      }
      setAddCharMode('closed');
    },
    [addCharTarget, bumpSilhouette, showBanner],
  );

  // Customize dialog
  const handleOpenCustomize = useCallback(() => {
    setThemeDraft(stateRef.current.theme ?? OWN_LOOK);
  }, []);

  const handleDiscardTheme = useCallback(() => {
    setIsLeavingTheme(false);
    setThemeDraft(null);
  }, []);

  /** Cancel, a click outside and Escape all come here, so none loses changes. */
  const handleCancelTheme = useCallback(() => {
    if (themeDraft && !isSameTheme(themeDraft, stateRef.current.theme ?? OWN_LOOK)) setIsLeavingTheme(true);
    else handleDiscardTheme();
  }, [handleDiscardTheme, themeDraft]);

  const handleSaveTheme = useCallback(() => {
    if (!themeDraft) return;
    setState((prev) => ({ ...prev, theme: themeDraft }));
    setThemeDraft(null);
    showBanner('Your look is saved.');
  }, [showBanner, themeDraft]);

  const handleApplyStyle = useCallback((next: Theme) => {
    setState((prev) => ({ ...prev, gems: prev.gems - COST.style, theme: next }));
    setThemeDraft(next);
    // Applying saves, so there is nothing left to ask about.
    setIsLeavingTheme(false);
  }, []);

  const handleBackground = useCallback(
    (backgroundImage: string | undefined, isPaid = false) => {
      setBackgroundStep('closed');
      // From Customize it joins the unsaved look, unless gems were spent on it.
      // It takes the place of a gradient or an upload.
      const wear = (from: Theme) => cleanTheme({ ...withoutFill(from, 'background'), backgroundImage });
      if (themeDraft) setThemeDraft(wear(themeDraft));
      if (themeDraft && !isPaid) return;
      setState((prev) => ({ ...prev, theme: wear(prev.theme ?? OWN_LOOK) }));
      if (!themeDraft) showBanner(backgroundImage ? 'Background changed.' : 'Background picture removed.');
    },
    [showBanner, themeDraft],
  );

  const handleContextMenu = (e: React.MouseEvent) => {
    if (!(e.target instanceof Element) || !e.target.matches(BARE_BACKGROUND)) return;
    e.preventDefault();
    setBackgroundStep('source');
  };

  // Gem purchase completion
  const handleCompletePurchase = useCallback(
    (pack: GemPack) => {
      setSelectedPack(null);
      setShopOpen(false);
      setState((prev) => ({ ...prev, gems: prev.gems + pack.gems }));
      showBanner(`Added ${pack.gems.toLocaleString()} gems.`);

      if (pendingUnlock) {
        const target = pendingUnlock;
        window.setTimeout(() => {
          handleUnlockMedia(target.chatId, target.messageId);
        }, 680);
      }
    },
    [handleUnlockMedia, pendingUnlock, showBanner],
  );

  // Home tile actions: Pin, Rename, Delete, Duplicate
  const handleTogglePin = useCallback((tileId: string) => {
    setState((prev) => ({
      ...prev,
      tiles: prev.tiles.map((t) =>
        t.id === tileId ? { ...t, pinned: !t.pinned } : t,
      ),
    }));
  }, []);

  const handleConfirmRename = useCallback(
    (tileId: string, nextLabel: string) => {
      const formatted = nextLabel.startsWith('"') ? nextLabel : `"${nextLabel}"`;
      setState((prev) => {
        const targetTile = prev.tiles.find((t) => t.id === tileId);
        return {
          ...prev,
          tiles: prev.tiles.map((t) =>
            t.id === tileId
              ? { ...t, label: formatted, searchNames: `${t.searchNames} ${nextLabel}` }
              : t,
          ),
          chats: targetTile
            ? prev.chats.map((c) =>
                c.id === targetTile.chatId ? { ...c, title: formatted } : c,
              )
            : prev.chats,
        };
      });
      setRenameOpen(false);
      setMenuTileId(null);
      showBanner(`Renamed to ${formatted}.`);
    },
    [showBanner],
  );

  const handleConfirmDelete = useCallback(
    (tileId: string) => {
      const targetTile = stateRef.current.tiles.find((t) => t.id === tileId);
      setState((prev) => ({
        ...prev,
        tiles: prev.tiles.filter((t) => t.id !== tileId),
        chats: targetTile
          ? prev.chats.filter((c) => c.id !== targetTile.chatId)
          : prev.chats,
      }));
      if (targetTile && activeChatId === targetTile.chatId) {
        setActiveChatId(null);
      }
      setConfirmDelete(false);
      setMenuTileId(null);
      showBanner('Chat deleted.');
    },
    [activeChatId, showBanner],
  );

  const handleDuplicateTile = useCallback(
    (tileId: string) => {
      const sourceTile = stateRef.current.tiles.find((t) => t.id === tileId);
      if (!sourceTile) return;
      const sourceChat = stateRef.current.chats.find((c) => c.id === sourceTile.chatId);
      const newChatId = `chat-dup-${Date.now()}`;
      const newTileId = `tl-dup-${Date.now()}`;

      const dupTile: HomeTile = {
        ...sourceTile,
        id: newTileId,
        chatId: newChatId,
        pinned: false,
      };
      const dupChat: ChatThread | null = sourceChat
        ? {
            ...sourceChat,
            id: newChatId,
            homeTileId: newTileId,
            timestamp: 'Now',
            section: 'today',
            messages: sourceChat.messages.map((m, idx) => ({
              ...m,
              id: `${newChatId}-m${idx}`,
            })),
          }
        : null;

      setState((prev) => {
        const idx = prev.tiles.findIndex((t) => t.id === tileId);
        const nextTiles = [...prev.tiles];
        nextTiles.splice(idx + 1, 0, dupTile);
        return {
          ...prev,
          tiles: nextTiles,
          chats: dupChat ? [dupChat, ...prev.chats] : prev.chats,
        };
      });
      setMenuTileId(null);
      showBanner(`Duplicated ${sourceTile.label}.`);
    },
    [showBanner],
  );

  // Chat header actions: Rename, Restart, Duplicate, Remove
  const handleConfirmRenameChat = useCallback(
    (chatId: string, nextLabel: string) => {
      const targetChat = stateRef.current.chats.find((c) => c.id === chatId);
      if (!targetChat) return;
      const useQuotes = !!targetChat.homeTileId || targetChat.isNameTitle;
      const formatted = useQuotes
        ? nextLabel.startsWith('"')
          ? nextLabel
          : `"${nextLabel}"`
        : nextLabel;
      setState((prev) => ({
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId ? { ...c, title: formatted } : c,
        ),
        tiles: targetChat.homeTileId
          ? prev.tiles.map((t) =>
              t.id === targetChat.homeTileId
                ? { ...t, label: formatted, searchNames: `${t.searchNames} ${nextLabel}` }
                : t,
            )
          : prev.tiles,
      }));
      setRenameOpen(false);
      setRenameChatId(null);
      showBanner(`Renamed to ${formatted}.`);
    },
    [showBanner],
  );

  const handleRestartChat = useCallback(
    (chatId: string) => {
      const targetChat = stateRef.current.chats.find((c) => c.id === chatId);
      if (!targetChat) return;
      const { messages, preview } = getRestartMessagesForChat(targetChat, charactersById);
      setState((prev) => ({
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                messages,
                preview,
                timestamp: 'Now',
                unread: undefined,
              }
            : c,
        ),
      }));
      setRestartChatId(null);
      showBanner('Chat restarted.');
    },
    [charactersById, showBanner],
  );

  const handleDuplicateChat = useCallback(
    (chatId: string) => {
      const sourceChat = stateRef.current.chats.find((c) => c.id === chatId);
      if (!sourceChat) return;
      const sourceTile = sourceChat.homeTileId
        ? stateRef.current.tiles.find((t) => t.id === sourceChat.homeTileId)
        : undefined;
      const stamp = Date.now();
      const newChatId = `chat-dup-${stamp}`;
      const newTileId = sourceTile ? `tl-dup-${stamp}` : undefined;

      const dupTile: HomeTile | null =
        sourceTile && newTileId
          ? {
              ...sourceTile,
              id: newTileId,
              chatId: newChatId,
              pinned: false,
            }
          : null;

      const dupChat: ChatThread = {
        ...sourceChat,
        id: newChatId,
        title: sourceTile ? sourceChat.title : `${sourceChat.title} (Copy)`,
        homeTileId: newTileId,
        timestamp: 'Now',
        unread: undefined,
        section: 'today',
        messages: sourceChat.messages.map((m, idx) => ({
          ...m,
          id: `${newChatId}-m${idx}`,
          streaming: false,
          typing: false,
        })),
      };

      setState((prev) => {
        let nextTiles = prev.tiles;
        if (dupTile && sourceTile) {
          const idx = prev.tiles.findIndex((t) => t.id === sourceTile.id);
          nextTiles = [...prev.tiles];
          nextTiles.splice(idx >= 0 ? idx + 1 : 0, 0, dupTile);
        }
        return {
          ...prev,
          tiles: nextTiles,
          chats: [dupChat, ...prev.chats],
        };
      });
      setActiveChatId(newChatId);
      setDuplicateChatId(null);
      showBanner('Chat duplicated.');
    },
    [showBanner],
  );

  const handleConfirmRemoveChat = useCallback(
    (chatId: string) => {
      const targetChat = stateRef.current.chats.find((c) => c.id === chatId);
      setState((prev) => ({
        ...prev,
        chats: prev.chats.filter((c) => c.id !== chatId),
        tiles: targetChat?.homeTileId
          ? prev.tiles.filter((t) => t.id !== targetChat.homeTileId)
          : prev.tiles,
      }));
      if (activeChatId === chatId) {
        setActiveChatId(null);
      }
      setRemoveChatId(null);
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
      } else if (removeChatId) {
        setRemoveChatId(null);
      } else if (restartChatId) {
        setRestartChatId(null);
      } else if (duplicateChatId) {
        setDuplicateChatId(null);
      } else if (confirmDelete) {
        setConfirmDelete(false);
      } else if (renameOpen) {
        setRenameOpen(false);
        setRenameChatId(null);
      } else if (settingsModal) {
        setSettingsModal(null);
      } else if (selectedPack) {
        setSelectedPack(null);
      } else if (shopOpen) {
        setShopOpen(false);
      } else if (menuTileId) {
        setMenuTileId(null);
      } else if (backgroundStep !== 'closed') {
        setBackgroundStep('closed');
      } else if (themeDraft) {
        handleCancelTheme();
      } else if (addCharMode !== 'closed') {
        // The photo steps sit on top of the form, and the list on the choice.
        if (addCharMode === 'source' || addCharMode === 'generate') setAddCharMode('form');
        else setAddCharMode(addCharMode === 'existing' ? 'choose' : 'closed');
      } else if (quickChatCharId) {
        setQuickChatCharId(null);
      } else if (createOpen) {
        setCreateOpen(false);
      } else if (drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    addCharMode,
    backgroundStep,
    confirmDelete,
    createOpen,
    drawerOpen,
    lightboxItem,
    menuTileId,
    quickChatCharId,
    duplicateChatId,
    handleCancelTheme,
    removeChatId,
    renameOpen,
    restartChatId,
    selectedPack,
    settingsModal,
    shopOpen,
    themeDraft,
  ]);

  const joinable = state.characters.filter((c) => !createChars.some((p) => p.id === c.id));
  const currentSceneTitle = activeChat?.title ?? '';
  const currentSceneSummary = activeChat?.scene ?? '';
  const activeChatDescription = activeChat
    ? (activeChat.homeTileId
        ? state.tiles.find((t) => t.id === activeChat.homeTileId)?.tagline
        : undefined) ||
      activeChat.tagline ||
      activeChat.scene.split(/(?<=[.!?])\s/)[0]?.trim() ||
      undefined
    : undefined;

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
    <div className="app-shell" {...shellTheme}>
      <IconSprite />
      <div role="status" aria-live="polite" className="sr-only">
        {liveStatus}
      </div>

      {/* Behind the menu, for when it is see-through. */}
      {isDesktop && !!theme.looks?.menu?.levels?.clear && <Backdrop place="shell" />}
      <MenuCover open={drawerOpen} />
      <Sidebar
        open={drawerOpen}
        activeTab={activeTab}
        activeChatId={activeChatId}
        characters={state.characters}
        chats={state.chats}
        theme={theme}
        onCloseDrawer={() => setDrawerOpen(false)}
        onSelectTab={handleSelectTab}
        onOpenCreate={handleOpenCreate}
        onOpenCustomize={handleOpenCustomize}
        onOpenQuickChat={(charId) => {
          bumpSilhouette();
          setQuickChatCharId(charId);
        }}
        onOpenChat={handleOpenChat}
      />

      <main className="main-area" onContextMenu={handleContextMenu}>
        <HomeView
          tiles={state.tiles}
          gems={displayGems}
          gemPulseKey={gemPulseKey}
          behind={createOpen || !!themeDraft}
          layoutKey={`${theme.tileSize}/${theme.tileSpacing}`}
          scrollTopKey={homeTopKey}
          pushed={!!activeChatId}
          onOpenCreate={handleOpenCreate}
          onOpenShop={() => setShopOpen(true)}
          onOpenTileChat={handleOpenChat}
          onOpenTileMenu={(tileId) => setMenuTileId(tileId)}
          onTogglePin={handleTogglePin}
        />

        {activeTab !== 'home' && !activeChatId && <Backdrop place="tab" />}
        {activeTab !== 'home' && !activeChatId && (
          <TabsView
            activeTab={activeTab}
            gems={displayGems}
            gemPulseKey={gemPulseKey}
            characters={state.characters}
            chats={state.chats}
            media={state.media}
            settings={state.settings}
            accountProvider={state.account.provider}
            silhouette={currentSilhouette}
            onOpenShopSheet={() => setShopOpen(true)}
            onSelectPack={(pack) => setSelectedPack(pack)}
            onOpenChat={handleOpenChat}
            onOpenQuickChat={(charId) => {
              bumpSilhouette();
              setQuickChatCharId(charId);
            }}
            onAddNewCharacter={() => {
              setAddCharTarget('profile');
              setAddCharMode('form');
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
        )}

        <ChatView
          chat={activeChat}
          description={activeChatDescription}
          charactersById={charactersById}
          gems={displayGems}
          gemPulseKey={gemPulseKey}
          drawerOpen={drawerOpen}
          autoplayVideos={state.settings.autoplayVideos}
          onOpenDrawer={() => setDrawerOpen(true)}
          onOpenShop={() => setShopOpen(true)}
          onSendMessage={handleSendMessage}
          onRequestMedia={handleRequestMedia}
          onUnlockMedia={handleUnlockMedia}
          onOpenLightbox={(item) => setLightboxItem(item)}
          onRenameChat={(id) => {
            setMenuTileId(null);
            setRenameChatId(id);
            setRenameOpen(true);
          }}
          onRestartChat={(id) => setRestartChatId(id)}
          onDuplicateChat={(id) => setDuplicateChatId(id)}
          onRemoveChat={(id) => setRemoveChatId(id)}
        />

        {!activeChatId && (
          <MobileDock
            activeTab={activeTab}
            theme={theme}
            onSelectTab={handleSelectTab}
            onOpenCreate={handleOpenCreate}
            onOpenCustomize={handleOpenCustomize}
          />
        )}
      </main>

      <CreateChatSheet
        open={createOpen}
        behind={addCharMode !== 'closed'}
        selectedCharacters={createChars}
        silhouette={currentSilhouette}
        onClose={() => setCreateOpen(false)}
        onOpenAddCharacter={() => {
          setAddCharTarget('create');
          setAddCharMode('choose');
        }}
        onRemoveCharacter={(id) =>
          setCreateChars((prev) => prev.filter((c) => c.id !== id))
        }
        onCreateChat={(scene) => createNewChatWith(createChars, scene)}
      />

      <QuickChatSheet
        open={!!quickChatCharId}
        behind={addCharMode !== 'closed'}
        initialCharacterId={quickChatCharId}
        characters={state.characters}
        currentSceneTitle={currentSceneTitle}
        currentSceneSummary={currentSceneSummary}
        silhouette={currentSilhouette}
        onClose={() => setQuickChatCharId(null)}
        onAddCharacter={() => {
          setAddCharTarget('quick');
          setAddCharMode('form');
        }}
        onStartChat={(charIds, scene, useSame) => {
          const picked = charIds
            .map((id) => charactersById[id])
            .filter((c): c is Character => !!c);
          createNewChatWith(
            picked,
            scene,
            useSame ? currentSceneTitle : undefined,
          );
        }}
      />

      <AddCharacterFlow
        mode={addCharMode}
        isDesktop={isDesktop}
        gems={state.gems}
        silhouette={currentSilhouette}
        offersExisting={addCharTarget === 'create'}
        existing={joinable}
        room={MAX_CHAT_CHARACTERS - createChars.length}
        onModeChange={setAddCharMode}
        onNeedGems={() => setShopOpen(true)}
        onPayForPhoto={() =>
          setState((prev) => ({ ...prev, gems: prev.gems - COST.generate }))
        }
        onCreateCharacter={handleCharacterCreated}
        onPickExisting={(chars) => {
          setCreateChars((prev) => [...prev, ...chars].slice(0, MAX_CHAT_CHARACTERS));
          setAddCharMode('closed');
        }}
      />

      <CustomizeSheet
        open={!!themeDraft}
        isDesktop={isDesktop}
        gems={state.gems}
        character={state.characters[0]}
        silhouette={currentSilhouette}
        draft={theme}
        saved={state.theme ?? OWN_LOOK}
        onChange={setThemeDraft}
        onCancel={handleCancelTheme}
        isLeaving={isLeavingTheme}
        onStay={() => setIsLeavingTheme(false)}
        onDiscard={handleDiscardTheme}
        onSave={handleSaveTheme}
        onApply={handleApplyStyle}
        onNeedGems={() => setShopOpen(true)}
        isChoosingBackground={backgroundStep !== 'closed'}
        onChooseBackground={() => setBackgroundStep('source')}
      />

      <PhotoSource
        step={backgroundStep}
        name="background"
        title="Change background"
        isDesktop={isDesktop}
        gems={state.gems}
        describeLabel="Describe it"
        placeholder="Rainy city street at night, neon signs, soft blur"
        slotArt={<Icon name="image" />}
        maxSide={BACKGROUND_SIDE}
        draw={(description) => drawBackdrop(sceneColors(description))}
        onStepChange={setBackgroundStep}
        onNeedGems={() => setShopOpen(true)}
        onPay={() => setState((prev) => ({ ...prev, gems: prev.gems - COST.generate }))}
        onPhoto={handleBackground}
        onRemove={
          theme.backgroundImage || theme.looks?.background?.fill ? () => handleBackground(undefined) : undefined
        }
      />

      <ShopSheets
        shopOpen={shopOpen}
        selectedPack={selectedPack}
        currentGems={state.gems}
        onCloseShop={() => setShopOpen(false)}
        onSelectPack={(pack) => setSelectedPack(pack)}
        onClosePay={() => setSelectedPack(null)}
        onCompletePurchase={handleCompletePurchase}
      />

      <TileMenuModal
        tile={menuTile}
        confirmDelete={confirmDelete}
        removeChat={removeChat}
        restartChat={restartChat}
        duplicateChat={duplicateChat}
        renameChat={renameChat}
        renameOpen={renameOpen}
        settingsModal={settingsModal}
        accountProvider={state.account.provider}
        currentLanguage={state.settings.language}
        lightboxItem={lightboxItem}
        onCloseMenu={() => {
          setMenuTileId(null);
          setConfirmDelete(false);
          setRenameOpen(false);
        }}
        onOpenRename={() => setRenameOpen(true)}
        onCloseRename={() => {
          setRenameOpen(false);
          setRenameChatId(null);
        }}
        onConfirmRename={handleConfirmRename}
        onConfirmRenameChat={handleConfirmRenameChat}
        onOpenDeleteConfirm={() => setConfirmDelete(true)}
        onCloseDeleteConfirm={() => setConfirmDelete(false)}
        onConfirmDelete={handleConfirmDelete}
        onCloseRemoveChat={() => setRemoveChatId(null)}
        onConfirmRemoveChat={handleConfirmRemoveChat}
        onCloseRestartChat={() => setRestartChatId(null)}
        onConfirmRestartChat={handleRestartChat}
        onCloseDuplicateChat={() => setDuplicateChatId(null)}
        onConfirmDuplicateChat={handleDuplicateChat}
        onDuplicateTile={handleDuplicateTile}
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
          {bannerText}
        </div>
      )}
    </div>
    </LookContext>
  );
}
