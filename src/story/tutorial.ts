import { scores } from './score';
/** Day one teaches three things by doing them: buy when it's going up, get out when you see the sign, and bet on a fall. About eight words a line. */
import type { DayScript } from './days';

export const TUTORIAL: Omit<DayScript, 'clients'> = {
  headline: 'It waved',
  board: ['harbour', 'candle'],
  setup: {
    seconds: 90,
    plans: scores[0],
    lulls: [
      [45, 54],
      [67, 72],
    ],
    keith: false,
    visitorsAt: 58,
    catAt: 43,
  },
  beats: [
    {
      when: { hot: 'harbour', idle: true },
      only: (d) => d.t < 2.7,
      until: { id: 'harbour', do: 'buy' },
      lines: [
        { who: 'mags', text: 'It’s stopped, and it’s looking up. It’s *about* to stand. Buy, now.', seconds: 60 },
      ],
    },
    {
      when: { time: 3.5 },
      lines: [{ who: 'mags', text: 'One live trade. That’s ×1. Watch the counter.', seconds: 2.8 }],
    },
    {
      when: { time: 6.4 },
      only: (d) => d.t < 8.9 && d.stands.harbour.n.next < 0,
      until: { id: 'harbour', do: 'short' },
      lines: [{ who: 'mags', text: 'That paid out. You’re Out again. Looking down now. *Short* it.', seconds: 60 }],
    },
    {
      when: { time: 11 },
      only: (d) => d.t < 12 && d.pos.harbour?.dir === -1,
      until: { id: 'harbour', do: 'close' },
      lines: [{ who: 'mags', text: 'Fancy leaving early? Press Out. We keep what we’ve made.', seconds: 60 }],
    },
    {
      when: { event: 'start', id: 'candle' },
      until: { id: 'candle', do: 'buy' },
      lines: [{ who: 'mags', text: 'They’re running to Candles. Nothing’s moved *yet*. Buy.', seconds: 60 }],
    },
    {
      when: { event: 'go', id: 'candle' },
      lines: [{ who: 'mags', text: 'Buy or Short switches sides at once.', seconds: 3.5 }],
    },
    {
      when: { time: 36.9 },
      until: { id: 'candle', do: 'buy' },
      lines: [{ who: 'mags', text: 'Buy Candles again. Let’s try two at once.', seconds: 60 }],
    },
    {
      when: { time: 37 },
      only: (d) => d.t < 37.1,
      until: { id: 'harbour', do: 'short' },
      lines: [{ who: 'mags', text: 'Short Harbour. Two moving at once doubles what you win *and* lose.', seconds: 60 }],
    },
    {
      when: { time: 37.1 },
      example: 'gain',
      lines: [{ who: 'mags', text: 'See the ×2? One chip becomes two on *both* trades.', seconds: 4 }],
    },
    {
      when: { time: 40.5 },
      example: 'loss',
      only: (d) => !!d.pos.candle && !!d.pos.harbour,
      lines: [{ who: 'mags', text: 'A loss of one would cost us two. Works both ways.', seconds: 2.7 }],
    },
    {
      when: { time: 43.3 },
      lines: [{ who: 'mags', text: 'Harbour’s finished. With one live trade it’s ×1 again.', seconds: 3 }],
    },
    {
      when: { event: 'beat', id: 'candle', what: 'sinks' },
      until: { id: 'candle', do: 'close' },
      lines: [{ who: 'mags', text: 'It’s sinking. More trades would multiply the loss. Press *Out.*', seconds: 60 }],
    },
    {
      when: { event: 'beat', id: 'candle', what: 'out' },
      lines: [{ who: 'mags', text: 'And that’s why you leave early.', seconds: 3.5 }],
    },
    {
      when: { event: 'beat', id: 'candle', what: 'leans' },
      lines: [{ who: 'mags', text: 'It’s only leaning. That’s a draught. It’ll be back.', seconds: 5 }],
    },
    {
      when: { time: 60 },
      lines: [
        {
          who: 'mags',
          text: 'Your turn. I’m having a biscuit.',
          seconds: 5,
        },
      ],
    },
  ],
};

export const INTRO: Record<import('../sim/content').StandId, string> = {
  harbour: 'Look at his eyes. Leave the houses to the estate agents.',
  candle: 'You’ll want the last inch. Don’t stay for the smoke.',
  lemon: 'Watch what he’s waving. Especially if it’s a solicitor.',
  miracle: 'First we back the congregation. Then we see where Barry’s going.',
  lifeboat: 'Count the seats. The captain’s taken her glasses off.',
  land: 'Watch the signals. You can do the next train in your head.',
  machine: 'It copies the other window. Sometimes the paper goes in upside down.',
};
