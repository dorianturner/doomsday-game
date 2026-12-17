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
      [69, 75],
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
      when: { time: 6.4 },
      only: (d) => d.t < 7 && d.net.harbour === 2,
      lines: [{ who: 'oswin', text: 'It’s up! Two more chips!', seconds: 3 }],
    },
    {
      when: { hot: 'harbour' },
      // Not the stop you bought in. The next one, at the top.
      only: (d) => d.t < 15.5 && d.pos.harbour?.dir === 1 && d.stands.harbour.n.next < 0,
      until: { id: 'harbour', do: 'close' },
      lines: [{ who: 'mags', text: 'Stopped again, and looking down. Press Out before it sits.', seconds: 60 }],
    },
    {
      when: { event: 'took', id: 'harbour', dir: 1 },
      only: (d) => d.t < 15.5 && !!d.stands.harbour.n.still && d.stands.harbour.n.next < 0,
      until: { id: 'harbour', do: 'short' },
      lines: [{ who: 'mags', text: 'Now *short* it. We get paid when it falls.', seconds: 60 }],
    },
    {
      when: { hot: 'harbour' },
      only: (d) => d.t < 28.5 && d.pos.harbour?.dir === -1 && d.stands.harbour.n.next > 0,
      until: { id: 'harbour', do: 'close' },
      lines: [{ who: 'mags', text: 'It’s stopped. Out, before it gets up.', seconds: 60 }],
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
      when: { time: 37 },
      only: (d) => d.t < 37.1 && d.pos.candle?.dir === 1,
      until: { id: 'harbour', do: 'short' },
      lines: [{ who: 'mags', text: 'Short Harbour. Two moving at once doubles what you win *and* lose.', seconds: 60 }],
    },
    {
      when: { time: 44 },
      only: (d) => d.t < 44.1 && d.pos.harbour?.dir === -1,
      until: { id: 'harbour', do: 'close' },
      lines: [{ who: 'mags', text: 'Out of Harbour. Keep an eye on that flame.', seconds: 60 }],
    },
    {
      when: { event: 'beat', id: 'candle', what: 'sinks' },
      until: { id: 'candle', do: 'close' },
      lines: [{ who: 'mags', text: 'It’s sinking. That’s it going out. Press Out. *Now.*', seconds: 60 }],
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
