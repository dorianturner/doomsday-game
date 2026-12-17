/**
 * The ten days, in order. Each switches on one new thing. Who visits is in story/clients.ts. The money is in story/money.ts.
 * The first three stalls on a board are open at the bell. How a stall works is on its card, so nobody has to explain it here.
 */
import { TUNING, type StandId } from '../sim/content';
import type { DaySetup } from '../sim/types';
import { visitors, type ClientId } from './clients';
import type { Beat } from './director';
import { TUTORIAL } from './tutorial';

export type Rules = Omit<DaySetup, 'board' | 'chips' | 'deals' | 'gifts' | 'jobs' | 'friends' | 'foes' | 'visited'>;
export interface DayScript {
  headline: string;
  /** Who is in the waiting room, in the order they sit. */
  clients: ClientId[];
  /** In the order they open. */
  board: StandId[];
  setup: Rules;
  beats: Beat[];
}

/** How much goes on at once, early, in the middle and late. It's the same all day to begin with, and it's only a scramble once you've had a week. */
const BUSY: [number, number, number][] = [
  [1, 1, 2],
  [1, 2, 2],
  [1, 2, 2],
  [1, 2, 3],
  [2, 2, 3],
  [2, 3, 3],
  [2, 3, 3],
  [2, 3, 4],
  [3, 3, 4],
  [3, 4, 5],
];
const rules = (n: number, more: Partial<Rules> = {}): Rules => ({
  seconds: 110,
  plans: [],
  wild: 0,
  keith: n >= 4,
  tide: 0.08 + n * 0.002,
  // One thing to decide at a time, then two, then three.
  asks: n < 4 ? 1 : n < 7 ? 2 : 3,
  busy: BUSY[n - 1],
  ease: [2, 1.9, 1.8, 1.5, 1.4, 1.3, 1.1, 1, 0.9, 0.8][n - 1],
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
    beats: [{ when: { event: 'opens' }, lines: [{ who: 'mags', text: 'More chips, more stalls.' }] }],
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
    headline: 'Coast ‘slightly shorter’',
    board: ['miracle', 'land', 'candle', 'lemon', 'harbour'],
    beats: [],
  },
  {
    headline: 'Machine takes up painting',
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
/** The most stalls a phone can show. The rest never open there. */
export const ON_A_PHONE = TUNING.open + 1;
