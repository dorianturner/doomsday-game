/** Day one teaches three things by doing them: get in when they run, get out before it bursts, and bet on a fall. About eight words a line. */
import type { DayScript } from './days';

export const TUTORIAL: DayScript = {
  headline: {
    title: 'It waved',
    text: 'The thing in the bay raised a limb at 6.12am. The council will reply in writing.',
  },
  clients: ['pellow'],
  morning: [
    {
      who: 'mags',
      text: 'Three seats on the last ship. Two million each. We’ve got one million and a kettle.',
      seconds: 5,
    },
    { who: 'oswin', text: 'There’s a lady here already! She’s brought eggs!', seconds: 4 },
  ],
  setup: {
    seconds: 62,
    cash: 1_000_000,
    seatPrice: 2_000_000,
    pool: ['harbour', 'candle'],
    boardSize: 2,
    waves: [
      { id: 'candle', dir: 1, at: 3, headline: 'God names favourite candle', safe: 14 },
      { id: 'harbour', dir: -1, at: 22, headline: 'Sea found in kitchens', safe: 8 },
      { id: 'candle', dir: 1, at: 40, headline: 'Robes are back, says everyone in a robe', safe: 2 },
    ],
    wild: false,
    invited: [],
    incidents: [],
    ruins: 0,
    opens: {},
    need: [7],
    jobs: [],
    tip: false,
  },
  beats: [
    {
      when: { event: 'rush', id: 'candle' },
      until: { id: 'candle', do: 'buy' },
      lines: [{ who: 'mags', text: 'They’re running to candles. Buy some. Quick.', seconds: 60 }],
    },
    {
      when: { event: 'run', id: 'candle', dir: 1 },
      lines: [{ who: 'mags', text: 'There he goes. Watch his head.', seconds: 3.5 }],
    },
    {
      when: { run: 'candle', age: 4 },
      lines: [{ who: 'oswin', text: 'It’s getting bigger! Is it meant to get bigger?', seconds: 3 }],
    },
    {
      when: { run: 'candle', age: 8 },
      until: { id: 'candle', do: 'close' },
      lines: [{ who: 'mags', text: 'He’s going to pop. Cash in. Now.', seconds: 60 }],
    },
    {
      when: { event: 'burst', id: 'candle' },
      lines: [{ who: 'mags', text: 'And that’s why you leave early.', seconds: 3.5 }],
    },
    {
      when: { event: 'rush', id: 'harbour', dir: -1 },
      until: { id: 'harbour', do: 'short' },
      lines: [{ who: 'mags', text: 'They’re running *away*. So short it. We get paid when it falls.', seconds: 60 }],
    },
    {
      when: { run: 'harbour', age: 4 },
      lines: [{ who: 'oswin', text: 'That’s my mum’s street! …Oh, we’re doing really well!', seconds: 4 }],
    },
    { when: { time: 39.5 }, lines: [{ who: 'mags', text: 'Your turn. I’m having a biscuit.', seconds: 3 }] },
  ],
};
