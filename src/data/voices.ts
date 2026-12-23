export interface CharacterVoice {
  /** Kept on the character, so it stays the same when the voice behind it changes. */
  id: string;
  name: string;
  note: string;
  group: 'women' | 'men' | 'fantasy';
  /** Its file in the Phonon voice catalogue. */
  file: string;
}

/** The Phonon voice catalogue, pinned so a voice never changes under a character. */
export const VOICE_CATALOGUE =
  'https://huggingface.co/gradium/phonon-voices/resolve/6eb682034a8b7ddf8b0cc14664975b93f1bcb403/voices/';

/** Said by every voice in the list. After a change, run scripts/build-voice-samples.mjs. */
export const SAMPLE_LINE = 'There you are. Sit down and tell me how your day went.';

export const VOICES: CharacterVoice[] = [
  { id: 'ember', name: 'Ember', note: 'American woman, warm and relaxed', group: 'women', file: 'vjFyp2BcCyTlUmYb' },
  { id: 'sable', name: 'Sable', note: 'Woman, low, husky and slow', group: 'women', file: 'nOykTmcH9ydsGGIc' },
  { id: 'wren', name: 'Wren', note: 'British woman, bright and quick', group: 'women', file: 'uem82D50GRv2Dwma' },
  { id: 'isolde', name: 'Isolde', note: 'American woman, kind and even', group: 'women', file: 'bXwrkHhURL1VFJdG' },
  { id: 'bryony', name: 'Bryony', note: 'British woman, rich and close', group: 'women', file: 'gfP44RlHwr2kEwk7' },
  { id: 'harper', name: 'Harper', note: 'American woman, modern and confident', group: 'women', file: '4SZHfMpw-p46Ywgs' },
  { id: 'delia', name: 'Delia', note: 'American woman, grounded and sincere', group: 'women', file: 'nGzMHMPAWGaJFHOo' },
  { id: 'juniper', name: 'Juniper', note: 'American woman, cheerful and full', group: 'women', file: 'NIWIOv5vTi5eRMj8' },
  { id: 'zoey', name: 'Zoey', note: 'American woman, playful and upbeat', group: 'women', file: 'NbpkqMVS3CJeq2j8' },
  { id: 'imogen', name: 'Imogen', note: 'British woman, bubbly and friendly', group: 'women', file: 'gDT1nz7Ie36ZhL-C' },
  { id: 'maeve', name: 'Maeve', note: 'British woman, sparky and direct', group: 'women', file: '6PWnV0Nq4wu7RVBT' },
  { id: 'tilly', name: 'Tilly', note: 'British woman, bright and welcoming', group: 'women', file: '4rdlkbxRv4m3UQTW' },

  { id: 'atlas', name: 'Atlas', note: 'American man, low and steady', group: 'men', file: 'qIxlZ7Ei8KvWlyQH' },
  { id: 'dorian', name: 'Dorian', note: 'British man, calm and patient', group: 'men', file: 'JOW0vchyswkQUMDS' },
  { id: 'flint', name: 'Flint', note: 'Old man, raspy and slow', group: 'men', file: 'lX3LavMNdlIbgEHH' },
  { id: 'jasper', name: 'Jasper', note: 'British man, punchy and quick', group: 'men', file: 'X6NceqF285Gr04gb' },
  { id: 'russell', name: 'Russell', note: 'American man, intense and driving', group: 'men', file: '_6Aslh2DxfmnRLmP' },
  { id: 'sterling', name: 'Sterling', note: 'American man, warm and theatrical', group: 'men', file: '6MFfc37kq0sBjBjy' },
  { id: 'miles', name: 'Miles', note: 'American man, resonant and decisive', group: 'men', file: 'd9XCyhjo4JhkHF1d' },
  { id: 'trevor', name: 'Trevor', note: 'American man, buoyant and easy', group: 'men', file: '0zLApsZfVLLNaEGl' },
  { id: 'hugh', name: 'Hugh', note: 'British man, soft and close', group: 'men', file: 'YyKcxPG7iIgS3jsK' },
  { id: 'edwin', name: 'Edwin', note: 'British man, firm and tidy', group: 'men', file: 'zUCxzrOrugTSis03' },
  { id: 'reuben', name: 'Reuben', note: 'British man, confident and upbeat', group: 'men', file: 'CF0NgaMwHMMrHZn0' },
  { id: 'toby', name: 'Toby', note: 'British man, sparky and attentive', group: 'men', file: 'dME3IWyZBvmh1n1q' },

  { id: 'neve', name: 'Neve', note: 'Ice queen, cool and regal', group: 'fantasy', file: 'NIWoEurJHMJjyUTe' },
  { id: 'marigold', name: 'Marigold', note: 'Fairy godmother, velvety and soothing', group: 'fantasy', file: 'QXNr0SvkukLB4wPq' },
  { id: 'aldric', name: 'Aldric', note: 'Old wizard, wise and kind', group: 'fantasy', file: 'gSgG5Tor0GPEnqzC' },
  { id: 'silas', name: 'Silas', note: 'Pirate captain, gravelly and booming', group: 'fantasy', file: 'xPDpsV3F592srkjA' },
  { id: 'bramwell', name: 'Bramwell', note: 'Pompous knight, plummy and grand', group: 'fantasy', file: 'y2eiKxtQo2B67deU' },
  { id: 'grub', name: 'Grub', note: 'Friendly ogre, gruff and slow', group: 'fantasy', file: 'cYtsRSxV5q9IMehn' },
  { id: 'azgorath', name: 'Azgorath', note: 'Demon, deep and menacing', group: 'fantasy', file: 'dGyGDKo2osj7h3s7' },
  { id: 'vyrmathrax', name: 'Vyrmathrax', note: 'Ancient dragon, very low and dry', group: 'fantasy', file: 'xO8xQo3BrB8FuI6J' },
];
