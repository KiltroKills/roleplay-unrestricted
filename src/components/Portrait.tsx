import { useContext, useEffect, useRef } from 'react';
import { LookContext } from './Covers';
import { getImageDims } from '../data/assets';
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

/** A character's photo, or their video, silent and round and round, while things may move. */
export function Portrait({ photo, videoId, alt = '', isCovered = false, loading, fetchPriority }: PortraitProps) {
  const { moves } = useContext(LookContext);
  const uploads = useUploads();
  const video = videoId && moves ? uploads.find((u) => u.id === videoId)?.video : undefined;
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
