import { useContext, useEffect, useRef } from 'react';
import type { Character, ChatThread } from '../types';
import { LookContext } from './Covers';
import { Icon } from './Icons';
import { getImageDims } from '../data/assets';
import { playOn } from '../lib/faceVideo';
import { useUploads } from '../lib/uploads';

interface PortraitProps {
  photo: string;
  videoId?: string;
  alt?: string;
  /** Something covers it, so its video waits. */
  isCovered?: boolean;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high';
}

/** The address of a character's video, while things may move. */
function useVideoOf(videoId: string | undefined): string | undefined {
  const { moves } = useContext(LookContext);
  const uploads = useUploads();
  return videoId && moves ? uploads.find((u) => u.id === videoId)?.video : undefined;
}

/** A character's photo, or their video, silent and round and round, while things may move. */
export function Portrait({ photo, videoId, alt = '', isCovered = false, loading, fetchPriority }: PortraitProps) {
  const video = useVideoOf(videoId);
  if (video) return <PortraitVideo src={video} poster={photo} alt={alt} isCovered={isCovered} />;
  const dims = getImageDims(photo);
  return (
    <img
      src={photo}
      alt={alt}
      width={dims.width}
      height={dims.height}
      decoding="async"
      loading={loading}
      fetchPriority={fetchPriority}
    />
  );
}

/**
 * Has its video only while it is in view, and its photo the rest of the time.
 * A page can hold more characters than a browser lets play at once.
 */
function PortraitVideo({
  src,
  poster,
  alt,
  isCovered,
}: {
  src: string;
  poster: string;
  alt: string;
  isCovered: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || isCovered) return;
    let isInView = false;
    // Some browsers stop a video while the tab is hidden, and leave it at that.
    const play = () => {
      if (isInView && !document.hidden) void video.play().catch(() => undefined);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting === isInView) return;
        isInView = entry.isIntersecting;
        if (isInView) {
          if (video.getAttribute('src') !== src) video.src = src;
          play();
        } else {
          video.removeAttribute('src');
          video.load();
        }
      },
      { rootMargin: '80px' },
    );
    observer.observe(video);
    document.addEventListener('visibilitychange', play);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', play);
      video.pause();
    };
  }, [isCovered, src]);

  const dims = getImageDims(poster);
  return (
    <video
      ref={ref}
      poster={poster}
      width={dims.width}
      height={dims.height}
      aria-label={alt || undefined}
      aria-hidden={!alt}
      muted
      loop
      playsInline
      disablePictureInPicture
      tabIndex={-1}
    />
  );
}

/**
 * A character where they are small and there can be many of them: beside a message
 * or in a list. The words next to it say who it is.
 */
export function Face({ src, videoId, className }: { src: string; videoId?: string; className?: string }) {
  const video = useVideoOf(videoId);
  if (video) return <FaceVideo src={video} still={src} className={className} />;
  const dims = getImageDims(src);
  return <img src={src} alt="" className={className} width={dims.width} height={dims.height} decoding="async" />;
}

/** Shows the still until the first frame is drawn over it, and for good where the video cannot play. */
function FaceVideo({ src, still, className }: { src: string; still: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? playOn(ref.current, src) : undefined), [src]);
  return (
    <canvas
      ref={ref}
      className={className}
      style={{ background: `url("${still}") 50% 22% / cover no-repeat` }}
      aria-hidden="true"
    />
  );
}

/** The first two characters of a chat, for its row in a list and its top bar. Nobody can be in it, too. */
export function ChatFaces({ chat, charactersById }: { chat: ChatThread; charactersById: Record<string, Character> }) {
  if (chat.avatars.length === 0) {
    return (
      <span className="no-face" aria-hidden="true">
        <Icon name="user" />
      </span>
    );
  }
  return chat.avatars
    .slice(0, 2)
    .map((src, i) => <Face key={i} src={src} videoId={charactersById[chat.characterIds[i]]?.videoId} />);
}
