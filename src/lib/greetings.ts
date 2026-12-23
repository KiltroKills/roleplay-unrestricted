import { nextId } from './id';

/** One of the boxes in a form with greetings. */
export interface GreetingDraft {
  id: string;
  text: string;
  /** What the chat being edited opened with. */
  isOpener?: boolean;
  /** It came first when the form was opened. */
  wasFirst?: boolean;
}

/** Said under several greetings of a chat. */
export const CHAT_GREETINGS_HINT = 'The first one opens the chat. Each restart moves on to the next.';

export const newGreeting = (text = ''): GreetingDraft => ({ id: nextId(), text });

/** The ones with something in them, each once. */
export function filled(drafts: GreetingDraft[]): GreetingDraft[] {
  const all = drafts.map((d) => ({ ...d, text: d.text.trim() })).filter((d) => d.text);
  return all.filter((d, i) => all.findIndex((other) => other.text === d.text) === i);
}

export const textsOf = (drafts: GreetingDraft[]): string[] => filled(drafts).map((d) => d.text);
