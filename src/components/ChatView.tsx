import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Character, ChatMessage, ChatThread, MediaItem, Persona } from '../types';
import { Backdrop } from './Covers';
import { GemIcon, Icon, SendPlaneIcon } from './Icons';
import { GemPill } from './GemPill';
import { MessageEditor } from './MessageEditor';
import { MessageMenu, type MessageMenuItem } from './MessageMenu';
import { Face } from './Portrait';
import { Says, useSays } from './Says';
import { getImageDims } from '../data/assets';
import { COST } from '../data/seed';
import { formatComposerPlaceholder, formatSeconds, moreGems, parseNarration } from '../lib/format';
import { cn } from '../lib/cn';
import { isPinned } from '../lib/memories';
import { INCOGNITO } from '../lib/personas';
import { CAN_SPEAK, useVoice, voiceOf } from '../lib/voice';

/** What the menu beside a message does with it. Editing happens right there. */
export type MessageAction = 'remove' | 'new-chat' | 'rewind' | 'pin' | 'report';

interface ChatViewProps {
  chat: ChatThread | null;
  /** Who the visitor plays as here. Missing for themselves. */
  persona?: Persona;
  /** What the chat is called on its tile. */
  name?: string;
  charactersById: Record<string, Character>;
  gems: number;
  gemPulseKey: number;
  drawerOpen: boolean;
  autoplayVideos: boolean;
  /** To the page the chat was opened from. */
  onBack: () => void;
  onOpenDrawer: () => void;
  onOpenShop: () => void;
  onSendMessage: (chatId: string, text: string) => void;
  onRequestMedia: (chatId: string, kind: 'photo' | 'video') => void;
  onUnlockMedia: (chatId: string, messageId: string) => void;
  onOpenLightbox: (item: MediaItem) => void;
  onEditChat: (chatId: string) => void;
  onChangeBehavior: (chatId: string) => void;
  onEditMemories: (chatId: string) => void;
  /** Asks first. */
  onResetChat: (chatId: string) => void;
  onChoosePersona: (chatId: string) => void;
  onCopy: (text: string) => void;
  /** Lets a character say something else instead. */
  onRefresh: (chatId: string, messageId: string) => void;
  onMessageAction: (action: MessageAction, chatId: string, messageId: string) => void;
  /** The scene comes along for the first message, which stands under it. */
  onEditMessage: (chatId: string, messageId: string, text: string, scene?: string) => void;
}

/** The visitor's own face: their persona's, or a hat and glasses. */
function OwnFace({ persona }: { persona?: Persona }) {
  if (persona) return <Face src={persona.photo} videoId={persona.videoId} className="av" />;
  return (
    <span className="av no-face">
      <Icon name="incognito" />
    </span>
  );
}

function FormattedText({ text }: { text: string }) {
  const segs = parseNarration(text);
  return (
    <>
      {segs.map((seg, i) =>
        seg.italic ? <em key={i}>{seg.text}</em> : <span key={i}>{seg.text}</span>,
      )}
    </>
  );
}

function MediaCard({
  media,
  characterName,
  gems,
  autoplayVideos,
  onUnlock,
  onOpenLightbox,
}: {
  media: NonNullable<ChatMessage['media']>;
  characterName: string;
  gems: number;
  autoplayVideos: boolean;
  onUnlock: () => void;
  onOpenLightbox: (item: MediaItem) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [elapsed, setElapsed] = useState('0:00');
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const v = videoRef.current;
    if (!v || media.kind !== 'video' || media.status !== 'done') return;
    if (autoplayVideos && !reducedMotion) {
      v.muted = true;
      v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  }, [media.kind, media.status, autoplayVideos, reducedMotion]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    const next = !muted;
    v.muted = next;
    setMuted(next);
  };

  const shortfall = Math.max(0, media.cost - gems);
  const imgDims = getImageDims(media.kind === 'photo' ? media.src : media.poster || media.src);

  return (
    <div
      className={cn(
        'media',
        media.status === 'done' && 'done',
        media.status === 'locked' && 'locked',
      )}
    >
      <div className="ld" aria-hidden={media.status !== 'generating'}>
        <span className="spin lt" />
      </div>

      {media.kind === 'photo' ? (
        <>
          <img
            src={media.src}
            alt=""
            className="blur"
            width={imgDims.width}
            height={imgDims.height}
            decoding="async"
          />
          <img
            src={media.src}
            alt={media.alt}
            className="sharp"
            width={imgDims.width}
            height={imgDims.height}
            decoding="async"
          />
          {media.status === 'done' && (
            <button
              type="button"
              className="media-hit"
              aria-label={`View photo: ${media.alt}`}
              onClick={() =>
                onOpenLightbox({
                  id: media.id,
                  kind: 'photo',
                  src: media.src,
                  thumb: media.src,
                  alt: media.alt,
                  characterName,
                })
              }
            />
          )}
        </>
      ) : (
        <>
          <img
            src={media.poster || media.src}
            alt=""
            className="blur"
            width={imgDims.width}
            height={imgDims.height}
            decoding="async"
          />
          <video
            ref={videoRef}
            src={media.src}
            poster={media.poster}
            muted={muted}
            playsInline
            loop
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={() => {
              const v = videoRef.current;
              if (!v || !v.duration) return;
              setProgress(Math.min(1, v.currentTime / v.duration));
              setElapsed(formatSeconds(v.currentTime));
            }}
          />
          {media.status === 'done' && (
            <button
              type="button"
              className="media-hit"
              aria-label={playing ? 'Pause video' : 'Play video'}
              onClick={togglePlay}
            />
          )}
          <div className="vbar" aria-hidden={media.status !== 'done'} inert={media.status !== 'done'}>
            <button
              type="button"
              className="vbar-btn"
              aria-label={playing ? 'Pause video' : 'Play video'}
              onClick={togglePlay}
            >
              <Icon name={playing ? 'pause' : 'play'} />
            </button>
            <div className="trk" aria-hidden="true">
              <i style={{ transform: `scaleX(${progress})` }} />
            </div>
            <span>{playing ? elapsed : media.duration || '0:06'}</span>
            <button
              type="button"
              className="vbar-btn"
              aria-label={muted ? 'Unmute video' : 'Mute video'}
              onClick={toggleMute}
            >
              <Icon name="vol-x" />
            </button>
          </div>
        </>
      )}

      <div className="lock" aria-hidden={media.status !== 'locked'} inert={media.status !== 'locked'}>
        <GemIcon />
        {shortfall > 0 ? (
          <>
            <b>You need {moreGems(shortfall)}!</b>
            <button type="button" className="get" onClick={onUnlock}>
              <span>Get gems</span>
            </button>
          </>
        ) : (
          <>
            <b>Unlock for {media.cost} gems</b>
            <button type="button" className="get" onClick={onUnlock}>
              <span>Unlock</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function ChatView({
  chat,
  persona,
  name,
  charactersById,
  gems,
  gemPulseKey,
  drawerOpen,
  autoplayVideos,
  onBack,
  onOpenDrawer,
  onOpenShop,
  onSendMessage,
  onRequestMedia,
  onUnlockMedia,
  onOpenLightbox,
  onEditChat,
  onChangeBehavior,
  onEditMemories,
  onResetChat,
  onChoosePersona,
  onCopy,
  onRefresh,
  onMessageAction,
  onEditMessage,
}: ChatViewProps) {
  const [draft, setDraft] = useState('');
  const [mediaMenuOpen, setMediaMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  /** The message whose menu is open, and the button it hangs from. */
  const [menu, setMenu] = useState<{ messageId: string; anchor: HTMLElement } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { heard, isLoading, say, stop } = useVoice();
  const mainRef = useRef<HTMLDivElement>(null);
  const msgsRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  const cast = (chat?.characterIds ?? []).flatMap((id) => charactersById[id] ?? []);
  const memberNames = (chat?.characterIds ?? []).map(
    (id) => charactersById[id]?.name ?? 'Character',
  );
  const placeholder = formatComposerPlaceholder(memberNames);
  const hint = useSays('composer', placeholder);

  const messages = chat?.messages ?? [];
  const intro = chat?.scene.trim() ?? '';
  // The first line carries the scene, unless nobody was there to say one.
  const openerId = messages[0]?.role === 'character' && !messages[0].media ? messages[0].id : undefined;
  const talkStart = messages.findIndex((m) => m.role === 'user' || m.media);
  const isOpening = talkStart < 0;

  // A chat that is all intro is read from its top, however long that is
  useEffect(() => {
    if (isOpening && msgsRef.current) msgsRef.current.scrollTop = 0;
  }, [chat?.id, isOpening, openerId]);

  // From the first message on it follows the last one, and stays where it is when one is taken out
  const seen = useRef<{ id?: string; count: number }>({ count: 0 });
  useEffect(() => {
    const el = msgsRef.current;
    const isShorter = seen.current.id === chat?.id && messages.length < seen.current.count;
    seen.current = { id: chat?.id, count: messages.length };
    if (!el || isOpening || isShorter) return;
    el.scrollTop = el.scrollHeight;
  }, [chat?.id, isOpening, messages.length, messages[messages.length - 1]?.text]);

  // Leaving a chat stops the line being read out
  useEffect(() => stop, [chat?.id, stop]);
  useEffect(() => {
    setMenu(null);
    setEditingId(null);
  }, [chat?.id]);

  // Close media popover on outside click
  useEffect(() => {
    if (!mediaMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setMediaMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [mediaMenuOpen]);

  // On a phone the open menu pushes the page aside. Another chat picked in it is there at once, and does not slide in.
  useLayoutEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    main.style.transition = 'none';
    void main.offsetWidth;
    main.style.transition = '';
  }, [chat?.id]);

  // Auto-size textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(132, ta.scrollHeight) + 'px';
  }, [draft]);

  const handleSend = () => {
    if (!chat) return;
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(chat.id, trimmed);
    setDraft('');
    setMediaMenuOpen(false);
  };

  /** What stands in a message's bubble. The first one has the scene above what is said. */
  const leadOf = (msg: ChatMessage) => (msg.id === openerId ? intro : '');
  const textOf = (msg: ChatMessage) => [leadOf(msg), msg.text].filter(Boolean).join('\n\n');

  // A line that is read out ends when it says something else, or is taken out of the chat
  const heardMessage = messages.find((m) => m.id === heard);
  const heardText = heardMessage && textOf(heardMessage);
  const reading = useRef<{ id: string | null; text?: string }>({ id: null });
  useEffect(() => {
    const was = reading.current;
    reading.current = { id: heard, text: heardText };
    if (heard && was.id === heard && was.text !== heardText) stop();
  }, [heard, heardText, stop]);

  const menuFor = (chatId: string, msg: ChatMessage): MessageMenuItem[] => {
    const act = (action: MessageAction) => () => onMessageAction(action, chatId, msg.id);
    const isMine = msg.role === 'user';
    const copy = { label: 'Copy', icon: 'copy', onPick: () => onCopy(textOf(msg)) };
    const branch = { label: 'New chat from here', icon: 'square-pen', onPick: act('new-chat') };
    const edit = { label: 'Edit message', icon: 'pen-line', onPick: () => setEditingId(msg.id) };
    const report = {
      label: msg.report ? 'Reported' : 'Report',
      icon: 'flag',
      isOff: !!msg.report,
      onPick: act('report'),
    };
    if (!isMine) return msg.media ? [branch, report] : [copy, branch, edit, report];
    const isLast = messages[messages.length - 1]?.id === msg.id;
    const pinned = !!chat && isPinned(chat, msg.id);
    return [
      copy,
      { label: 'Remove message', icon: 'circle-minus', onPick: act('remove') },
      branch,
      { label: 'Rewind to here', icon: 'rewind', isOff: isLast, onPick: act('rewind') },
      edit,
      { label: pinned ? 'Unpin message' : 'Pin message', icon: pinned ? 'pin' : 'pin-fill', onPick: act('pin') },
    ];
  };
  const menuMessage = menu && messages.find((m) => m.id === menu.messageId);

  const moreButton = (msg: ChatMessage, whose: string) => (
    <button
      type="button"
      className="m-more"
      aria-label={`More for ${whose} message`}
      aria-haspopup="menu"
      aria-expanded={menu?.messageId === msg.id}
      onClick={(e) => {
        const anchor = e.currentTarget;
        setMenu((open) => (open?.messageId === msg.id ? null : { messageId: msg.id, anchor }));
      }}
    >
      <Icon name="dots" part="more" />
    </button>
  );

  const editor = (chatId: string, msg: ChatMessage) => (
    <MessageEditor
      text={msg.text ?? ''}
      scene={leadOf(msg) || undefined}
      onCancel={() => setEditingId(null)}
      onSave={(text, scene) => {
        setEditingId(null);
        onEditMessage(chatId, msg.id, text, scene);
      }}
    />
  );

  return (
    <section
      className={cn('chat-layer', !!chat && 'show', drawerOpen && 'drawer-open')}
      aria-label={name ? `Chat: ${name}` : 'Chat'}
      aria-hidden={!chat}
      inert={!chat}
      data-slot="chat-view"
    >
      <div ref={mainRef} className="chat-main">
        <Backdrop place="chat" />
        <div className={cn('chat-tools', isScrolled && 'stuck')}>
          <button type="button" className="ch-back" onClick={onBack}>
            <Icon name="arrow-left" part="back" />
            <span>
              <Says part="back">Back</Says>
            </span>
          </button>
          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-label="Open sidebar"
            aria-expanded={drawerOpen}
            onClick={onOpenDrawer}
          >
            <Icon name="menu" part="menu-button" />
          </button>

          {chat && (
            <>
              <button type="button" className="ch-act-btn ch-behavior" onClick={() => onChangeBehavior(chat.id)}>
                <Icon name="smile" part="change-behavior" />
                <span className="long">
                  <Says part="change-behavior">Change Behavior</Says>
                </span>
                <span className="short">
                  <Says part="change-behavior">Behavior</Says>
                </span>
              </button>
              <button type="button" className="ch-act-btn ch-memories" onClick={() => onEditMemories(chat.id)}>
                <Icon name="brain" part="edit-memories" />
                <span className="long">
                  <Says part="edit-memories">Edit Memories</Says>
                </span>
                <span className="short">
                  <Says part="edit-memories">Memories</Says>
                </span>
              </button>
              <button type="button" className="ch-act-btn" onClick={() => onEditChat(chat.id)}>
                <Icon name="pencil" part="edit-chat" />
                <span className="long">
                  <Says part="edit-chat">Edit Chat</Says>
                </span>
                <span className="short">
                  <Says part="edit-chat">Edit</Says>
                </span>
              </button>
              <button type="button" className="ch-act-btn ch-reset" onClick={() => onResetChat(chat.id)}>
                <Icon name="replay" part="reset-chat" />
                <span className="long">
                  <Says part="reset-chat">Reset Chat</Says>
                </span>
                <span className="short">
                  <Says part="reset-chat">Reset</Says>
                </span>
              </button>
            </>
          )}

          <GemPill gems={gems} pulseKey={gemPulseKey} onClick={onOpenShop} />
        </div>

        <div className="msgs" ref={msgsRef} onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 8)}>
          <div className="msgs-in">
            {chat && (
              <header className="chat-cast">
                <div className="ch-faces" role="img" aria-label={memberNames.join(', ') || 'Nobody is in this chat'}>
                  {cast.map((c) => (
                    <Face key={c.id} src={c.face} videoId={c.videoId} />
                  ))}
                  {cast.length === 0 && (
                    <span className="no-face">
                      <Icon name="user" />
                    </span>
                  )}
                </div>
                {name && (
                  <div className="ch-title">
                    <h2 className="ch-name">{name}</h2>
                    <button type="button" className="ch-rename" aria-label="Edit chat" title="Edit chat" onClick={() => onEditChat(chat.id)}>
                      <Icon name="pencil" part="edit-name" />
                    </button>
                  </div>
                )}
                {/* Made from the scene, it would only say the first line of the intro twice. */}
                {chat.tagline && (chat.isTaglineSet || !intro.startsWith(chat.tagline)) && (
                  <p className="ch-tag">{chat.tagline}</p>
                )}
                <button type="button" className="ch-you" onClick={() => onChoosePersona(chat.id)}>
                  <OwnFace persona={persona} />
                  <span>Playing as {persona?.name ?? INCOGNITO.name}</span>
                  <Icon name="chev" />
                </button>
              </header>
            )}
            {intro && !openerId && (
              <div className="m intro">
                <div className="col">
                  <div className="bubble">
                    <FormattedText text={intro} />
                  </div>
                </div>
              </div>
            )}
            {chat?.messages.map((msg, i) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className={cn('m me', editingId === msg.id && 'editing')}>
                    <div className="col">
                      <div className="m-top">
                        {isPinned(chat, msg.id) && (
                          <span className="m-pin" role="img" aria-label="Pinned" title="Pinned">
                            <Icon name="pin-fill" />
                          </span>
                        )}
                        <span className="who">{persona?.name ?? INCOGNITO.name}</span>
                      </div>
                      {editingId === msg.id ? (
                        editor(chat.id, msg)
                      ) : (
                        <div className="bubble" data-own={msg.id}>
                          <span>{msg.text}</span>
                        </div>
                      )}
                    </div>
                    <div className="m-side">
                      <button
                        type="button"
                        className="m-you"
                        aria-label="Change who you play as"
                        title="Change who you play as"
                        onClick={() => onChoosePersona(chat.id)}
                      >
                        <OwnFace persona={persona} />
                      </button>
                      {editingId !== msg.id && moreButton(msg, 'your')}
                    </div>
                  </div>
                );
              }
              const ch = msg.characterId ? charactersById[msg.characterId] : undefined;
              const voice = CAN_SPEAK && ch ? voiceOf(ch) : undefined;
              const lead = leadOf(msg);
              const isReady = !msg.streaming && !msg.typing && msg.media?.status !== 'generating';
              const isEditing = isReady && editingId === msg.id;
              const spoken = isReady && !msg.media ? textOf(msg) : '';
              // The scene is there from the start, so the dots are only for a line without one.
              const isTyping = msg.typing && !lead;
              return (
                <div
                  key={msg.id}
                  className={cn(
                    'm',
                    isTyping && 'typing',
                    (isOpening || i < talkStart) && 'intro',
                    isEditing && 'editing',
                  )}
                >
                  <Face src={ch?.face || chat.avatars[0]} videoId={ch?.videoId} className="av" />
                  <div className="col">
                    {ch && (
                      <div className="m-top">
                        <span className="who">{ch.name}</span>
                        {voice && spoken && (
                          <button
                            type="button"
                            className="m-say"
                            aria-label={heard === msg.id ? 'Stop reading' : `Hear this in ${ch.name}'s voice`}
                            aria-busy={heard === msg.id && isLoading}
                            onClick={() => (heard === msg.id ? stop() : say(msg.id, voice, spoken))}
                          >
                            {heard === msg.id && isLoading ? (
                              <span className="spin lt" />
                            ) : (
                              <Icon name={heard === msg.id ? 'stop' : 'play-round'} />
                            )}
                          </button>
                        )}
                      </div>
                    )}
                    {isTyping ? (
                      <div className="bubble" aria-label={`${ch?.name || 'Character'} is typing`}>
                        <i />
                        <i />
                        <i />
                      </div>
                    ) : msg.media ? (
                      <MediaCard
                        media={msg.media}
                        characterName={ch?.name || 'Character'}
                        gems={gems}
                        autoplayVideos={autoplayVideos}
                        onUnlock={() => onUnlockMedia(chat.id, msg.id)}
                        onOpenLightbox={onOpenLightbox}
                      />
                    ) : isEditing ? (
                      editor(chat.id, msg)
                    ) : (
                      <div className="bubble" data-own={msg.id}>
                        {lead && <FormattedText text={lead} />}
                        {lead && msg.text && '\n\n'}
                        <FormattedText text={msg.text || ''} />
                      </div>
                    )}
                    {!msg.media && !isEditing && (
                      // It keeps its place while a line is on its way, so nothing jumps.
                      <button
                        type="button"
                        className="m-redo"
                        aria-label={`Another reply from ${ch?.name ?? 'them'}`}
                        title="Another reply"
                        disabled={!isReady}
                        onClick={() => onRefresh(chat.id, msg.id)}
                      >
                        <Icon name="refresh" part="refresh" />
                      </button>
                    )}
                    {isReady && !isEditing && moreButton(msg, `${ch?.name ?? 'this'}'s`)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {chat && menu && menuMessage && (
          <MessageMenu
            key={menu.messageId}
            anchor={menu.anchor}
            items={menuFor(chat.id, menuMessage)}
            onClose={() => setMenu(null)}
          />
        )}

        <footer className="composer-wrap">
          <div className="composer">
            <div className="cbox">
              <label htmlFor="chat-composer" className="sr-only">
                {placeholder}
              </label>
              <textarea
                id="chat-composer"
                ref={textareaRef}
                rows={1}
                className="cbox-input"
                placeholder={hint}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !window.matchMedia('(pointer: coarse)').matches
                  ) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
              />
              <button
                type="button"
                className="send"
                aria-label="Send message"
                disabled={draft.trim().length === 0}
                onClick={handleSend}
              >
                <SendPlaneIcon />
              </button>
            </div>

            <div className="cb-photo-wrap" ref={menuWrapRef}>
              {mediaMenuOpen && chat && (
                <div className="media-popover" role="menu" aria-label="Request photo or video">
                  <button
                    type="button"
                    role="menuitem"
                    className="media-pop-row"
                    onClick={() => {
                      setMediaMenuOpen(false);
                      onRequestMedia(chat.id, 'photo');
                    }}
                  >
                    <Icon name="image" />
                    <span>Request photo</span>
                    <span className="media-pop-cost">
                      <GemIcon />
                      {COST.photo}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="media-pop-row"
                    onClick={() => {
                      setMediaMenuOpen(false);
                      onRequestMedia(chat.id, 'video');
                    }}
                  >
                    <Icon name="video" />
                    <span>Request video</span>
                    <span className="media-pop-cost">
                      <GemIcon />
                      {COST.video}
                    </span>
                  </button>
                </div>
              )}
              <button
                type="button"
                className="cb-photo"
                aria-label="Request a photo or video"
                aria-expanded={mediaMenuOpen}
                onClick={() => setMediaMenuOpen((v) => !v)}
              >
                <Icon name="image-plus" part="add-photo" />
              </button>
            </div>
          </div>
        </footer>
      </div>
    </section>
  );
}
