/** Day one teaches by doing, one idea at a time: twitch, short, hold, let go, the circle, the lever. */
import type { DayScript } from './days';

export const TUTORIAL: DayScript = {
  paper: {
    headline: 'It waved',
    lead: {
      title: 'Council to reply in writing',
      text: 'The thing in the bay raised a limb at 6.12am. It is not known if this was friendly.',
    },
    side: {
      title: 'Last ship: £2m a seat',
      text: 'No refunds. No dogs. The Machine is already aboard, says the Machine.',
    },
  },
  morning: [
    {
      who: 'mags',
      text: 'Three seats on that ship. Two million each. We’ve got one million and a kettle.',
      seconds: 5,
    },
    { who: 'oswin', text: 'My mum lives on the harbour! Can she come?', seconds: 4 },
  ],
  setup: {
    seconds: 55,
    cash: 1_000_000,
    seatPrice: 2_000_000,
    pool: ['harbour', 'candle'],
    boardSize: 2,
    callers: [],
    contracts: false,
    sabotages: 0,
    leverLiveAt: null,
    need: [7],
    news: [
      { id: 'harbour', dir: -1, at: 5, headline: 'Sea found in kitchens' },
      { id: 'harbour', dir: 1, at: 18, headline: 'Sea wall ‘probably fine’, says council' },
      { id: 'candle', dir: 1, at: 26, headline: 'God names favourite candle' },
      { id: 'harbour', dir: -1, at: 34, headline: 'Local pier missing. So are witnesses' },
      { id: 'candle', dir: -1, at: 42, headline: 'Wrong god, church admits' },
      { id: 'harbour', dir: 1, at: 49, headline: 'Waves smaller than yesterday' },
    ],
  },
  beats: [
    {
      when: { event: 'tell', id: 'harbour' },
      until: { id: 'harbour', do: 'short' },
      lines: [
        {
          who: 'mags',
          text: 'See it twitch, and sag? Bad news is coming. Short it. We get paid when it falls.',
          seconds: 60,
        },
      ],
    },
    {
      when: { event: 'knock', id: 'candle' },
      lines: [
        {
          who: 'oswin',
          text: 'Harbour fell, so candles went up! People pray. It always goes round like that.',
          seconds: 4.5,
        },
      ],
    },
    {
      when: { event: 'nerve', good: true },
      lines: [{ who: 'mags', text: 'Times two. The longer you hold a winner, the more it pays. Wait.', seconds: 4 }],
    },
    {
      when: { time: 15.6 },
      only: (d) => Boolean(d.pos.harbour),
      until: { id: 'harbour', do: 'close' },
      lines: [
        {
          who: 'mags',
          text: 'It’s turning. Good news coming, and that’s bad for us. Take the money. Now.',
          seconds: 60,
        },
      ],
    },
    {
      when: { event: 'tell', id: 'candle' },
      lines: [{ who: 'mags', text: 'There’s another twitch. Your turn. I’m having a biscuit.', seconds: 3.5 }],
    },
  ],
};
