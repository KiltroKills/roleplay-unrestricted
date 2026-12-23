import { createContext, useContext, useEffect, useRef, type CSSProperties } from 'react';
import type { Theme } from '../types';
import { cn } from '../lib/cn';
import { coverOf, levelOf, optionOf, type Cover } from '../lib/looks';

/** Which page is in front. Only its background video plays. */
type Place = 'home' | 'tab' | 'chat';

export const LookContext = createContext<{ theme: Theme; moves: boolean; front: Place }>({
  theme: {},
  moves: true,
  front: 'home',
});

/** A silent video that plays round and round. */
export function LoopVideo({ src, speed, className }: { src: string; speed: number; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.defaultPlaybackRate = speed;
    video.playbackRate = speed;
  }, [speed, src]);

  useEffect(() => {
    const play = () => {
      if (!document.hidden) void ref.current?.play().catch(() => undefined);
    };
    play();
    // Some browsers stop a background video while the tab is hidden.
    document.addEventListener('visibilitychange', play);
    return () => document.removeEventListener('visibilitychange', play);
  }, [src]);

  return (
    <video ref={ref} className={className} src={src} muted loop autoPlay playsInline disablePictureInPicture tabIndex={-1} />
  );
}

/** The background's picture or gradient: a fill, or the photo set by right click. */
export function backgroundCover(theme: Theme, moves: boolean): Cover | null {
  const cover = coverOf('background', theme.looks?.background, moves);
  if (cover) return cover;
  return theme.backgroundImage ? { css: `url("${theme.backgroundImage}")`, speed: 1 } : null;
}

/** What the background is covered with, behind one page. */
export function Backdrop({ place }: { place: Place | 'shell' }) {
  const { theme, front } = useContext(LookContext);
  return <BackgroundLayer theme={theme} className={cn('backdrop', place)} plays={front === place} />;
}

/** A theme's background as a layer of its own. Nothing while it is a plain colour. */
export function BackgroundLayer({
  theme,
  className,
  plays,
  style,
}: {
  theme: Theme;
  className: string;
  plays: boolean;
  style?: CSSProperties;
}) {
  const { moves } = useContext(LookContext);
  const look = theme.looks?.background;
  const cover = backgroundCover(theme, moves);
  if (!cover) return null;
  const dim = levelOf('background', look, 'dim');
  const blur = levelOf('background', look, 'blur');
  const fit = optionOf('background', look, 'fit');
  return (
    <div className={className} style={{ ...style, '--veil': `${dim}%` } as CSSProperties} aria-hidden="true">
      <div className="cover-box" style={blur > 0 ? { inset: blur * -2, filter: `blur(${blur}px)` } : undefined}>
        <div className="cover-art" data-fit={fit} style={{ backgroundImage: cover.css }} />
        {cover.video && plays && (
          <LoopVideo className={cn('cover-video', fit === 'fit' && 'whole')} src={cover.video} speed={cover.speed} />
        )}
      </div>
    </div>
  );
}

/** What the menu is covered with. It sits behind the menu, which scrolls. */
export function MenuCover({ open }: { open: boolean }) {
  const { theme, moves } = useContext(LookContext);
  const look = theme.looks?.menu;
  const cover = coverOf('menu', look, moves);
  const clear = levelOf('menu', look, 'clear');
  if (!cover && clear === 0) return null;
  return (
    <div
      className={cn('menu-cover', open && 'open')}
      style={{ '--veil': `${levelOf('menu', look, 'dim')}%`, '--clear': clear / 100 } as CSSProperties}
      aria-hidden="true"
    >
      {cover && (
        <div className="menu-cover-art">
          <div className="cover-box" style={{ transform: `scale(${levelOf('menu', look, 'scale') / 100})` }}>
            <div className="cover-art" style={{ backgroundImage: cover.css }} />
            {cover.video && <LoopVideo className="cover-video" src={cover.video} speed={cover.speed} />}
          </div>
        </div>
      )}
    </div>
  );
}
