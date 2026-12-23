import type { ChatMessage, ChatThread, Memory } from '../types';
import { cutAtWord } from './format';

/** Longest memory that can be typed. */
export const MAX_MEMORY = 500;

const memoryId = () => `mem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

/** One that was typed in the Edit Memories window. */
export const newMemory = (text: string): Memory => ({ id: memoryId(), text });

/** What starts a sentence that says something lasting about the visitor. */
const FACTS = [
  /\bmy (?:(?:full|real|first|last|middle) )?(?:name|nickname|birthday|age|job|hobby|hometown|zodiac sign|favou?rite(?: \w+){1,2}) (?:is|are)\b/i,
  /\bmy (?:best friend|\w+)(?:'s name is| is (?:called|named))\b/i,
  /\b(?:you can |just |please )?call me (?!(?:back|later|now|when|if|after|before|tomorrow|tonight|today|again|maybe|crazy|old|what|on|at|in|a|an|the)\b)\w+/i,
  /\bi(?:'m| am) (?:allergic to|afraid of|scared of|terrified of|from|(?:a )?vegan\b|(?:a )?vegetarian\b|\d{1,3} years old)/i,
  /\bi (?:live in|grew up in|was born (?:in|on)|work (?:as|at|for|in)|play the|speak|used to be|have (?:a|an|one|two|three|four|\d+) (?:\w+ )?(?:dog|cat|pet|brother|sister|son|daughter|kid|child|twin)\w*)\b/i,
  /\bi (?:really |absolutely |also |always )?(?:love|like|enjoy|prefer|hate|dislike|can't stand) (?!(?:you|your|u|it|its|that|this|these|those|him|her|his|them|their|how|when|what|where|who|why|being|seeing|hearing|to (?:see|hear|think|say|watch))\b)\w+/i,
];
/** "Remember that my sister is coming": what comes after it, whatever that is. */
const TOLD = /\b(?:remember|don't forget|keep in mind)(?: that|:)? (?=(?:i|i'm|i've|i'll|my|we|we're|our|you|you're|your)\b)/i;

/** What a message says that is worth keeping, each in the visitor's own words. Read on the device, by keyword. */
export function factsIn(text: string): string[] {
  const said = text.replace(/\*[^*]*\*/g, ' ').replace(/[\u2018\u2019]/g, "'");
  return said.split(/(?<=[.!?])\s+|\n+/).flatMap((sentence) => {
    if (/\?\s*$/.test(sentence)) return [];
    const told = sentence.match(TOLD);
    const starts = FACTS.flatMap((fact) => sentence.match(fact)?.index ?? []);
    if (!told && starts.length === 0) return [];
    const from = told ? told.index! + told[0].length : Math.min(...starts);
    const fact = sentence.slice(from).replace(/["\s.!]+$/, '');
    return [cutAtWord(fact.charAt(0).toUpperCase() + fact.slice(1), MAX_MEMORY)];
  });
}

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const pinText = (text = '') => cutAtWord(text.trim(), MAX_MEMORY);

export const isPinned = ({ memories }: ChatThread, messageId: string) =>
  !!memories?.some((m) => m.isPinned && m.messageId === messageId);

/** With what this message says about the visitor. A pinned one is there in full already. */
export function rememberFrom(memories: Memory[] = [], { id, text = '' }: ChatMessage): Memory[] {
  if (memories.some((m) => m.isPinned && m.messageId === id)) return memories;
  const known = new Set(memories.map((m) => plain(m.text)));
  const facts = [...new Set(factsIn(text))].filter((fact) => !known.has(plain(fact)));
  return [...facts.map((fact) => ({ ...newMemory(fact), messageId: id })).reverse(), ...memories];
}

/** Pins a message, or takes the pin out again. */
export function togglePin(chat: ChatThread, message: ChatMessage): ChatThread {
  const said = plain(message.text ?? '');
  const others = (chat.memories ?? []).filter(
    (m) => m.messageId !== message.id || !(m.isPinned || said.includes(plain(m.text))),
  );
  const memories = isPinned(chat, message.id)
    ? rememberFrom(others, message)
    : [{ ...newMemory(pinText(message.text)), messageId: message.id, isPinned: true as const }, ...others];
  return { ...chat, memories };
}

/** After a message was changed. What was picked up from it is read again, and what was edited by hand stays. */
export function rememberAgain(memories: Memory[] = [], before: ChatMessage, after: ChatMessage): Memory[] {
  const facts = factsIn(before.text ?? '');
  const kept = memories.flatMap((m): Memory[] => {
    if (m.messageId !== before.id) return [m];
    if (m.isPinned) return [m.text === pinText(before.text) ? { ...m, text: pinText(after.text) } : m];
    return facts.includes(m.text) ? [] : [m];
  });
  return rememberFrom(kept, after);
}

/** What is left once only these messages are: a memory goes with the message it is from. */
export function memoriesWith(memories: Memory[] | undefined, messages: ChatMessage[]): Memory[] | undefined {
  const ids = new Set(messages.map((m) => m.id));
  return memories?.filter((m) => !m.messageId || ids.has(m.messageId));
}

/** Chats from before there were memories get them from what was said until then. */
export function withMemories(chat: ChatThread): ChatThread {
  if (chat.memories) return chat;
  const memories = chat.messages.filter((m) => m.role === 'user').reduce<Memory[]>(rememberFrom, []);
  return { ...chat, memories };
}
