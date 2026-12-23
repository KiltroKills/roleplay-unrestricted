import { useEffect, useRef, useState } from 'react';
import type { Character, ChatMessage, ChatThread, MediaItem } from '../types';
import { Backdrop } from './Covers';
import { GemIcon, Icon, SendPlaneIcon } from './Icons';
import { GemPill } from './GemPill';
import { Face } from './Portrait';
import { Says, useSays } from './Says';
import { getImageDims } from '../data/assets';
import { COST } from '../data/seed';
import { plainName } from '../lib/cast';
import { formatComposerPlaceholder, formatSeconds, moreGems, parseNarration } from '../lib/format';
import { cn } from '../lib/cn';
import { CAN_SPEAK, findVoice, useVoice } from '../lib/voice';

interface ChatViewProps {
  chat: ChatThread | null;
  /** What the chat is called on its tile. */
  name?: string;
  charactersById: Record<string, Character>;
  gems: number;
  gemPulseKey: number;
  drawerOpen: boolean;
  autoplayVideos: boolean;
  onOpenDrawer: () => void;
  onOpenShop: () => void;
  onSendMessage: (chatId: string, text: string) => void;
  onRequestMedia: (chatId: string, kind: 'photo' | 'video') => void;
  onUnlockMedia: (chatId: string, messageId: string) => void;
  onOpenLightbox: (item: MediaItem) => void;
  onEditChat: (chatId: string) => void;
  onChangeBehavior: (chatId: string) => void;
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
  name,
  charactersById,
  gems,
  gemPulseKey,
  drawerOpen,
  autoplayVideos,
  onOpenDrawer,
  onOpenShop,
  onSendMessage,
  onRequestMedia,
  onUnlockMedia,
  onOpenLightbox,
  onEditChat,
  onChangeBehavior,
}: ChatViewProps) {
  const [draft, setDraft] = useState('');
  const [mediaMenuOpen, setMediaMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { heard, isLoading, download, say, stop } = useVoice();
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

  // From the first message on it follows the last one
  useEffect(() => {
    const el = msgsRef.current;
    if (!el || isOpening) return;
    el.scrollTop = el.scrollHeight;
  }, [chat?.id, isOpening, messages.length, messages[messages.length - 1]?.text]);

  // Leaving a chat stops the line being read out
  useEffect(() => stop, [chat?.id, stop]);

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

  return (
    <section
      className={cn('chat-layer', !!chat && 'show', drawerOpen && 'drawer-open')}
      aria-label={name ? `Chat: ${name}` : 'Chat'}
      aria-hidden={!chat}
      inert={!chat}
      data-slot="chat-view"
    >
      <div className="chat-main">
        <Backdrop place="chat" />
        <div className={cn('chat-tools', isScrolled && 'stuck')}>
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
              <button type="button" className="ch-act-btn" onClick={() => onEditChat(chat.id)}>
                <Icon name="pencil" part="edit-chat" />
                <span className="long">
                  <Says part="edit-chat">Edit Chat</Says>
                </span>
                <span className="short">
                  <Says part="edit-chat">Edit</Says>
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
                {name && <h2 className="ch-name">{plainName(name)}</h2>}
                {/* Made from the scene, it would only say the first line of the intro twice. */}
                {chat.tagline && (chat.isTaglineSet || !intro.startsWith(chat.tagline)) && (
                  <p className="ch-tag">{chat.tagline}</p>
                )}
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
                  <div key={msg.id} className="m me">
                    <div className="bubble" data-own={msg.id}>
                      <span>{msg.text}</span>
                    </div>
                  </div>
                );
              }
              const ch = msg.characterId ? charactersById[msg.characterId] : undefined;
              const voice = CAN_SPEAK ? findVoice(ch?.voiceId) : undefined;
              const lead = msg.id === openerId ? intro : '';
              const spoken =
                msg.streaming || msg.typing || msg.media ? '' : [lead, msg.text].filter(Boolean).join('\n\n');
              // The scene is there from the start, so the dots are only for a line without one.
              const isTyping = msg.typing && !lead;
              return (
                <div
                  key={msg.id}
                  className={cn('m', isTyping && 'typing', (isOpening || i < talkStart) && 'intro')}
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
                              <Icon name={heard === msg.id ? 'stop' : 'vol'} />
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
                    ) : (
                      <div className="bubble" data-own={msg.id}>
                        {lead && <FormattedText text={lead} />}
                        {lead && msg.text && '\n\n'}
                        <FormattedText text={msg.text || ''} />
                      </div>
                    )}
                    {heard === msg.id && download && (
                      <p className="m-wait">
                        One-time voice download: {download.percent}% of {download.megabytes} MB
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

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
