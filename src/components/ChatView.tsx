import { useEffect, useRef, useState } from 'react';
import type { Character, ChatMessage, ChatThread, MediaItem } from '../types';
import { Backdrop } from './Covers';
import { GemIcon, Icon, SendPlaneIcon } from './Icons';
import { GemPill } from './GemPill';
import { getImageDims } from '../data/assets';
import { COST } from '../data/seed';
import { formatComposerPlaceholder, formatSeconds, parseNarration } from '../lib/format';
import { cn } from '../lib/cn';
import { CAN_SPEAK, findVoice, useVoice } from '../lib/voice';

interface ChatViewProps {
  chat: ChatThread | null;
  description?: string;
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
  onRenameChat: (chatId: string) => void;
  onRestartChat: (chatId: string) => void;
  onDuplicateChat: (chatId: string) => void;
  onRemoveChat: (chatId: string) => void;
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
  onOpenShop,
  onUnlock,
  onOpenLightbox,
}: {
  media: NonNullable<ChatMessage['media']>;
  characterName: string;
  gems: number;
  autoplayVideos: boolean;
  onOpenShop: () => void;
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
            <b>You need {shortfall} more gems!</b>
            <button type="button" className="get" onClick={onOpenShop}>
              Get gems
            </button>
          </>
        ) : (
          <>
            <b>Unlock for {media.cost} gems</b>
            <button type="button" className="get" onClick={onUnlock}>
              Unlock
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function ChatView({
  chat,
  description,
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
  onRenameChat,
  onRestartChat,
  onDuplicateChat,
  onRemoveChat,
}: ChatViewProps) {
  const [draft, setDraft] = useState('');
  const [mediaMenuOpen, setMediaMenuOpen] = useState(false);
  const { playing, play, stop } = useVoice();
  const msgsRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  const isGroup = (chat?.characterIds.length ?? 0) > 1;
  const memberNames = (chat?.characterIds ?? []).map(
    (id) => charactersById[id]?.name ?? 'Character',
  );
  const placeholder = formatComposerPlaceholder(memberNames);

  // Auto-scroll when messages change
  useEffect(() => {
    const el = msgsRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [chat?.id, chat?.messages.length, chat?.messages[chat?.messages.length - 1]?.text]);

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
      aria-label={chat ? `Chat: ${chat.title}` : 'Chat'}
      aria-hidden={!chat}
      inert={!chat}
      data-slot="chat-view"
    >
      <div className="chat-main">
        <Backdrop place="chat" />
        <header className="chat-head">
          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-label="Open sidebar"
            aria-expanded={drawerOpen}
            onClick={onOpenDrawer}
          >
            <Icon name="menu" />
          </button>

          <div className="ch-title">
            <div className="avs">
              {(chat?.avatars ?? []).slice(0, 2).map((src, idx) => {
                const dims = getImageDims(src);
                return (
                  <img
                    key={idx}
                    src={src}
                    alt=""
                    width={dims.width}
                    height={dims.height}
                    decoding="async"
                  />
                );
              })}
            </div>
            {description && (
              <span className="ch-desc" title={description}>
                {description}
              </span>
            )}
          </div>

          {chat && (
            <div className="ch-actions" role="group" aria-label="Chat actions">
              <button
                type="button"
                className="ch-act-btn"
                aria-label="Rename Chat"
                title="Rename Chat"
                onClick={() => onRenameChat(chat.id)}
              >
                <Icon name="pencil" />
                <span className="ch-act-label">Rename Chat</span>
              </button>
              <button
                type="button"
                className="ch-act-btn"
                aria-label="Restart Chat"
                title="Restart Chat"
                onClick={() => onRestartChat(chat.id)}
              >
                <Icon name="replay" />
                <span className="ch-act-label">Restart Chat</span>
              </button>
              <button
                type="button"
                className="ch-act-btn"
                aria-label="Duplicate Chat"
                title="Duplicate Chat"
                onClick={() => onDuplicateChat(chat.id)}
              >
                <Icon name="copy" />
                <span className="ch-act-label">Duplicate Chat</span>
              </button>
              <button
                type="button"
                className="ch-act-btn red"
                aria-label="Remove Chat"
                title="Remove Chat"
                onClick={() => onRemoveChat(chat.id)}
              >
                <Icon name="trash" />
                <span className="ch-act-label">Remove Chat</span>
              </button>
            </div>
          )}

          <GemPill gems={gems} pulseKey={gemPulseKey} onClick={onOpenShop} />
        </header>

        <div className="msgs" ref={msgsRef}>
          <div className="msgs-in">
            {chat?.messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="m me">
                    <div className="bubble">{msg.text}</div>
                  </div>
                );
              }
              const ch = msg.characterId ? charactersById[msg.characterId] : undefined;
              const faceSrc = ch?.face || chat.avatars[0];
              const faceDims = getImageDims(faceSrc);
              const voice = CAN_SPEAK ? findVoice(ch?.voiceId) : undefined;
              const spoken = msg.streaming || msg.typing || msg.media ? '' : msg.text;
              return (
                <div key={msg.id} className={cn('m', msg.typing && 'typing')}>
                  <img
                    src={faceSrc}
                    alt=""
                    className="av"
                    width={faceDims.width}
                    height={faceDims.height}
                    decoding="async"
                  />
                  <div className="col">
                    {isGroup && ch && <span className="who">{ch.name}</span>}
                    {msg.typing ? (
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
                        onOpenShop={onOpenShop}
                        onUnlock={() => onUnlockMedia(chat.id, msg.id)}
                        onOpenLightbox={onOpenLightbox}
                      />
                    ) : (
                      <div className="bubble">
                        <FormattedText text={msg.text || ''} />
                      </div>
                    )}
                  </div>
                  {voice && spoken && (
                    <button
                      type="button"
                      className="m-say"
                      aria-label={
                        playing === msg.id ? 'Stop reading' : `Hear this in ${ch?.name}'s voice`
                      }
                      onClick={() =>
                        playing === msg.id ? stop() : play(msg.id, voice, spoken)
                      }
                    >
                      <Icon name={playing === msg.id ? 'stop' : 'vol'} />
                    </button>
                  )}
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
                placeholder={placeholder}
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
                <Icon name="image-plus" />
              </button>
            </div>
          </div>
        </footer>
      </div>
    </section>
  );
}
