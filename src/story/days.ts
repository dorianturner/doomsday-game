/**
 * The ten days, in order. Each switches on one new thing. Who visits is in story/clients.ts. The money is in story/money.ts.
 * The first three stalls on a board are open at the bell, so anything a client asks about must be one of those.
 */
import { TUNING, type StandId } from '../sim/content';
import type { DaySetup } from '../sim/types';
import { visitors, type ClientId } from './clients';
import type { Beat } from './director';
import { TUTORIAL } from './tutorial';

export type Rules = Omit<DaySetup, 'board' | 'chips' | 'laws' | 'jobs' | 'sabotage' | 'parade'>;
export interface DayScript {
  headline: string;
  /** Who is in the waiting room, in the order they sit. */
  clients: ClientId[];
  /** In the order they open. */
  board: StandId[];
  setup: Rules;
  beats: Beat[];
}

const PROPS = ['sums', 'bucket', 'watch', 'sign', 'suit', 'brush'];
const rules = (n: number, more: Partial<Rules> = {}): Rules => ({
  seconds: 110,
  plans: [],
  wild: true,
  keith: n >= 4,
  tide: 0.1 + n * 0.003,
  sink: 0,
  props: PROPS.slice(0, n < 4 ? 3 : n < 5 ? 5 : 6),
  safe: 0,
  // One thing to decide at a time, then two, then everything at once.
  asks: n < 4 ? 1 : n < 7 ? 2 : 99,
  ...more,
});

type Draft = Omit<DayScript, 'clients' | 'setup'> & { setup?: Partial<Rules> };
const REST: Draft[] = [
  {
    headline: 'It sat up',
    board: ['harbour', 'candle', 'lemon'],
    setup: { seconds: 90 },
    beats: [
      { when: { event: 'start', id: 'lemon' }, lines: [{ who: 'oswin', text: 'Look at what he’s holding up!' }] },
    ],
  },
  {
    headline: 'Bell rung. No one admits it',
    board: ['miracle', 'candle', 'harbour', 'lemon'],
    beats: [
      { when: { event: 'start', id: 'miracle' }, lines: [{ who: 'oswin', text: 'That’s Barry! Look *backstage*!' }] },
      { when: { event: 'opens' }, lines: [{ who: 'mags', text: 'More chips, more stalls.' }] },
    ],
  },
  {
    headline: 'Lifeboats ‘mostly for show’',
    board: ['harbour', 'miracle', 'lifeboat', 'candle', 'lemon'],
    beats: [
      {
        when: { event: 'start', id: 'lifeboat' },
        lines: [{ who: 'mags', text: 'Count the seats, and look who’s next.' }],
      },
      {
        when: { event: 'keith' },
        lines: [{ who: 'mags', text: 'That’s Keith. Do the opposite. Usually.' }],
      },
    ],
  },
  {
    headline: 'Coast ‘slightly shorter’',
    board: ['miracle', 'land', 'candle', 'lemon', 'harbour'],
    beats: [
      {
        when: { event: 'start', id: 'land' },
        lines: [{ who: 'mags', text: 'He’s eating it, so it falls. Listen to his stomach.' }],
      },
    ],
  },
  {
    headline: 'Machine takes up painting',
    board: ['lifeboat', 'machine', 'land', 'harbour', 'candle', 'miracle'],
    beats: [
      {
        when: { event: 'start', id: 'machine' },
        lines: [{ who: 'mags', text: 'It draws its own price. Guess the picture.' }],
      },
    ],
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
