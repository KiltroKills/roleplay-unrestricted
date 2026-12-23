import { useEffect, useRef } from 'react';

/** All browsers send `dragover` more often than this while a file is held over the page. */
const GONE_AFTER_MS = 500;

/** The one to use where there is room for a single photo or video. */
export const pickMedia = (files: File[]) => files.find((f) => /^(image|video)\//.test(f.type)) ?? files[0];

/**
 * Takes files dragged in from outside the browser, dropped anywhere in the
 * window while `isOn`. As long as some are held over it, the page has
 * `data-file-over`, so the place they would go to can stand out. `at` is what they
 * were dropped on.
 */
export function useFileDrop(isOn: boolean, onFiles: (files: File[], at: Element | null) => void) {
  const take = useRef(onFiles);
  take.current = onFiles;

  useEffect(() => {
    if (!isOn) return;
    const page = document.documentElement;
    let timer = 0;
    // A picture dragged off the page itself also calls itself a file.
    let isOwn = false;
    const hasFiles = (e: DragEvent) => !isOwn && !!e.dataTransfer?.types.includes('Files');

    const settle = () => {
      window.clearTimeout(timer);
      page.removeAttribute('data-file-over');
    };
    const onDragStart = () => {
      isOwn = true;
    };
    const onDragEnd = () => {
      isOwn = false;
    };
    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e) || !e.dataTransfer) return;
      // Without this the browser leaves the app and opens the file.
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      page.setAttribute('data-file-over', '');
      // Browsers do not agree on how to tell that it has left again.
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, GONE_AFTER_MS);
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      settle();
      const files = [...(e.dataTransfer?.files ?? [])];
      if (files.length > 0) take.current(files, e.target instanceof Element ? e.target : null);
    };

    window.addEventListener('dragstart', onDragStart);
    window.addEventListener('dragend', onDragEnd);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      settle();
      window.removeEventListener('dragstart', onDragStart);
      window.removeEventListener('dragend', onDragEnd);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [isOn]);
}
