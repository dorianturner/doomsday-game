/**
 * The seven days, in order. Each switches on one new thing. Who visits is in story/clients.ts. The money is in story/money.ts.
 * The stalls on a board are open at the bell. How a stall works is on its card, so nobody has to explain it here.
 */
import { scores } from './score';
import { type StandId } from '../sim/content';
import type { DaySetup } from '../sim/types';
import { visitors, type ClientId } from './clients';
import type { Beat } from './director';
import { TUTORIAL } from './tutorial';

export type Rules = Omit<DaySetup, 'board' | 'chips' | 'deals' | 'gifts' | 'jobs' | 'friends' | 'foes' | 'task'>;
export interface DayScript {
  headline: string;
  /** Who is in the waiting room, in the order they sit. */
  clients: ClientId[];
  /** In board order. */
  board: StandId[];
  setup: Rules;
  beats: Beat[];
}

const rules = (n: number, more: Partial<Rules> = {}): Rules => ({
  seconds: 110,
  fresh: true,
  plans: scores[n - 1],
  lulls:
    n === 2
      ? [
          [24, 29],
          [55, 60],
        ]
      : [
          [30, 37],
          [67, 74],
        ],
  keith: n >= 4,
  ...more,
});

type Draft = Omit<DayScript, 'clients' | 'setup'> & { setup?: Partial<Rules> };
const ring: StandId[] = ['harbour', 'candle', 'lemon', 'land', 'miracle', 'lifeboat', 'machine', 'auction'];
const REST: Draft[] = [
  { headline: 'It sat up', board: ring.slice(0, 5), setup: { seconds: 90 }, beats: [] },
  { headline: 'Lifeboats ‘mostly for show’', board: ring.slice(0, 6), beats: [] },
  {
    headline: 'Machine copies itself. Both deny it',
    board: ring.slice(0, 7),
    beats: [
      {
        when: { event: 'keith' },
        lines: [{ who: 'mags', text: 'That’s Keith. He’s always wrong. Do the opposite.' }],
      },
    ],
  },
  { headline: 'Two gods seen holding hands', board: ring.slice(0, 8), beats: [] },
  { headline: 'Wedding today. Bring a boat', board: ring.slice(0, 8), beats: [] },
  {
    headline: 'This is the last one',
    board: ring.slice(0, 8),
    setup: {
      lulls: [
        [30, 37],
        [80, 86],
      ],
      acts: [
        { at: 2, what: 'leaving' },
        { at: 38, what: 'sea' },
        { at: 90, what: 'horn' },
      ],
    },
    beats: [
      { when: { time: 0.1 }, lines: [{ who: 'mags', text: 'That’s everybody off to the boats. Wave.', seconds: 5 }] },
      {
        when: { time: 32 },
        lines: [{ who: 'oswin', text: 'The sea’s coming in! It’s coming in *here*!', seconds: 5 }],
      },
      {
        when: { time: 81 },
        lines: [{ who: 'mags', text: 'When that horn goes, *everything* goes. Wins pay double.', seconds: 8.8 }],
      },
      {
        when: { time: 90 },
        lines: [{ who: 'oswin', text: 'That’s the *horn*! They’re all going! All of them!', seconds: 4 }],
      },
    ],
  },
];

export const DAYS: DayScript[] = [
  { ...TUTORIAL, clients: visitors(1) },
  ...REST.map((d, i) => ({ ...d, clients: visitors(i + 2), setup: rules(i + 2, d.setup) })),
];
