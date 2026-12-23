import { useEffect, useLayoutEffect, useRef } from 'react';
import { Icon } from './Icons';

/** An attached picture and its pixels, kept so several can be read as one. */
export interface Picture {
  id: string;
  src: string;
  pixels: Uint8ClampedArray;
}

interface PictureStripProps {
  pictures: Picture[];
  disabled: boolean;
  onRemove: (id: string) => void;
}

/** How far in from an edge the pictures fade while more wait past it. */
const FADE = 28;

function fadeEdges(strip: HTMLElement) {
  const past = strip.scrollLeft;
  const ahead = strip.scrollWidth - strip.clientWidth - past;
  strip.style.setProperty('--fade-start', `${Math.min(FADE, Math.max(0, past))}px`);
  strip.style.setProperty('--fade-end', `${Math.min(FADE, Math.max(0, ahead))}px`);
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The attached pictures in one row that scrolls sideways. */
export function PictureStrip({ pictures, disabled, onRemove }: PictureStripProps) {
  const stripRef = useRef<HTMLUListElement>(null);

  // The newest picture glides into view.
  const newest = pictures[pictures.length - 1]?.id;
  useLayoutEffect(() => {
    const strip = stripRef.current;
    strip?.scrollTo({
      left: strip.scrollWidth,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }, [newest]);

  useLayoutEffect(() => {
    if (stripRef.current) fadeEdges(stripRef.current);
  }, [pictures]);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const resize = new ResizeObserver(() => fadeEdges(strip));
    resize.observe(strip);

    // A mouse wheel only turns up and down, so it moves the row sideways. The
    // row eases after the wheel: the browser's own smooth scroll starts over on
    // every turn and falls behind a long one.
    let frame = 0;
    let at = 0;
    let goal = 0;
    const follow = () => {
      at = Math.abs(goal - at) < 0.5 ? goal : at + (goal - at) * 0.3;
      strip.scrollLeft = at;
      frame = at === goal ? 0 : requestAnimationFrame(follow);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      // A sideways swipe already scrolls the row by itself.
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return stop();
      if (!frame) at = goal = strip.scrollLeft;
      const end = strip.scrollWidth - strip.clientWidth;
      goal = Math.min(end, Math.max(0, goal + e.deltaY));
      // Already at that end: the page behind may scroll.
      if (Math.abs(goal - at) < 1) return;
      e.preventDefault();
      if (prefersReducedMotion()) strip.scrollLeft = goal;
      else if (!frame) frame = requestAnimationFrame(follow);
    };
    strip.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      stop();
      resize.disconnect();
      strip.removeEventListener('wheel', onWheel);
    };
  }, []);

  return (
    <ul
      ref={stripRef}
      className="cz-pictures"
      aria-label="Images to take the style from"
      onScroll={(e) => fadeEdges(e.currentTarget)}
    >
      {pictures.map((picture, i) => (
        <li key={picture.id}>
          <img className="cz-thumb" src={picture.src} alt={`Image ${i + 1}`} width={44} height={44} />
          <button
            type="button"
            className="cz-unpick"
            aria-label={`Remove image ${i + 1}`}
            disabled={disabled}
            onClick={() => onRemove(picture.id)}
          >
            <Icon name="x" />
          </button>
        </li>
      ))}
    </ul>
  );
}
