/** The opening sequence: a list of cards. Add, cut or reorder them here. `look` sets what the window shows behind the words. */
import type { Line } from './director';

export interface Card {
  text: string;
  seconds: number;
  look: { god: number; dark: number };
  line?: Line;
  sound?: string;
}

export const OPENING: Card[] = [
  {
    text: 'On the first day, something sat down in the bay.',
    seconds: 2.6,
    look: { god: -0.1, dark: 0.75 },
    sound: 'moan',
  },
  {
    text: 'On the second, the Machine said sorry for what it was about to do.',
    seconds: 3,
    look: { god: 0.05, dark: 0.6 },
    sound: 'out',
  },
  { text: 'On the third, the market opened as normal.', seconds: 2.4, look: { god: 0.15, dark: 0.45 }, sound: 'bell' },
  { text: 'One ship is leaving. It has seats for those who can pay.', seconds: 2.8, look: { god: 0.25, dark: 0.25 } },
  {
    text: 'You have seven days, one desk, and two people who believe in you.',
    seconds: 3.6,
    look: { god: 0.3, dark: 0 },
    line: { who: 'mags', text: 'One. Oswin believes in everybody.' },
  },
];
