/** Puts the morning paper together. Most items are useful, funny, or both. Things you caused carry your thumbprint. */
import { CLIENTS, type ClientId } from './clients';
import type { Campaign } from './campaign';
import type { PaperItem } from './factions';

export interface Page {
  headline: PaperItem;
  yours: PaperItem[];
  sale: PaperItem & { price: string; picture: 'boat' | 'hand' | 'kettle' | 'hat' | 'egg' };
  personal: PaperItem;
  correction: PaperItem;
  weather: string;
}

const SALES: Page['sale'][] = [
  { title: 'Lifeboat', text: 'One careful owner. Owner not included.', price: '£40', picture: 'boat' },
  {
    title: 'The Good Hand',
    text: 'Firm grip. Waves by itself, which is normal. Left only.',
    price: '£299',
    picture: 'hand',
  },
  {
    title: 'Kettle',
    text: 'Boils. Screams. Knows your middle name. Must collect.',
    price: '£15 or near',
    picture: 'kettle',
  },
  {
    title: 'War hats, 4,000',
    text: 'Never worn. War fell through. Suit children or a smaller war.',
    price: '£1 each',
    picture: 'hat',
  },
  {
    title: 'Large egg',
    text: 'Warm. Has been ticking. We would like it gone by Friday.',
    price: 'We’ll pay you',
    picture: 'egg',
  },
];
const CORRECTIONS: PaperItem[] = [
  {
    title: 'Correction',
    text: 'Yesterday we said Mr Tibbs had been eaten. He has asked us to clarify that he was only chewed.',
  },
  {
    title: 'Correction',
    text: 'A recipe on page six called for ‘a little thyme’. This should have read ‘time’. We are sorry about your dinner, and 1840.',
  },
  {
    title: 'Correction',
    text: 'We described the bridge as ‘closed’. It is ‘gone’. Drivers have asked us to be more careful.',
  },
  { title: 'Correction', text: 'The horoscope for Pisces said ‘travel by water’. This was a warning.' },
  {
    title: 'Correction',
    text: 'We printed a photograph of the mayor. It was a goose. The goose has accepted our apology.',
  },
];
const WEATHER: [number, string][] = [
  [8, 'Dry, for once. Suspicious.'],
  [7, 'Damp, rising to the ankle.'],
  [6, 'Damp, rising to the waist.'],
  [5, 'Wet, with a chance of indoors.'],
  [0, 'Sea.'],
];
const WANTS: Record<ClientId, string> = {
  pellow: 'Lady, 71, seeks sea. Must come to her.',
  hoshino: 'Busy manager seeks worship. Apply to his assistant, who is tired.',
  pip: 'Investor wanted. Must be at least nine. No mums.',
  crumb: 'Vicar seeks smaller Sunday. Discretion essential. Two gods need not apply.',
  thrupp: 'Enemy wanted, noon. Own transport. Hats provided.',
  vane: 'Gentleman seeks loser for light humiliation. Chair supplied (his).',
};

export function makePage(
  headline: PaperItem,
  clients: ClientId[],
  day: number,
  need: number[],
  c: Campaign | null,
): Page {
  const at = <T>(list: T[]) => list[(day - 1) % list.length];
  return {
    headline,
    yours: (c?.news ?? []).slice(-4).reverse(),
    sale: at(SALES),
    personal: {
      title: 'Personal',
      text: clients.map((id) => WANTS[id]).join(' ') || `${CLIENTS.length} people would like a word with you.`,
    },
    correction: at(CORRECTIONS),
    weather: WEATHER.find(([n]) => Math.min(...need) >= n)![1],
  };
}
