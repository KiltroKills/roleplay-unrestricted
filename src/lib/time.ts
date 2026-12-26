import { useEffect, useState } from 'react';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const startOfDay = (at: number) => new Date(at).setHours(0, 0, 0, 0);

export function isSameDay(a: number, b: number): boolean {
  return startOfDay(a) === startOfDay(b);
}

/** How a chat list says when: Now, 5m, 3:42 PM, Yesterday, Mon, Dec 3. */
export function formatWhen(at: number, now: number): string {
  if (!at) return '';
  const passed = now - at;
  if (passed < MINUTE) return 'Now';
  if (passed < 60 * MINUTE) return `${Math.floor(passed / MINUTE)}m`;
  if (isSameDay(at, now)) {
    return new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  // Rounded, since a day is an hour short or long when the clocks change.
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY);
  if (days === 1) return 'Yesterday';
  if (days < 7) return new Date(at).toLocaleDateString([], { weekday: 'short' });
  return new Date(at).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

/** Whole seconds until then, down to 0. More than `most` is from a clock that was changed since, and does not count. */
export function useSecondsUntil(at: number, most: number): number {
  const [ticks, setTicks] = useState(0);
  const wait = at - Date.now();
  const left = wait > most * 1000 ? 0 : Math.max(0, Math.ceil(wait / 1000));
  useEffect(() => {
    if (left === 0) return;
    // As the next second begins, so that none is skipped.
    const timer = window.setTimeout(() => setTicks((n) => n + 1), (at - Date.now()) % 1000 || 1000);
    return () => window.clearTimeout(timer);
  }, [at, ticks]);
  return left;
}

/** The time, kept up to date so "Now" does not stay on screen. */
export function useNow(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), MINUTE / 2);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
