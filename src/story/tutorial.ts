import { scores } from './score';
/** Day one teaches three things by doing them: buy when it's going up, get out when you see the sign, and bet on a fall. About eight words a line. */
import type { DayScript } from './days';

export const TUTORIAL: Omit<DayScript, 'clients'> = {
  headline: 'It waved',
  board: ['harbour', 'candle', 'lemon', 'land'],
  setup: {
    seconds: 90,
    fresh: true,
    plans: scores[0],
    lulls: [
      [42.4, 50.2],
      [67.2, 73.4],
    ],
    keith: false,
    visitorsAt: 21,
    catAt: 18,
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
      when: { time: 6.4 },
      only: (d) => d.t < 8.9,
      until: { id: 'harbour', do: 'short' },
      lines: [{ who: 'mags', text: 'Paid out. Eyes down now. *Short* it.', seconds: 60 }],
    },
    {
      when: { event: 'start', id: 'candle' },
      until: { id: 'candle', do: 'buy' },
      lines: [{ who: 'mags', text: 'Buy Candles. Two live trades double wins *and* losses.', seconds: 60 }],
    },
    {
      when: { time: 11 },
      only: (d) => d.t < 12 && !!d.pos.harbour,
      until: { id: 'harbour', do: 'close' },
      lines: [{ who: 'mags', text: 'Press *Out* at Harbour. We keep the chips we’ve earned.', seconds: 60 }],
    },
    {
      when: { time: 14.6 },
      only: (d) => d.t < 15.1 && !!d.pos.candle,
      until: { id: 'candle', do: 'short' },
      lines: [{ who: 'mags', text: 'Smoke! Switch straight to *Short* at Candles.', seconds: 60 }],
    },
    { when: { time: 15 }, lines: [{ who: 'mags', text: 'Your turn. I’m having a biscuit.', seconds: 2 }] },
  ],
};

export const INTRO: Record<import('../sim/content').StandId, string> = {
  harbour: 'Watch the eyes.',
  candle: 'Mind the smoke.',
  lemon: 'Watch his hands.',
  miracle: 'Count the doves.',
  lifeboat: 'Count the seats.',
  land: 'Nearest signal first.',
  auction: 'Wait for the hammer.',
  machine: 'Mind the upside-down ones.',
};
