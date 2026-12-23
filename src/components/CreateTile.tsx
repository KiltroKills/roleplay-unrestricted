import { useContext, type CSSProperties } from 'react';
import type { CreateLook } from '../types';
import { BackgroundLayer, LookContext } from './Covers';
import { Icon } from './Icons';
import { cn } from '../lib/cn';
import { luminance } from '../lib/color';
import { CREATE_TEXT, createColors } from '../lib/pages';

interface CreateTileProps {
  create?: CreateLook;
  /** The app's button colour. */
  base: string;
  /** Left out for the small picture of it in its own dialog. */
  onOpen?: () => void;
  onEdit?: () => void;
}

/** The first tile on a page. It looks like the app's buttons until the page gives it a look of its own. */
export function CreateTile({ create, base, onOpen, onEdit }: CreateTileProps) {
  const { front } = useContext(LookContext);
  const { look, text = CREATE_TEXT } = create ?? {};
  const { color, ink } = createColors(create, base);
  const isPreview = !onOpen;
  const fill = look?.looks?.background?.fill;
  const isOnPicture = !!look?.backgroundImage || (!!fill && fill.kind !== 'gradient');
  const style = {
    // Its own look takes the place of the button style with everything that belongs to it.
    ...((look || isPreview) && {
      background: color,
      // Not `none`: the glow on press is added to it, and that would make the whole list invalid.
      '--b-shadow': '0 0 0 0 transparent',
      '--b-over': 'none',
      '--b-move': 'none',
      '--b-blur': 'none',
    }),
    ...((create?.ink || look || isPreview) && { color: ink, '--on-accent': ink }),
  } as CSSProperties;
  const face = (
    <>
      <Icon name="plus" />
      <span>{text}</span>
    </>
  );

  return (
    <div
      className={cn('tile create', look && 'own', isOnPicture && luminance(ink) > 0.4 && 'shaded')}
      style={style}
      aria-hidden={isPreview || undefined}
    >
      {look && (
        <BackgroundLayer
          theme={look}
          className="create-cover"
          plays={isPreview || front === 'home'}
          style={{ '--bg': color } as CSSProperties}
        />
      )}
      {onOpen ? (
        <button type="button" className="tile-open" onClick={onOpen}>
          {face}
        </button>
      ) : (
        <div className="tile-open">{face}</div>
      )}
      {onEdit && (
        <div className="tile-act">
          <button type="button" className="tile-act-btn ed" aria-label="Edit the Create tile" title="Edit tile" onClick={onEdit}>
            <Icon name="pencil" />
          </button>
        </div>
      )}
    </div>
  );
}
