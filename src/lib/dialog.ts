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

/**
 * Saves a form on Enter in one of its boxes. The rest of that key press would otherwise go
 * to the button that opened the form, which gets the focus back, and open it again.
 */
export const onEnter = (save: () => void) => (e: ReactKeyboardEvent) => {
  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
  e.preventDefault();
  save();
};

/** Keeps Tab inside a dialog. */
export function trapTab(e: ReactKeyboardEvent, dialog: HTMLElement | null) {
  if (e.key !== 'Tab' || !dialog) return;
  const stops = [...dialog.querySelectorAll<HTMLInputElement>('button, input, textarea')].filter(
    (el) => !el.matches(':disabled, [tabindex="-1"]'),
  );
  // A set of radio buttons is one stop: the picked one, or any while a search hides that.
  const setOf = (el: HTMLInputElement) =>
    el.type === 'radio' ? stops.filter((other) => other.type === 'radio' && other.name === el.name) : [el];
  const first = setOf(stops[0]);
  const last = setOf(stops[stops.length - 1]);
  const enter = (set: HTMLInputElement[]) => (set.find((el) => el.checked) ?? set[0]).focus();
  const at = document.activeElement as HTMLInputElement;
  if (e.shiftKey && (first.includes(at) || at === dialog)) {
    e.preventDefault();
    enter(last);
  } else if (!e.shiftKey && last.includes(at)) {
    e.preventDefault();
    enter(first);
  }
}

/** Escape in a search box with something in it only empties the box. */
export const emptiesSearch = ({ target }: KeyboardEvent): boolean =>
  target instanceof HTMLInputElement && target.type === 'search' && target.value !== '';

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
      if (e.key !== 'Escape' || emptiesSearch(e)) return;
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

/** This Enter picks a word on a Japanese or Chinese keyboard, and is not for the box. Safari says so by the code alone. */
export const isPickingWord = (e: ReactKeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229;
