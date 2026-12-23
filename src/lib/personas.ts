import type { AppState, ChatThread, Persona } from '../types';
import { forgetPicks } from './pages';

/** Most personas a visitor can have. */
export const MAX_PERSONAS = 50;
/** Longest side kept from a persona's photo: small enough that all of them fit in saved state. */
export const PERSONA_PHOTO_SIDE = 480;

/** Playing as nobody in particular, which a chat keeps in place of a persona's id. */
export const INCOGNITO = { id: 'incognito', name: 'Incognito' };

type WithPersonas = Pick<AppState, 'personas' | 'defaultPersonaId'>;

/** Who the visitor plays as in a chat: the one picked there, else the one for all chats. Nobody when that is Incognito. */
export function personaOf({ personas, defaultPersonaId }: WithPersonas, chat: ChatThread): Persona | undefined {
  // Yourself could once be picked too, which was kept as an empty one.
  const id = chat.personaId || defaultPersonaId;
  return personas.find((p) => p.id === id);
}

/** Keeps a new persona or a changed one, and whether it is the one for all chats. */
export function savePersona(state: AppState, persona: Persona, isDefault: boolean): AppState {
  const { personas, defaultPersonaId } = state;
  const isKnown = personas.some((p) => p.id === persona.id);
  if (!isKnown && personas.length >= MAX_PERSONAS) return state;
  return {
    ...state,
    personas: isKnown ? personas.map((p) => (p.id === persona.id ? persona : p)) : [persona, ...personas],
    defaultPersonaId: isDefault ? persona.id : defaultPersonaId === persona.id ? undefined : defaultPersonaId,
  };
}

/** The chats they were picked in go back to the one for all chats, or to Incognito. */
export function removePersona(state: AppState, id: string): AppState {
  return {
    ...state,
    ...forgetPicks(state, [`one:${id}`]),
    personas: state.personas.filter((p) => p.id !== id),
    defaultPersonaId: state.defaultPersonaId === id ? undefined : state.defaultPersonaId,
    chats: state.chats.map((c) => (c.personaId === id ? { ...c, personaId: undefined } : c)),
  };
}
