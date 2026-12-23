/** The version the page last moved to, so it never goes round in circles. */
const MOVED_TO = 'any-character-ai-moved-to';

/** The name of the app's script, which is another one in each version. */
const versionIn = (page: Document) =>
  page.querySelector('script[type="module"][src]')?.getAttribute('src') ?? undefined;

/**
 * GitHub Pages lets a browser show its own copy of the page for ten minutes, so
 * right after an update the app can start as the version before. This asks the
 * site itself, once, and loads the page again when a newer one is out. Nothing is
 * lost: the app has only just read what it saved, and once the visitor does
 * something it stays as it is.
 */
export async function moveToLatestVersion(): Promise<void> {
  let isInUse = false;
  const noteUse = () => {
    isInUse = true;
  };
  window.addEventListener('pointerdown', noteUse, { once: true, capture: true });
  window.addEventListener('keydown', noteUse, { once: true, capture: true });
  try {
    // This also puts the new page in place of the browser's copy.
    const answer = await fetch(window.location.href, { cache: 'reload' });
    const madeAt = Date.parse(answer.headers.get('last-modified') ?? '');
    // A server that is behind can answer with an older page.
    if (!answer.ok || !(madeAt > Date.parse(document.lastModified))) return;
    const latest = versionIn(new DOMParser().parseFromString(await answer.text(), 'text/html'));
    if (!latest || latest === versionIn(document) || isInUse) return;
    if (sessionStorage.getItem(MOVED_TO) === latest) return;
    sessionStorage.setItem(MOVED_TO, latest);
    window.location.reload();
  } catch {
    // Offline, or without storage: the version that is here does.
  } finally {
    window.removeEventListener('pointerdown', noteUse, { capture: true });
    window.removeEventListener('keydown', noteUse, { capture: true });
  }
}
