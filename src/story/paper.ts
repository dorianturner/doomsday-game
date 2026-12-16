/** Puts the morning paper together. Most items are useful, funny, or both. Things you caused carry your thumbprint. */
import { RULES, stand, type StandId } from '../sim/content';
import type { DaySetup } from '../sim/types';
import type { Campaign, Story } from './campaign';
import { CLIENTS, type ClientId, type PaperItem } from './clients';

export interface Page {
  headline: PaperItem;
  /** What you did to people yesterday, and to the town last night. */
  yours: Story[];
  /** What somebody else did while you slept. */
  theirs: Story[];
  /** How today's stalls have been changed. One true line each. */
  notices: { id: StandId; name: string; rule: string; by: string }[];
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
const WEATHER = [
  'Damp, rising to the ankle.',
  'Damp, rising to the knee.',
  'Damp, rising to the waist.',
  'Wet, with a chance of indoors.',
  'Wet. Please stop writing to us.',
  'Wet, clearing later, then wet.',
  'Humming, from the north.',
  'Sea, with some land.',
  'Confetti. Then sea.',
  'Sea.',
];
const WANTS: Record<ClientId, string> = {
  pellow: 'Lady, 71, seeks tradesman. Must like eggs.',
  hoshino: 'Busy manager seeks worship. Apply to his assistant, who is tired.',
  pip: 'Investor wanted. Must be at least nine. No mums.',
  crumb: 'Vicar seeks help with Sunday. Discretion essential. Gods need not apply.',
  thrupp: 'Enemy wanted, noon. Own transport. Hats provided.',
  vane: 'Gentleman seeks company. Chair supplied (his).',
};

export function makePage(
  headline: PaperItem,
  clients: ClientId[],
  day: number,
  setup: DaySetup,
  c: Campaign | null,
): Page {
  const at = <T>(list: T[]) => list[(day - 1) % list.length];
  const news = c?.news ?? [];
  return {
    headline,
    yours: news.filter((n) => n.mine).slice(0, 4),
    theirs: news.filter((n) => !n.mine).slice(0, 2),
    notices: setup.board
      .filter((id) => setup.laws[id])
      .map((id) => ({ id, name: stand(id).short, rule: RULES[id][setup.laws[id]!], by: setup.laws[id]! })),
    sale: at(SALES),
    personal: {
      title: 'Personal',
      text: clients.map((id) => WANTS[id]).join(' ') || `${CLIENTS.length} people would like a word with you.`,
    },
    correction: at(CORRECTIONS),
    weather: WEATHER[Math.min(9, day - 1)],
  };
}
