import { useCallback, useEffect, useRef } from 'react';

/**
 * Runs something a moment later, unless the window it was asked for in is left
 * first. Nothing is made or paid for behind someone who pressed Cancel.
 */
export function useLater(isOpen: boolean): (work: () => void, ms: number) => void {
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (isOpen) return () => window.clearTimeout(timer.current);
  }, [isOpen]);
  return useCallback((work, ms) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(work, ms);
  }, []);
}
