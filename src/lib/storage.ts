import type { AppState } from '../types';
import { createInitialState } from '../data/seed';

const STORAGE_KEY = 'any-character-ai-state-v3';

export function loadState(): AppState {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('reset')) {
      localStorage.removeItem(STORAGE_KEY);
      return createInitialState();
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.tiles) || !Array.isArray(parsed.chats)) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    // Strip transient typing/streaming flags before persisting
    const clean: AppState = {
      ...state,
      chats: state.chats.map((c) => ({
        ...c,
        messages: c.messages
          .filter((m) => !m.typing)
          .map((m) => ({
            ...m,
            streaming: false,
            media:
              m.media && m.media.status === 'generating'
                ? { ...m.media, status: 'done' }
                : m.media,
          })),
      })),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors (e.g. large user-uploaded data URLs)
  }
}

export function clearSavedState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
