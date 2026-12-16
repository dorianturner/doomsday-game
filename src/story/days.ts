/**
 * The ten days, in order. Day 1 here is day 21 of the thirty: the story is the last ten.
 * This is the file to open when you are writing the story. Each day switches on one new thing, until day 6. After that the
 * player gets to be good at it. Who visits is in story/clients. What a ticket costs is in story/powers.ts.
 * Check any change to money with `npm run campaign`.
 */
import type { StandId } from '../sim/content';
import type { DaySetup } from '../sim/types';
import { visitors, type ClientId, type PaperItem } from './clients';
import type { Beat, Line } from './director';
import { TUTORIAL } from './tutorial';

export type Rules = Omit<DaySetup, 'board' | 'cash' | 'chip' | 'laws' | 'jobs' | 'sabotage' | 'parade'>;
export interface DayScript {
  headline: PaperItem;
  /** Who is in the waiting room, in the order they sit. */
  clients: ClientId[];
  /** Said as you walk in. */
  morning: Line[];
  /** The most you may put on the desk, in pounds. Ten chips. */
  desk: number;
  board: StandId[];
  setup: Rules;
  beats: Beat[];
}

const rules = (n: number, more: Partial<Rules> = {}): Rules => ({
  seconds: 110,
  plans: [],
  wild: true,
  ruins: 2,
  keith: n >= 4,
  tide: 0.048 + n * 0.003,
  sink: Math.max(0, (n - 2) * 0.018),
  props:
    n < 4
      ? ['sums', 'bucket', 'watch']
      : n < 5
        ? ['sums', 'bucket', 'watch', 'sign', 'suit']
        : ['sums', 'bucket', 'watch', 'sign', 'suit', 'brush'],
  safe: 0,
  ...more,
});

type Draft = Omit<DayScript, 'clients' | 'setup'> & { setup?: Partial<Rules> };
const REST: Draft[] = [
  {
    // New: Pip's stall, a crowd that runs where it likes, and more clients than chips.
    headline: {
      title: 'It sat up',
      text: 'Swimming lessons are cancelled due to ‘the general situation’. Armbands will be refunded.',
    },
    morning: [{ who: 'mags', text: 'Three in the waiting room. One’s got a sword. One’s nine.' }],
    desk: 1.2e6,
    board: ['harbour', 'candle', 'lemon'],
    setup: { seconds: 90, ruins: 0 },
    beats: [
      {
        when: { event: 'start', id: 'lemon' },
        lines: [{ who: 'oswin', text: 'He’s picked something up! Look at his hands!' }],
      },
      {
        when: { event: 'lull' },
        lines: [
          { who: 'mags', text: 'They’ve gone for tea. Get your chips down early, if you fancy a guess.', seconds: 4.5 },
        ],
      },
    ],
  },
  {
    // New: Barry, and ruining things.
    headline: {
      title: 'Bell rung. No one admits it',
      text: 'The thing in the bay looked round. It had been facing the other way. It is not any more.',
    },
    morning: [
      {
        who: 'mags',
        text: 'You can *make* things go, you know. Ruin them. It hears you, though. The tides come bigger after.',
        seconds: 6,
      },
    ],
    desk: 1.5e6,
    board: ['harbour', 'candle', 'miracle'],
    setup: { ruins: 1 },
    beats: [
      { when: { event: 'ruin' }, lines: [{ who: 'oswin', text: 'Was that us? Did WE do that?' }] },
      {
        when: { event: 'start', id: 'miracle' },
        lines: [
          { who: 'oswin', text: 'That’s Barry! Have a look backstage! I’m not allowed to say why!', seconds: 4.5 },
        ],
      },
    ],
  },
  {
    // New: Cap'n Sue, and Keith.
    headline: {
      title: 'Lifeboats ‘mostly for show’',
      text: 'The mayor has bought eleven oars. The mayor has two arms. Questions remain.',
    },
    morning: [{ who: 'mags', text: 'Vane’s here. He’s brought his own chair.' }],
    desk: 1.8e6,
    board: ['harbour', 'lemon', 'miracle', 'lifeboat'],
    beats: [
      {
        when: { event: 'start', id: 'lifeboat' },
        lines: [{ who: 'mags', text: 'Sue can’t say no to anyone. Count the seats, and look who’s next.', seconds: 5 }],
      },
      {
        when: { event: 'keith' },
        lines: [
          {
            who: 'mags',
            text: 'That’s Keith. Red umbrella. Whatever he does, think about doing the other thing.',
            seconds: 5.5,
          },
        ],
      },
    ],
  },
  {
    // New: Edna, who sells what's left.
    headline: {
      title: 'Coast ‘slightly shorter’',
      text: 'A spokesman for the thing in the bay said that it was only a nibble, and that Kent had been looking at it.',
    },
    morning: [{ who: 'oswin', text: 'There’s a lady with a map! She’s brought a *rubber*!' }],
    desk: 2.1e6,
    board: ['candle', 'lemon', 'miracle', 'land'],
    beats: [
      {
        when: { event: 'start', id: 'land' },
        lines: [
          { who: 'mags', text: 'He’s eating it, so it falls. Short it. But listen for his stomach.', seconds: 5 },
        ],
      },
    ],
  },
  {
    // New: the Machine takes up painting.
    headline: {
      title: 'Machine takes up painting',
      text: 'It paints with its own share price. Critics called the first one ‘a cat’. It has called them back.',
    },
    morning: [{ who: 'oswin', text: 'Can I have Thursday off? Is there going to be a Thursday?' }],
    desk: 2.4e6,
    board: ['harbour', 'lifeboat', 'land', 'machine'],
    beats: [
      {
        when: { event: 'start', id: 'machine' },
        lines: [{ who: 'mags', text: 'It’s drawing. Work out what it is, and you’ll know what’s coming.', seconds: 5 }],
      },
      {
        when: { event: 'beat', id: 'machine', what: 'scribble' },
        lines: [{ who: 'oswin', text: 'It’s crossed it out! It says it was *derivative*!' }],
      },
    ],
  },
  {
    headline: {
      title: 'Two gods seen holding hands',
      text: 'Witnesses counted the hands. Then they counted them again. They have asked to be excused.',
    },
    morning: [{ who: 'mags', text: 'There’s a hedge in the corridor. It’s got a *rank*.' }],
    desk: 2.7e6,
    board: ['candle', 'lemon', 'miracle', 'machine'],
    beats: [],
  },
  {
    headline: { title: 'It has learned to knock', text: 'Three knocks means yes. Nobody has asked it anything.' },
    morning: [{ who: 'oswin', text: 'I dreamt I was on the ship. You weren’t in it. Sorry. There was a nice buffet.' }],
    desk: 3e6,
    board: ['harbour', 'lemon', 'land', 'machine'],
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
      title: 'Wedding today. Bring a boat',
      text: 'Guests of the bride are to sit on the left. Guests of the groom are asked to stay on high ground.',
    },
    morning: [{ who: 'mags', text: 'I’ve bought a hat. If anyone asks, I was always going to.' }],
    desk: 3.4e6,
    board: ['candle', 'miracle', 'lifeboat', 'machine'],
    beats: [],
  },
  {
    headline: {
      title: 'This is the last one',
      text: 'The Argus closes today after 211 years. The crossword will not be answered.',
    },
    morning: [{ who: 'oswin', text: 'I made everyone a sandwich. For after.' }],
    desk: 4e6,
    board: ['harbour', 'lemon', 'lifeboat', 'land'],
    beats: [],
  },
];

export const DAYS: DayScript[] = [
  { ...TUTORIAL, clients: visitors(1) },
  ...REST.map((d, i) => ({ ...d, clients: visitors(i + 2), setup: rules(i + 2, d.setup) })),
];
