import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Character, SilhouetteId, Theme } from '../types';
import { backgroundCover } from './Covers';
import { Icon, SilhouetteSvg } from './Icons';
import { MENU_ITEMS } from './Sidebar';
import { cn } from '../lib/cn';
import { coverOf, levelOf, menuSurface, optionOf, PARTS } from '../lib/looks';
import { getMenuOrder, isMenuItemHidden, readable, resolveColors } from '../lib/theme';

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** The background's video, image or gradient, with its own controls. */
export function BackgroundPreview({
  theme,
  onReplace,
  onRemove,
}: {
  theme: Theme;
  /** Left out for a gradient, which has nothing to replace. */
  onReplace?: () => void;
  onRemove: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState({ now: 0, all: 0 });
  const cover = backgroundCover(theme, true);
  const speed = cover?.speed ?? 1;
  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, [speed]);
  if (!cover) return null;

  const read = () => {
    const video = videoRef.current;
    if (video) setTime({ now: video.currentTime, all: Number.isFinite(video.duration) ? video.duration : 0 });
  };
  return (
    <div className="lk-clip" style={{ backgroundImage: cover.css }}>
      {cover.video && (
        <video
          ref={videoRef}
          src={cover.video}
          muted
          loop
          playsInline
          autoPlay={!window.matchMedia('(prefers-reduced-motion: reduce)').matches}
          disablePictureInPicture
          tabIndex={-1}
          aria-hidden="true"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={read}
          onLoadedMetadata={read}
        />
      )}
      <div className="lk-clip-top">
        {onReplace && (
          <button type="button" onClick={onReplace}>
            <Icon name="arrow-up" />
            Replace
          </button>
        )}
        <button type="button" aria-label="Remove from the background" title="Remove" onClick={onRemove}>
          <Icon name="trash" />
        </button>
      </div>
      {cover.video && (
        <div className="lk-clip-bar">
          <button
            type="button"
            aria-label={playing ? 'Pause the preview' : 'Play the preview'}
            onClick={() => {
              const video = videoRef.current;
              if (video?.paused) void video.play().catch(() => undefined);
              else video?.pause();
            }}
          >
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
          <span className="lk-rail" aria-hidden="true">
            <i style={{ width: `${time.all ? (time.now / time.all) * 100 : 0}%` }} />
          </span>
          <span>
            {clock(time.now)} / {clock(time.all)}
          </span>
        </div>
      )}
    </div>
  );
}

export function MenuPreview({ theme }: { theme: Theme }) {
  const look = theme.looks?.menu;
  const colors = resolveColors(theme);
  const ink = readable(colors.text, menuSurface(look, colors.menu) ?? colors.menu);
  const cover = coverOf('menu', look, false);
  const items = getMenuOrder(theme).filter((id) => !isMenuItemHidden(theme, id));
  return (
    <div
      className="lk-menu"
      data-menu-mark={optionOf('menu', look, 'mark')}
      style={{ '--lk-menu': colors.menu, '--lk-ink': ink, '--lk-mark': colors.buttons } as CSSProperties}
      aria-hidden="true"
    >
      {cover && (
        <div
          className="lk-menu-art"
          style={{
            backgroundImage: cover.css,
            transform: `scale(${levelOf('menu', look, 'scale') / 100})`,
          }}
        />
      )}
      {cover && <div className="lk-menu-dim" style={{ opacity: levelOf('menu', look, 'dim') / 100 }} />}
      {items.map((id, i) => (
        <div key={id} className={cn('lk-menu-row', i === 0 && 'on')}>
          <Icon name={MENU_ITEMS[id].icon} />
          {MENU_ITEMS[id].label}
        </div>
      ))}
    </div>
  );
}

/** A character of the visitor's own, or a silhouette before there is one. */
function CardArt({ character, silhouette }: { character?: Character; silhouette: SilhouetteId }) {
  return character ? (
    <span className="lk-photo" style={{ backgroundImage: `url("${character.photo}")` }} />
  ) : (
    <span className="lk-photo">
      <SilhouetteSvg id={silhouette} />
    </span>
  );
}

export function CardStyles({
  theme,
  character,
  silhouette,
  onPick,
}: {
  theme: Theme;
  character?: Character;
  silhouette: SilhouetteId;
  onPick: (style: string) => void;
}) {
  const picked = optionOf('cards', theme.looks?.cards, 'style');
  const art = <CardArt character={character} silhouette={silhouette} />;
  return (
    <div className="lk-cards">
      <div className="lk-card big" data-style={picked} aria-hidden="true">
        {art}
        <b>{character?.name ?? 'Name'}</b>
      </div>
      <div className="lk-styles" role="group" aria-label="Card style">
        {PARTS.cards.choices[0].options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={cn('lk-style', option.id === picked && 'on')}
            aria-pressed={option.id === picked}
            onClick={() => onPick(option.id)}
          >
            <span className="lk-card" data-style={option.id} aria-hidden="true">
              {art}
            </span>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TextPreview({ theme, name }: { theme: Theme; name: string }) {
  const colors = resolveColors(theme);
  return (
    <div
      className="lk-sample"
      data-text-fx={optionOf('text', theme.looks?.text, 'effect')}
      style={{ '--lk-page': colors.background, '--lk-ink': readable(colors.text, colors.background) } as CSSProperties}
      aria-hidden="true"
    >
      <b>{name}</b>
      <span>The small print stays easy to read.</span>
    </div>
  );
}

export function TextEffects({ theme, onPick }: { theme: Theme; onPick: (effect: string) => void }) {
  const picked = optionOf('text', theme.looks?.text, 'effect');
  return (
    <div className="lk-effects" role="group" aria-label="Text effect">
      {PARTS.text.choices[0].options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={cn('lk-style', option.id === picked && 'on')}
          aria-pressed={option.id === picked}
          onClick={() => onPick(option.id)}
        >
          <b className="lk-aa" data-text-fx={option.id} aria-hidden="true">
            Aa
          </b>
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Every button type, each drawn as the button it makes. */
export function ButtonTypes({
  theme,
  vars,
  onPick,
}: {
  theme: Theme;
  /** Paint for the samples while the app's own buttons are untouched. */
  vars: CSSProperties;
  onPick: (type: string) => void;
}) {
  const look = theme.looks?.buttons;
  const picked = optionOf('buttons', look, 'type');
  return (
    <div className="lk-types" role="group" aria-label="Button type" style={vars}>
      {PARTS.buttons.choices[0].options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={cn('lk-type', option.id === picked && 'on')}
          aria-pressed={option.id === picked}
          onClick={() => onPick(option.id)}
        >
          <span className="lk-btn" data-btn={option.id} data-btn-shape={optionOf('buttons', look, 'shape')}>
            {option.label}
          </span>
        </button>
      ))}
    </div>
  );
}
