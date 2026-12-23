import { useContext } from 'react';
import { LookContext } from './Covers';
import { saysOf } from '../lib/own';

/** Words of the app, or what the visitor wrote in their place under Pick on page. */
export function useSays(part: string, words: string, own?: string): string {
  return saysOf(useContext(LookContext).theme, part, own) ?? words;
}

/** `own` tells one of several apart, such as the rows of the menu. */
export function Says({ part, own, children }: { part: string; own?: string; children: string }) {
  return <>{useSays(part, children, own)}</>;
}
