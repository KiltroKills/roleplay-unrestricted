import { createContext, useContext, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Theme } from '../types';
import { cn } from '../lib/cn';
import { coverOf, levelOf, optionOf, type Cover } from '../lib/looks';
import { chatPageLook } from '../lib/own';
import { areaProps } from '../lib/theme';

/** Which page is in front. Only its background video plays. */
type Place = 'home' | 'tab' | 'chat';

interface LookInUse {
  /** The look of the whole app. */
  theme: Theme;
  /** The same with the background of the open page, tab or chat, for that part alone. */
  areas: Record<Place, Theme>;
  moves: boolean;
  front: Place;
}

export const LookContext = createContext<LookInUse>({
  theme: {},
  areas: { home: {}, tab: {}, chat: {} },
  moves: true,
  front: 'home',
});

/** The part of the app that a page, a tab or a chat fills. Its background goes no further than this. */
export function Area({ place, children }: { place: Place; children: ReactNode }) {
  const { areas, moves } = useContext(LookContext);
  return (
    <div className="area" {...areaProps(areas[place], moves)}>
      {children}
    </div>
  );
}

/** A silent video that plays round and round. */
export function LoopVideo({
  src,
  speed,
  className,
  style,
}: {
  src: string;
  speed: number;
  className?: string;
  style?: CSSProperties;
}) {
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
    <video ref={ref} className={className} style={style} src={src} muted loop autoPlay playsInline disablePictureInPicture tabIndex={-1} />
  );
}

/** The background's picture or gradient: a fill, or the photo set by right click. */
export function backgroundCover(theme: Theme, moves: boolean): Cover | null {
  const cover = coverOf('background', theme.looks?.background, moves);
  if (cover) return cover;
  return theme.backgroundImage ? { css: `url("${theme.backgroundImage}")`, speed: 1 } : null;
}

/** A chat's own background, when it has one: null while that is a plain colour. */
function chatCover(theme: Theme, moves: boolean) {
  const look = chatPageLook(theme);
  if (!look?.fill && !look?.color) return undefined;
  if (!look.fill || look.fill === 'none') return null;
  const { fill, dim = 0, blur = 0, zoom = 100, up = 50, speed = 100 } = look;
  const cover = coverOf('background', { fill, levels: { speed } }, moves);
  return cover && { cover, dim, blur, zoom, up };
}

/** What the background is covered with, behind one page. */
export function Backdrop({ place }: { place: Place | 'shell' }) {
  const { theme: app, areas, moves, front } = useContext(LookContext);
  const theme = place === 'shell' ? app : areas[place];
  const own = place === 'chat' ? chatCover(theme, moves) : undefined;
  if (own === null) return null;
  const look = theme.looks?.background;
  const cover = own?.cover ?? backgroundCover(theme, moves);
  if (!cover) return null;
  const dim = own?.dim ?? levelOf('background', look, 'dim');
  const blur = own?.blur ?? levelOf('background', look, 'blur');
  const fit = own ? 'fill' : optionOf('background', look, 'fit');
  const placed = own && {
    backgroundPosition: `50% ${own.up}%`,
    objectPosition: `50% ${own.up}%`,
    transform: own.zoom > 100 ? `scale(${own.zoom / 100})` : undefined,
  };
  return (
    <div className={cn('backdrop', place)} style={{ '--veil': `${dim}%` } as CSSProperties} aria-hidden="true">
      <div className="cover-box" style={blur > 0 ? { inset: blur * -2, filter: `blur(${blur}px)` } : undefined}>
        <div className="cover-art" data-fit={fit} style={{ backgroundImage: cover.css, ...placed }} />
        {cover.video && front === place && (
          <LoopVideo
            className={cn('cover-video', fit === 'fit' && 'whole')}
            style={placed}
            src={cover.video}
            speed={cover.speed}
          />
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
