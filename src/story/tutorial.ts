/** Day one teaches three things by doing them: buy when it's going up, get out when you see the sign, and bet on a fall. About eight words a line. */
import type { DayScript } from './days';

export const TUTORIAL: Omit<DayScript, 'clients'> = {
  headline: {
    title: 'It waved',
    text: 'The thing in the bay raised a limb at 6.12am. The council will reply in writing.',
  },
  morning: [
    {
      who: 'mags',
      text: 'One ship’s leaving, and we’re not on it. We’ve got ten chips and a kettle.',
      seconds: 5,
    },
    { who: 'oswin', text: 'There’s a man here already! He’s dripping! And a lady with eggs!', seconds: 4 },
  ],
  desk: 1_000_000,
  board: ['harbour', 'candle'],
  setup: {
    seconds: 78,
    plans: [
      { id: 'harbour', at: 2, n: { dir: 1, len: 11 }, tag: 'lesson' },
      { id: 'harbour', at: 14, n: { dir: -1, len: 11 }, tag: 'lesson' },
      { id: 'candle', at: 27, n: { wax: 9 }, mobs: 1, tag: 'lesson' },
      { id: 'candle', at: 49, n: { wax: 9 }, mobs: 2 },
      { id: 'candle', at: 64, n: { wax: 7 }, mobs: 1 },
    ],
    wild: false,
    ruins: 0,
    keith: false,
    tide: 0.18,
    sink: 0,
    props: [],
    safe: 46,
  },
  beats: [
    {
      when: { event: 'start', id: 'harbour' },
      until: { id: 'harbour', do: 'buy' },
      lines: [{ who: 'mags', text: 'Tide’s going out, so Harbour goes up. Buy five.', seconds: 60 }],
    },
    {
      when: { time: 5 },
      lines: [{ who: 'oswin', text: 'The pile’s growing! Is it meant to grow?', seconds: 3 }],
    },
    {
      when: { hot: 'harbour' },
      only: (d) => d.pos.harbour?.dir === 1,
      until: { id: 'harbour', do: 'close' },
      lines: [{ who: 'mags', text: 'Water’s gone still. It’s about to turn. Cash out.', seconds: 60 }],
    },
    {
      when: { time: 14.3 },
      until: { id: 'harbour', do: 'short' },
      lines: [{ who: 'mags', text: 'Now it’s coming *in*. Press down five. We get paid when it falls.', seconds: 60 }],
    },
    {
      when: { time: 18 },
      lines: [{ who: 'oswin', text: 'That’s my mum’s street! …Oh, we’re doing really well!', seconds: 4 }],
    },
    {
      when: { hot: 'harbour' },
      only: (d) => d.pos.harbour?.dir === -1,
      until: { id: 'harbour', do: 'close' },
      lines: [{ who: 'mags', text: 'Still again. Same as before: out, before it changes its mind.', seconds: 60 }],
    },
    {
      when: { event: 'start', id: 'candle' },
      until: { id: 'candle', do: 'buy' },
      lines: [{ who: 'mags', text: 'They’re running to Candles. It climbs while it burns. Buy some.', seconds: 60 }],
    },
    {
      when: { event: 'go', id: 'candle' },
      lines: [{ who: 'mags', text: 'Watch the wax. Never mind the price.', seconds: 3.5 }],
    },
    {
      when: { hot: 'candle' },
      until: { id: 'candle', do: 'close' },
      lines: [{ who: 'mags', text: 'Down to the stub. Out. *Now.*', seconds: 60 }],
    },
    {
      when: { event: 'settle', id: 'candle' },
      lines: [{ who: 'mags', text: 'And that’s why you leave early.', seconds: 3.5 }],
    },
    {
      when: { event: 'beat', id: 'candle', what: 'ducks' },
      lines: [
        { who: 'mags', text: 'It’s ducked. It might get up, it might not. The less wax, the worse.', seconds: 5 },
      ],
    },
    { when: { time: 47 }, lines: [{ who: 'mags', text: 'Your turn. I’m having a biscuit.', seconds: 3 }] },
  ],
};
