import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';

/** Focuses a sheet as soon as its opening transition lets it take focus. */
export function focusWhenShown(get: () => HTMLElement | null): () => void {
  let frame = requestAnimationFrame(function takeFocus() {
    const el = get();
    if (!el) return;
    el.focus({ preventScroll: true });
    if (document.activeElement !== el) frame = requestAnimationFrame(takeFocus);
  });
  return () => cancelAnimationFrame(frame);
}

/** Keeps Tab inside a dialog. */
export function trapTab(e: ReactKeyboardEvent, dialog: HTMLElement | null) {
  if (e.key !== 'Tab' || !dialog) return;
  const stops = [...dialog.querySelectorAll<HTMLElement>('button, input, textarea')].filter(
    // A set of radio buttons is one stop: the picked one.
    (el) => !el.matches(':disabled, [tabindex="-1"], [type="radio"]:not(:checked)'),
  );
  const first = stops[0];
  const last = stops[stops.length - 1];
  const at = document.activeElement;
  if (e.shiftKey && (at === first || at === dialog)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && at === last) {
    e.preventDefault();
    first.focus();
  }
}

/**
 * For a sheet on top of another dialog: takes focus when it opens, and closes
 * on Escape before the dialog beneath hears the key.
 */
export function useSheetOnTop(open: boolean, sheet: RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const stopFocus = focusWhenShown(() => sheet.current);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close.current();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      stopFocus();
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, sheet]);
}
