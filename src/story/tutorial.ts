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
      // It sits, and stops. That's the first lesson, and it comes before the move and not after it.
      { id: 'harbour', at: 0, n: { dir: -1, len: 4 }, tag: 'lesson' },
      { id: 'harbour', at: 4, n: { dir: 1, len: 11 }, tag: 'lesson' },
      { id: 'harbour', at: 15, n: { dir: -1, len: 11 }, tag: 'lesson' },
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
      when: { hot: 'harbour', idle: true },
      until: { id: 'harbour', do: 'buy' },
      lines: [
        { who: 'mags', text: 'It’s stopped, and it’s looking up. It’s *about* to stand. Buy five, now.', seconds: 60 },
      ],
    },
    {
      when: { time: 7 },
      lines: [{ who: 'oswin', text: 'It’s standing up! The pile’s growing! Is it meant to grow?', seconds: 3.5 }],
    },
    {
      when: { hot: 'harbour' },
      // Not the stop you bought in. The next one, at the top.
      only: (d) => d.pos.harbour?.dir === 1 && d.stands.harbour.n.dir > 0,
      until: { id: 'harbour', do: 'close' },
      lines: [{ who: 'mags', text: 'Stopped again, looking down. Cash out before it sits.', seconds: 60 }],
    },
    {
      when: { event: 'closed', id: 'harbour', dir: 1 },
      until: { id: 'harbour', do: 'short' },
      lines: [{ who: 'mags', text: 'Now press down five. That’s a short. We get paid when it falls.', seconds: 60 }],
    },
    {
      when: { time: 18 },
      lines: [{ who: 'oswin', text: 'That’s my mum’s street! …Oh, we’re doing really well!', seconds: 4 }],
    },
    {
      when: { hot: 'harbour' },
      only: (d) => d.pos.harbour?.dir === -1 && d.stands.harbour.n.dir < 0,
      until: { id: 'harbour', do: 'close' },
      lines: [{ who: 'mags', text: 'It’s stopped. Out, before it gets up.', seconds: 60 }],
    },
    {
      when: { event: 'start', id: 'candle' },
      until: { id: 'candle', do: 'buy' },
      lines: [{ who: 'mags', text: 'They’re running to Candles. Nothing’s moved *yet*. Buy some.', seconds: 60 }],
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
    {
      when: { time: 47 },
      lines: [
        {
          who: 'mags',
          text: 'Your turn. Five at once shoves the price. Ones don’t. I’m having a biscuit.',
          seconds: 5,
        },
      ],
    },
  ],
};
