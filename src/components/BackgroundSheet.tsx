import type { SilhouetteId, Theme } from '../types';
import { ColourRows } from './ColourRows';
import { LookSheet } from './LookSheet';
import { cleanTheme, isSameTheme } from '../lib/theme';

interface BackgroundSheetProps {
  open: boolean;
  /** Generate is open on top. */
  behind: boolean;
  silhouette: SilhouetteId;
  /** The look being worn right now: edits show behind the dialog as they are made. */
  draft: Theme;
  saved: Theme;
  /** Every look that is saved. Their images and videos cannot be deleted. */
  kept: Theme[];
  onChange: (update: (now: Theme) => Theme) => void;
  onGenerate: (kind: 'image' | 'video') => void;
  onCancel: () => void;
  onSave: () => void;
}

/** What a right click on the background opens: the Background options of Customize on their own. */
export function BackgroundSheet({
  open,
  behind,
  silhouette,
  draft,
  saved,
  kept,
  onChange,
  onGenerate,
  onCancel,
  onSave,
}: BackgroundSheetProps) {
  return (
    <LookSheet
      open={open}
      behind={behind}
      name="background"
      title="Change background"
      action="Save"
      canSave={!isSameTheme(draft, saved)}
      onCancel={onCancel}
      onSave={onSave}
    >
      {(round, visit, dropPlace) => (
        <div className="bg-body">
          <ColourRows
            key={round}
            only="background"
            ids="cz-only"
            draft={draft}
            kept={kept}
            silhouette={silhouette}
            visit={visit}
            dropPlace={dropPlace}
            openPart="background"
            onUpdate={(change) => onChange((now) => cleanTheme({ ...now, ...change(now) }))}
            onGenerateBackground={onGenerate}
          />
        </div>
      )}
    </LookSheet>
  );
}
