import type { HomePage } from '../types';
import { FIRST_PAGE } from '../data/seed';
import { PAGE_NAME_LIMIT } from './pages';

const wordsIn = (text: string) => new Set(text.toLowerCase().match(/\p{L}+/gu));

interface Family {
  /** Words in the name of a page that is one of these. More than one of them, with an s, counts too. */
  about: string;
  /** What another page beside it can be called. */
  names: string[];
}

const HOMELY: Family = {
  about: 'home house main room start first my',
  names: ['Living Room', 'Rooftop', 'Guest Room', 'The Den', 'Back Garden', 'Sleepover'],
};
const FAMILIES: Family[] = [
  {
    about: 'gum bubblegum gummy candy sweet sugar cookie cake chocolate dessert lollipop honey',
    names: ['Bubblegum Lane', 'Sweet Shop', 'Gummy Bears', 'Sugar Rush', 'Soda Fountain', 'Ice Cream Truck'],
  },
  {
    about: 'christmas xmas santa winter snow snowy ice frost frozen cabin cozy cosy holiday gingerbread',
    names: ['Snowed In', 'Candy Cane Lane', 'Winter Market', 'Frozen Lake', 'Gingerbread House', 'Fireside'],
  },
  {
    about: 'goth gothic dark midnight witch vampire raven moon rose cathedral crypt horror scary spooky ghost halloween haunted',
    names: ['Black Roses', 'Midnight Library', 'Raven Tower', 'Candlelight', 'Witching Hour', 'Violet Crypt'],
  },
  {
    about: 'ink panda manga comic sketch sketchbook bamboo art drawing',
    names: ['Bamboo Grove', 'Manga Shelf', 'Sketchbook', 'Comic Strip', 'Street Art', 'Paper Tigers'],
  },
  {
    about: 'love date dating crush girlfriend boyfriend romance romantic flirt hot spicy cute kiss heart',
    names: ['First Dates', 'Love Letters', 'Slow Burn', 'Meet Cute', 'Secret Crush', 'Stolen Glances'],
  },
  {
    about: 'fantasy magic magical dragon elf elve wizard knight fairy quest kingdom medieval',
    names: ['Enchanted Forest', 'Dragon Keep', 'Elven Court', 'Wizard Tower', 'The Old Kingdom', 'Quest Board'],
  },
  {
    about: 'space alien star galaxy cyber cyberpunk future robot scifi neon planet',
    names: ['Neon City', 'Star Port', 'Zero Gravity', 'Space Station', 'Far Galaxy', 'Robot Repair'],
  },
  {
    about: 'anime game gamer gaming arcade cosplay',
    names: ['Player Two', 'Boss Level', 'Arcade Nights', 'High Score', 'Side Quest', 'Cosplay Con'],
  },
  {
    about: 'beach summer sun sunny ocean sea island tropical pool surf vacation travel',
    names: ['Sunset Pier', 'Palm Trees', 'Surf Shack', 'Island Hopping', 'Pool Party', 'Boardwalk'],
  },
  {
    about: 'party club music band concert dj dance bar night',
    names: ['After Party', 'Backstage', 'Dance Floor', 'Open Mic', 'VIP Lounge', 'Last Call'],
  },
  {
    about: 'work office boss job coworker business',
    names: ['After Hours', 'Break Room', 'Corner Office', 'Business Trip', 'Coffee Run', 'Night Shift'],
  },
  {
    about: 'friend people crew gang squad character girl boy guy men women',
    names: ['New Faces', 'Old Friends', 'Inner Circle', 'The Regulars', 'Plus Ones', 'Next Door'],
  },
  {
    about: 'cool cooler awesome best nice fun great good vibe chill favorite favourite fave epic',
    names: ['Even Cooler', 'Good Vibes', 'Main Character', 'Hidden Gems', 'Cool Kids', 'Late Nights'],
  },
];
/** Whether one of the words of this name is what the family is about. */
function isAbout({ about }: Family, name: string): boolean {
  const known = about.split(' ');
  return [...wordsIn(name)].some((word) => known.includes(word) || (word.endsWith('s') && known.includes(word.slice(0, -1))));
}

/** It only says that nobody named the page. */
const isNumbered = (name: string) => /^page \d+$/i.test(name);

/**
 * What a new page is called when no name is typed: something that goes with the pages there are, with the open one
 * first and then the newest. Home says the least, so it only counts when
 * no other does, and a page that is about nothing known gets more of itself.
 */
export function pageNameFor(pages: HomePage[], openPageId: string): string {
  if (pages.length === 0) return FIRST_PAGE.name;
  const taken = new Set(pages.map(({ name }) => name.trim().toLowerCase()));
  const ordered = [...pages].reverse().sort((a, b) => Number(b.id === openPageId) - Number(a.id === openPageId));
  const names = [
    ...ordered.flatMap((page) => FAMILIES.find((family) => isAbout(family, page.name))?.names ?? []),
    ...ordered.flatMap(({ name }) => (isAbout(HOMELY, name) ? HOMELY.names : [])),
    ...ordered.flatMap(({ name }) => (isNumbered(name) || /^more /i.test(name) ? [] : [`More ${name.trim()}`])),
  ];
  const free = names.find((name) => name.length <= PAGE_NAME_LIMIT && !taken.has(name.toLowerCase()));
  if (free) return free;
  let number = pages.length + 1;
  while (taken.has(`page ${number}`)) number += 1;
  return `Page ${number}`;
}
