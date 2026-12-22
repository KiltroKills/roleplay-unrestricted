let last = 0;

/**
 * An id for something that lives only while the page is open. Browsers leave
 * out crypto.randomUUID on plain http, which is how a phone opens the dev server.
 */
export function nextId(): string {
  return String(++last);
}
