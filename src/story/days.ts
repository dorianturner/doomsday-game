/**
 * The ten days, in order. Each switches on one new thing. Who visits is in story/clients.ts. The money is in story/money.ts.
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
const REST: Draft[] = [
  {
    headline: 'It sat up',
    board: ['harbour', 'candle', 'lemon'],
    setup: { seconds: 90 },
    beats: [],
  },
  {
    headline: 'Bell rung. No one admits it',
    board: ['miracle', 'candle', 'harbour', 'lemon'],
    beats: [],
  },
  {
    headline: 'Lifeboats ‘mostly for show’',
    board: ['harbour', 'miracle', 'lifeboat', 'candle', 'lemon'],
    beats: [
      {
        when: { event: 'keith' },
        lines: [{ who: 'mags', text: 'That’s Keith. He’s always wrong. Do the opposite.' }],
      },
    ],
  },
  {
    headline: 'Trains ‘mostly leaving’',
    board: ['miracle', 'land', 'candle', 'lemon', 'harbour'],
    beats: [],
  },
  {
    headline: 'Machine copies itself. Both deny it',
    board: ['lifeboat', 'machine', 'land', 'harbour', 'candle', 'miracle'],
    beats: [],
  },
  {
    headline: 'Two gods seen holding hands',
    board: ['candle', 'miracle', 'machine', 'lemon', 'land', 'harbour'],
    beats: [],
  },
  {
    headline: 'It has learned to knock',
    board: ['lemon', 'land', 'machine', 'harbour', 'candle', 'lifeboat', 'miracle'],
    beats: [],
  },
  {
    headline: 'Wedding today. Bring a boat',
    board: ['candle', 'miracle', 'lifeboat', 'machine', 'harbour', 'lemon', 'land'],
    beats: [],
  },
  {
    headline: 'This is the last one',
    board: ['lifeboat', 'land', 'harbour', 'lemon', 'candle', 'miracle', 'machine'],
    beats: [],
  },
];

export const DAYS: DayScript[] = [
  { ...TUTORIAL, clients: visitors(1) },
  ...REST.map((d, i) => ({ ...d, clients: visitors(i + 2), setup: rules(i + 2, d.setup) })),
];
