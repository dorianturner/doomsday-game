/** Day one teaches three things by doing them: buy when it's going up, get out when you see the sign, and bet on a fall. About eight words a line. */
import type { DayScript } from './days';

export const TUTORIAL: Omit<DayScript, 'clients'> = {
  headline: 'It waved',
  board: ['harbour', 'candle'],
  setup: {
    seconds: 90,
    // Each of these is when it moves. It stops and looks for a couple of seconds first, like always, and the
    // first two are bigger than it'll be later, so that each is worth a chip.
    plans: [
      { id: 'harbour', at: 2.6, n: { dir: 1, len: 10, big: 0.3 } },
      { id: 'harbour', at: 15.5, n: { dir: -1, len: 10, big: 0.1 } },
      { id: 'harbour', at: 28.5, n: { dir: 1, len: 10, big: 0.08 } },
      { id: 'candle', at: 33, n: { wax: 10 }, mobs: 1 },
    ],
    wild: 52,
    keith: false,
    tide: 0.07,
    asks: 1,
    busy: [1, 1, 1],
    ease: 3,
  },
  beats: [
    {
      when: { hot: 'harbour', idle: true },
      until: { id: 'harbour', do: 'buy' },
      lines: [
        { who: 'mags', text: 'It’s stopped, and it’s looking up. It’s *about* to stand. Buy, now.', seconds: 60 },
      ],
    },
    {
      when: { time: 5 },
      lines: [{ who: 'oswin', text: 'It’s standing up! The pile’s growing!', seconds: 3 }],
    },
    {
      when: { hot: 'harbour' },
      // Not the stop you bought in. The next one, at the top.
      only: (d) => d.pos.harbour?.dir === 1 && d.stands.harbour.n.next < 0,
      until: { id: 'harbour', do: 'close' },
      lines: [{ who: 'mags', text: 'Stopped again, and looking down. Cash out before it sits.', seconds: 60 }],
    },
    {
      when: { event: 'took', id: 'harbour', dir: 1 },
      until: { id: 'harbour', do: 'short' },
      lines: [{ who: 'mags', text: 'Now *short* it. We get paid when it falls.', seconds: 60 }],
    },
    {
      when: { hot: 'harbour' },
      only: (d) => d.pos.harbour?.dir === -1 && d.stands.harbour.n.next > 0,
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
      lines: [{ who: 'mags', text: 'Up to three chips. Watch the wax.', seconds: 3.5 }],
    },
    {
      when: { event: 'beat', id: 'candle', what: 'sinks' },
      until: { id: 'candle', do: 'close' },
      lines: [{ who: 'mags', text: 'It’s sinking. That’s it going out. Cash out. *Now.*', seconds: 60 }],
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
      when: { time: 50 },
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
