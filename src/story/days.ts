/**
 * The ten days, in order. Day 1 here is day 21 of the thirty: the story is the last ten.
 * This is the file to open when you are writing the story. Each day switches on one new thing.
 * The price of a seat climbs every day. Seats are only sold on the last night, so the story is a race against that price.
 * Check any change to prices or desk money with `npm run campaign`.
 * The text is a first draft, there to prove each slot works.
 */
import type { DaySetup } from '../sim/day';
import { TRADEABLES } from '../sim/content';
import type { Beat, Line } from './director';
import { TUTORIAL } from './tutorial';

export interface Paper {
  headline: string;
  lead: { title: string; text: string };
  side: { title: string; text: string };
}
export interface DayScript {
  paper: Paper;
  /** Said over the desk before the bell. */
  morning: Line[];
  setup: DaySetup;
  beats: Beat[];
}

const everything = TRADEABLES.map((t) => t.id);
const day = (seatPrice: number, cash: number, more: Partial<DaySetup>): DaySetup => ({
  seconds: 60,
  cash,
  seatPrice,
  pool: everything,
  boardSize: 4,
  callers: ['mags', 'oswin', 'penny', 'line'],
  contracts: true,
  sabotages: 2,
  leverLiveAt: 24,
  need: [6, 7],
  ...more,
});

export const DAYS: DayScript[] = [
  TUTORIAL,
  {
    // New: phone calls, and a third thing to trade.
    paper: {
      headline: 'It sat up',
      lead: {
        title: 'Swimming lessons cancelled',
        text: 'Organisers blame ‘the general situation’. Armbands will be refunded.',
      },
      side: { title: 'Machine reads your post', text: '‘Lovely handwriting,’ it says. Nobody had posted anything.' },
    },
    morning: [{ who: 'mags', text: 'Phone’s working again. You’ve time for two calls before the bell.' }],
    setup: day(3.5e6, 1.2e6, {
      pool: ['harbour', 'candle', 'machine'],
      boardSize: 3,
      callers: ['mags', 'oswin'],
      contracts: false,
      sabotages: 0,
    }),
    beats: [
      {
        when: { event: 'tell', id: 'machine' },
        lines: [{ who: 'mags', text: 'The Machine twitches early. It knows before the papers do.' }],
      },
    ],
  },
  {
    // New: contracts.
    paper: {
      headline: 'Guild of Undertakers ‘hiring’',
      lead: {
        title: 'All positions, says Guild',
        text: 'Lying down an advantage. Candidates should bring their own box.',
      },
      side: { title: 'Barrels sell out', text: 'Salt & Barrel denies panic, from inside a barrel.' },
    },
    morning: [{ who: 'mags', text: 'Word’s got round that you’re good. People want things done. Pick two, at most.' }],
    setup: day(5e6, 1.4e6, {
      pool: ['harbour', 'candle', 'machine', 'barrel'],
      callers: ['mags', 'oswin'],
      sabotages: 0,
    }),
    beats: [
      {
        when: { event: 'tell', id: 'barrel' },
        lines: [
          { who: 'oswin', text: 'Barrels hardly move! But your nerve builds twice as fast. I think. I read the side.' },
        ],
      },
    ],
  },
  {
    // New: sabotage, and PENNY.
    paper: {
      headline: 'Bell rung. No one admits it',
      lead: { title: 'Thing in bay ‘looked round’', text: 'It had been facing the other way. It is not any more.' },
      side: { title: 'Bone prices wild', text: 'Experts say buy, sell and please stop.' },
    },
    morning: [
      { who: 'penny', text: 'Good morning. I can help. I would only need one small thing. :)' },
      {
        who: 'mags',
        text: 'You can make the bad news happen, you know. It hears you, though. Sea comes up a metre every time.',
      },
    ],
    setup: day(6.5e6, 1.6e6, {
      pool: ['harbour', 'candle', 'machine', 'barrel', 'bone'],
      callers: ['mags', 'oswin', 'penny'],
      sabotages: 1,
    }),
    beats: [{ when: { event: 'sabotage' }, lines: [{ who: 'oswin', text: 'Was that us? Did WE do that?' }] }],
  },
  {
    // New: Line Four lends.
    paper: {
      headline: 'Lifeboats ‘mostly for show’',
      lead: { title: 'Mayor buys eleven oars', text: 'The mayor has two arms. Questions remain.' },
      side: { title: 'Do not answer line four', text: 'Telephone company gives no reason, hangs up.' },
    },
    morning: [{ who: 'mags', text: 'If line four rings, you let it ring.' }],
    setup: day(8e6, 1.8e6, { pool: ['harbour', 'candle', 'machine', 'barrel', 'bone', 'lifeboat'] }),
    beats: [],
  },
  {
    paper: {
      headline: 'Saint confirmed dead, still working',
      lead: {
        title: 'Relics up on news of relics',
        text: 'Nobody has dared bet against a saint. One man tried. He is fine, but he is also a pond.',
      },
      side: {
        title: 'Vane buys second hat',
        text: 'Trader Sterling Vane says the end has been ‘very good to me personally’.',
      },
    },
    morning: [{ who: 'oswin', text: 'Can I have Thursday off? Is there going to be a Thursday?' }],
    setup: day(9.5e6, 2e6, { pool: ['harbour', 'candle', 'machine', 'barrel', 'bone', 'lifeboat', 'relic'] }),
    beats: [],
  },
  {
    paper: {
      headline: 'Fog',
      lead: { title: 'Fog', text: 'Fog, said a spokesman, we think. Further details when anyone can find the desk.' },
      side: { title: 'Page three missing', text: 'If found, please describe it to us.' },
    },
    morning: [{ who: 'mags', text: 'You can’t see the price of fog till you own some. I don’t make the rules.' }],
    setup: day(11e6, 2.2e6, {}),
    beats: [],
  },
  {
    paper: {
      headline: 'It has learned to knock',
      lead: { title: 'Residents advised not to answer', text: 'Three knocks means yes. Nobody has asked it anything.' },
      side: { title: 'Machine applies for seat', text: 'Application ‘excellent’, says panel, which is the Machine.' },
    },
    morning: [
      {
        who: 'oswin',
        text: 'I dreamt I was on the ship. You weren’t in it. Sorry.',
      },
    ],
    setup: day(12.5e6, 2.4e6, { need: [5, 6] }),
    beats: [
      {
        when: { time: 8 },
        only: (_, c) => (c?.memory.sabotages ?? 0) >= 4,
        lines: [
          {
            who: 'mags',
            text: 'It knows your name now. It’s been saying it. I’ve been turning the radio up.',
            seconds: 5,
          },
        ],
      },
    ],
  },
  {
    paper: {
      headline: 'Ship leaves tomorrow',
      lead: { title: 'Captain asks for calm, gets none', text: 'Boarding from dawn. Queue from last Tuesday.' },
      side: { title: 'Lost: one mother', text: 'Harbour area. Answers to Maureen. Ask for Oswin.' },
    },
    morning: [{ who: 'mags', text: 'If it comes to it, you go. Don’t be daft about it. Now sell something.' }],
    setup: day(14e6, 2.7e6, { need: [5, 6] }),
    beats: [],
  },
  {
    paper: {
      headline: 'This is the last one',
      lead: {
        title: 'Thank you for reading',
        text: 'The Argus closes today after 211 years. The crossword will not be answered.',
      },
      side: { title: 'Weather', text: 'Yes.' },
    },
    morning: [
      { who: 'mags', text: 'Well. It’s been a job.' },
      { who: 'oswin', text: 'I made everyone a sandwich. For after.' },
    ],
    setup: day(16e6, 3e6, { need: [4, 5] }),
    beats: [],
  },
];
