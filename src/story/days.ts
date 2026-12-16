/**
 * The ten days, in order. Day 1 here is day 21 of the thirty: the story is the last ten.
 * This is the file to open when you are writing the story. Each day switches on one new thing.
 * The price of a seat climbs every day. Seats are only sold on the last night, so the story is a race against that price.
 * Check any change to prices or desk money with `npm run campaign`.
 */
import { STANDS } from '../sim/content';
import type { DaySetup } from '../sim/day';
import type { ClientId } from './clients';
import type { Beat, Line } from './director';
import type { PaperItem } from './factions';
import { TUTORIAL } from './tutorial';

export interface DayScript {
  headline: PaperItem;
  /** Who is in the waiting room. */
  clients: ClientId[];
  /** Said as you walk in. */
  morning: Line[];
  setup: DaySetup;
  beats: Beat[];
}

const day = (seatPrice: number, cash: number, more: Partial<DaySetup>): DaySetup => ({
  seconds: 110,
  cash,
  seatPrice,
  pool: STANDS.map((t) => t.id),
  boardSize: 4,
  waves: [],
  wild: true,
  invited: [],
  incidents: ['ads', 'explosion', 'goose', 'blackout', 'stare'],
  ruins: 2,
  opens: {},
  need: [6, 7],
  jobs: [],
  tip: false,
  ...more,
});

export const DAYS: DayScript[] = [
  TUTORIAL,
  {
    // New: a wild pit, and more than one client.
    headline: {
      title: 'It sat up',
      text: 'Swimming lessons are cancelled due to ‘the general situation’. Armbands will be refunded.',
    },
    clients: ['hoshino', 'pip'],
    morning: [{ who: 'mags', text: 'Two in the waiting room. One’s dripping. One’s nine.' }],
    setup: day(3e6, 1.2e6, {
      pool: ['harbour', 'candle', 'lemon', 'barrel'],
      boardSize: 3,
      incidents: [],
      ruins: 0,
      seconds: 90,
    }),
    beats: [
      { when: { event: 'burst' }, lines: [{ who: 'mags', text: 'When one goes, look where they all run next.' }] },
    ],
  },
  {
    // New: ruining things, and the first thing to go wrong with the building.
    headline: {
      title: 'Bell rung. No one admits it',
      text: 'The thing in the bay looked round. It had been facing the other way. It is not any more.',
    },
    clients: ['crumb', 'pellow'],
    morning: [
      {
        who: 'mags',
        text: 'You can *make* things fall, you know. It hears you, though. Sea comes up a metre each time.',
        seconds: 6,
      },
    ],
    setup: day(4.5e6, 1.5e6, {
      pool: ['harbour', 'candle', 'relic', 'barrel', 'lemon'],
      incidents: ['goose'],
      ruins: 1,
    }),
    beats: [{ when: { event: 'ruin' }, lines: [{ who: 'oswin', text: 'Was that us? Did WE do that?' }] }],
  },
  {
    // New: the boiler, and the people who saw it coming.
    headline: {
      title: 'Exchange boiler ‘character’, says landlord',
      text: 'Traders have reported a banging. The landlord has reported the traders.',
    },
    clients: ['thrupp', 'pip', 'hoshino'],
    morning: [{ who: 'oswin', text: 'The boiler’s making a noise like a man being folded!' }],
    setup: day(6e6, 1.8e6, {
      pool: ['harbour', 'bone', 'machine', 'lemon', 'candle', 'barrel'],
      incidents: ['ads', 'explosion'],
    }),
    beats: [],
  },
  {
    headline: {
      title: 'Lifeboats ‘mostly for show’',
      text: 'The mayor has bought eleven oars. The mayor has two arms. Questions remain.',
    },
    clients: ['vane', 'pellow', 'crumb'],
    morning: [{ who: 'mags', text: 'Vane’s here. He’s brought his own chair.' }],
    setup: day(7.5e6, 2.1e6, { incidents: ['ads', 'explosion', 'blackout', 'goose'] }),
    beats: [],
  },
  {
    headline: {
      title: 'Saint confirmed dead, still working',
      text: 'One man tried to bet against a saint. He is fine, but he is also a pond.',
    },
    clients: ['hoshino', 'thrupp', 'pip'],
    morning: [{ who: 'oswin', text: 'Can I have Thursday off? Is there going to be a Thursday?' }],
    setup: day(9e6, 2.4e6, { incidents: ['ads', 'explosion', 'stare', 'goose'] }),
    beats: [],
  },
  {
    headline: { title: 'Fog', text: 'Fog, said a spokesman, we think. Further details when anyone can find the desk.' },
    clients: ['vane', 'crumb', 'pellow'],
    morning: [{ who: 'mags', text: 'You can’t see the price of fog till you own some. I don’t make the rules.' }],
    setup: day(10.5e6, 2.7e6, { invited: ['fog'] }),
    beats: [],
  },
  {
    headline: { title: 'It has learned to knock', text: 'Three knocks means yes. Nobody has asked it anything.' },
    clients: ['pip', 'hoshino', 'thrupp'],
    morning: [{ who: 'oswin', text: 'I dreamt I was on the ship. You weren’t in it. Sorry. There was a nice buffet.' }],
    setup: day(12e6, 3e6, { need: [5, 6] }),
    beats: [
      {
        when: { time: 8 },
        only: (_, c) => (c?.memory.ruins ?? 0) >= 4,
        lines: [
          {
            who: 'mags',
            text: 'It knows your name now. It keeps saying it. I’ve been turning the radio up.',
            seconds: 5,
          },
        ],
      },
    ],
  },
  {
    headline: {
      title: 'Ship leaves tomorrow',
      text: 'The captain has asked for calm. None could be found at short notice.',
    },
    clients: ['crumb', 'vane', 'pellow'],
    morning: [{ who: 'mags', text: 'If it comes to it, you go. Don’t be daft about it. Now sell something.' }],
    setup: day(14e6, 3.4e6, { need: [5, 6] }),
    beats: [],
  },
  {
    headline: {
      title: 'This is the last one',
      text: 'The Argus closes today after 211 years. The crossword will not be answered.',
    },
    clients: ['pip', 'hoshino', 'thrupp'],
    morning: [{ who: 'oswin', text: 'I made everyone a sandwich. For after.' }],
    setup: day(16e6, 4e6, { need: [4, 5] }),
    beats: [],
  },
];
