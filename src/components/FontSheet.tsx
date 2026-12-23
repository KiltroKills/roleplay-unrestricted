import { useEffect, useRef, useState } from 'react';
import { FONT_GROUPS, FONTS, fontStack, previewStack, type FontGroup, type FontId } from '../data/fonts';
import { cn } from '../lib/cn';
import { trapTab, useSheetOnTop } from '../lib/dialog';

interface FontSheetProps {
  open: boolean;
  isDesktop: boolean;
  font: FontId;
  bold: boolean;
  title?: string;
  onPick: (font: FontId) => void;
  /** Goes back to the app's font. Only for lettering that has one of its own. */
  onClear?: () => void;
  onClose: () => void;
}

/** Every font at once, each written in itself. A pick shows straight away. */
export function FontSheet({ open, isDesktop, font, bold, title = 'Font', onPick, onClear, onClose }: FontSheetProps) {
  const [group, setGroup] = useState<FontGroup | 'all'>('all');
  const [opened, setOpened] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useSheetOnTop(open, sheetRef, onClose);

  // The previews are only fetched by someone who opens the list.
  useEffect(() => {
    if (!open) return;
    setOpened(true);
    setGroup('all');
    void import('../styles/font-previews.css');
  }, [open]);

  useEffect(() => {
    if (!open || !opened) return;
    listRef.current?.querySelector('input:checked')?.closest('label')?.scrollIntoView({ block: 'center' });
  }, [open, opened]);

  // Everything fits on a computer screen; phones can narrow the list instead.
  const shown = isDesktop || group === 'all' ? FONT_GROUPS : FONT_GROUPS.filter((g) => g.id === group);

  return (
    <>
      <div
        className={cn('scrim', open && 'on')}
        style={{ zIndex: 35 }}
        aria-hidden="true"
        onClick={onClose}
      />
      <section
        ref={sheetRef}
        className={cn('sheet page cz cz-fonts default-look', open && 'open')}
        style={{ zIndex: 36 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cz-fonts-title"
        aria-hidden={!open}
        inert={!open}
        tabIndex={-1}
        data-slot="font-sheet"
        onKeyDown={(e) => trapTab(e, sheetRef.current)}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="cz-head">
          {onClear ? (
            <button type="button" className="nav-btn" onClick={onClear}>
              Same as the app
            </button>
          ) : (
            <span />
          )}
          <h2 id="cz-fonts-title">{title}</h2>
          <button type="button" className="nav-btn cz-done" onClick={onClose}>
            Done
          </button>
        </div>

        <p
          className="cz-sample"
          style={{ fontFamily: fontStack(font), fontWeight: bold ? 600 : 400 }}
        >
          "Pull up a chair. Tell me what happens next."
        </p>

        <div className="cz-filters" role="group" aria-label="Kind of font">
          {[{ id: 'all' as const, label: 'All' }, ...FONT_GROUPS].map((g) => (
            <button
              key={g.id}
              type="button"
              className={cn('cz-filter', group === g.id && 'on')}
              aria-pressed={group === g.id}
              onClick={() => {
                setGroup(g.id);
                listRef.current?.scrollTo({ top: 0 });
              }}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div ref={listRef} className="cz-fontlist" role="radiogroup" aria-labelledby="cz-fonts-title">
          {opened &&
            shown.map((g) => (
              <section key={g.id} aria-label={g.label}>
                <h3>{g.label}</h3>
                <div className="cz-fontgrid">
                  {FONTS.filter((f) => f.group === g.id).map((f) => (
                    <label key={f.id} className="cz-font" style={{ fontFamily: previewStack(f.id) }}>
                      <input
                        type="radio"
                        name="cz-font"
                        className="sr-only"
                        checked={f.id === font}
                        onChange={() => onPick(f.id)}
                      />
                      <span>{f.label}</span>
                    </label>
                  ))}
                </div>
              </section>
            ))}
        </div>
      </section>
    </>
  );
}
