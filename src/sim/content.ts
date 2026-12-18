/** The stalls, the deals, and the numbers that make the Pit feel the way it does. */
import type { ClientId, DealId, JobKind, Owner, Power, StandId } from './types';

export type { ClientId, DealId, Dir, JobKind, Owner, Power, StandId } from './types';

export const TUNING = {
  /** You buy in for this many chips. */
  chips: 5,
  /** The least warning you ever get, in seconds. Nothing in the pit changes without it. */
  warn: 2.6,
  /** Seconds of people running before anything happens. */
  gather: 2.6,
  /** Seconds a stall sulks for afterwards. */
  dazed: 2,
  /** Seconds between something being on its way and people starting to run. Only Mrs Pellow's cat can tell. */
  coming: 3,
};

export interface StandDef {
  id: StandId;
  name: string;
  short: string;
  /** Who is shouting. */
  seller: string;
  home: Owner;
  /** How it works, on the card you get the first time you see it. Every word is true. */
  how: string;
  /** What to look for, and what it means. */
  signs: { see: string; means: string; dir: 1 | -1 | 0 }[];
}

export const STANDS: StandDef[] = [
  {
    id: 'harbour',
    name: 'Harbour Homes',
    short: 'Harbour',
    seller: 'Desmond',
    home: 'council',
    how: 'Eyes first. Switch at the full ring.',
    signs: [
      { see: 'Eyes up', means: 'Water drains. Buy', dir: 1 },
      { see: 'Eyes down', means: 'Houses flood. Short', dir: -1 },
      { see: 'Up arrow', means: 'Buy for the last gulp', dir: 1 },
      { see: 'Down arrow', means: 'Short for the sneeze', dir: -1 },
    ],
  },
  {
    id: 'candle',
    name: 'Candle & Robe',
    short: 'Candles',
    seller: 'Brother Wick',
    home: 'church',
    how: 'Lean? Buy. Smoke? Short.',
    signs: [
      { see: 'The flame leans', means: 'Only a draught. It’ll come back stronger', dir: 1 },
      { see: 'The flame sinks and smokes', means: 'It’s going out', dir: -1 },
      { see: 'It’s out, and a match comes up', means: 'It’s about to be lit again', dir: 1 },
    ],
  },
  {
    id: 'lemon',
    name: 'Pip’s Lemonade',
    short: 'Lemonade',
    seller: 'Arthur Pip',
    home: 'pip',
    how: 'Brush or lawyer up. FREE down.',
    signs: [
      { see: 'A paintbrush', means: 'A lick of paint. Up', dir: 1 },
      { see: 'A lawyer', means: 'Up, and whoever he’s pointing at goes down', dir: 1 },
      { see: 'A FREE sign', means: 'Down', dir: -1 },
    ],
  },
  {
    id: 'miracle',
    name: 'Barry’s Miracles',
    short: 'Miracles',
    seller: 'Barry, provisional saint',
    home: 'church',
    how: 'More doves than promised? Buy.',
    signs: [
      { see: 'Promised one, produced two', means: 'A miracle', dir: 1 },
      { see: 'Promised three, produced two', means: 'A refund', dir: -1 },
      { see: 'Promised two, produced three', means: 'He’s done it again', dir: 1 },
      { see: 'Promised two, produced one', means: 'Check his sleeves', dir: -1 },
    ],
  },
  {
    id: 'lifeboat',
    name: 'Lifeboats Ltd',
    short: 'Lifeboats',
    seller: 'Cap’n Sue',
    home: 'council',
    how: 'They fit? Buy. Standing or overloaded? Short.',
    signs: [
      { see: 'The tag is the same as the empty seats', means: 'Full. She sails', dir: 1 },
      { see: 'The tag is more than the empty seats', means: 'She’ll sink', dir: -1 },
      { see: 'Somebody stands up', means: 'She’ll sink', dir: -1 },
    ],
  },
  {
    // Keep the old id so existing saves and faction deals still refer to this slot.
    id: 'land',
    name: 'Grimble Rail',
    short: 'Railway',
    seller: 'Edna, stationmaster',
    home: 'bay',
    how: 'Arriving? Buy. Leaving? Short.',
    signs: [
      { see: 'Train approaching on the arrival track', means: 'Up', dir: 1 },
      { see: 'Train approaching on the departure track', means: 'Down', dir: -1 },
    ],
  },
  {
    id: 'machine',
    name: 'The Machine',
    short: 'Machine',
    seller: 'Unit 4',
    home: 'machine',
    how: 'Follow the arrow on the print.',
    signs: [
      { see: 'Upright print', means: 'Go the same way', dir: 0 },
      { see: 'Upside down', means: 'Go the other way', dir: 0 },
    ],
  },
  {
    id: 'auction',
    name: 'Grimble Auctions',
    short: 'Auctions',
    seller: 'The auctioneer',
    home: 'council',
    how: 'Hammer up? Follow the final paddle.',
    signs: [
      { see: 'Up paddle', means: 'Buy before the hammer falls', dir: 1 },
      { see: 'Down paddle', means: 'Short before the hammer falls', dir: -1 },
    ],
  },
];
export const stand = (id: StandId): StandDef => STANDS.find((t) => t.id === id)!;

/**
 * Fixed terms from older saves. A deal is a trade: something good, and something smaller it costs you. It only ever changes what your chips
 * do. How a stall behaves, and how it warns you, is never for sale, and neither is getting in or out. How each works is in
 * `post()` in shared.ts.
 */
export interface Deal {
  by: Power;
  name: string;
  good: string;
  catch: string;
}
export const DEALS: Record<DealId, Deal> = {
  rounded: {
    by: 'council',
    name: 'Rounded up',
    good: 'Wins here pay half as much again.',
    catch: 'Losses here cost a quarter as much again.',
  },
  expenses: {
    by: 'council',
    name: 'Expenses',
    good: 'Your first losing move here each day is covered.',
    catch: 'Later losing moves cost 1 extra.',
  },
  matched: {
    by: 'council',
    name: 'Matched funding',
    good: 'Wins here pay half as much again. Losses stay the same.',
    catch: 'They send a bill for 2 chips at the bell.',
  },
  forgive: {
    by: 'church',
    name: 'Forgiveness',
    good: 'After a losing move here, your next winning move here pays 3 extra.',
    catch: 'After a win here, the next win here pays 1 less.',
  },
  blessing: {
    by: 'church',
    name: 'Blessing',
    good: 'After a winning move here, your next winning move anywhere pays 1 extra.',
    catch: 'After a losing move here, your next winning move anywhere pays 1 less.',
  },
  penance: {
    by: 'church',
    name: 'Penance',
    good: 'Every chip you lose here is saved. Your next winning move here pays them back.',
    catch: 'Any still saved at the bell are gone for good.',
  },
  multi: {
    by: 'machine',
    name: 'Multitasking',
    good: 'A winning move here pays 1 extra per other exposed stall, up to 3.',
    catch: 'On its own, a winning move here pays 1 less.',
  },
  tidy: {
    by: 'machine',
    name: 'Nothing wasted',
    good: 'Up to 2 chips of each losing move here are covered.',
    catch: 'Each winning move here pays 1 less.',
  },
  deep: {
    by: 'bay',
    name: 'Deep',
    good: 'Wins here pay double, up to 4 extra per move.',
    catch: 'Losses here cost half as much again.',
  },
  hungry: {
    by: 'bay',
    name: 'Hungry',
    good: 'Each win here after the first pays 1 more, up to 3 extra.',
    catch: 'A losing move takes back every extra from that run, and 1 more.',
  },
  tide: {
    by: 'bay',
    name: 'High tide',
    good: 'Winning moves here in the last 40 seconds pay 2 extra.',
    catch: 'Before that, each losing move here costs 1 extra.',
  },
};
export const dealsOf = (p: Power): DealId[] => (Object.keys(DEALS) as DealId[]).filter((k) => DEALS[k].by === p);
/** Seconds before the bell that the tide comes in. */
export const HIGH_TIDE = 40;

/** Trains pass the station signal at this interval. Their entire order is visible from the start. */
export const RAIL_GAP = 3.8;
export const RAIL_RUNS = ['++--', '+-++', '--++', '-+--', '+--+', '-++-'];

/** Barry raises the curtain before the single settlement. */
export const MIRACLE_BUILD = 2;

/** What Pip picks up, and what it does to the price. One thing, one jump, the same every time, and worth two chips. */
export const PROPS: { id: string; clue: string; by: number; often: number }[] = [
  { id: 'brush', clue: 'A paintbrush', by: 2, often: 1 },
  { id: 'suit', clue: 'A lawyer', by: 2, often: 1 },
  // Half the time, or anybody could make a living by always buying.
  { id: 'sign', clue: 'A sign saying FREE', by: -2, often: 2 },
];
/** What the lawyer does to whoever he's pointing at. */
export const SUED = -2;

/** Two to eight stalls. Each extra promise signed that morning adds the same
 * premium as one instalment. The eye matches profitable chips during its watch. */
export const instalment = (stalls: number) => Math.ceil(stalls / 3);
export const FEES: Record<ClientId, number[]> = {
  pellow: [4, 6, 10, 15, 24, 40, 46],
  hoshino: [5, 8, 13, 19, 26, 35, 40],
  pip: [2, 3, 4, 6, 10, 16, 19],
  crumb: [3, 5, 8, 12, 16, 20, 24],
  thrupp: [4, 6, 10, 15, 20, 25, 29],
  vane: [3, 4, 6, 9, 13, 20, 24],
};
/**
 * What each client's mission asks. It's one thing, and it's the same one every time they come: a mission on day ten is the one you
 * learned on day two. `need` is how many times, or how many seconds for the cat. `tries` is how many chances you get.
 */
const DONATIONS = [1, 2, 3, 5, 8, 13];
export const plateValue = (seconds: number) => DONATIONS[Math.min(DONATIONS.length - 1, Math.floor(seconds + 1e-8))];
export const MISSIONS: Record<ClientId, { kind: JobKind; need: number; tries: number; secs: number }> = {
  // How long the cat sits still for.
  pellow: { kind: 'cat', need: 20, tries: 0, secs: 22 },
  // How long he looks for.
  hoshino: { kind: 'still', need: 1, tries: 2, secs: 3 },
  // How long he points for.
  pip: { kind: 'says', need: 2, tries: 3, secs: TUNING.warn },
  // Time before the Bishop turns round.
  crumb: { kind: 'grace', need: 2, tries: 3, secs: 6 },
  thrupp: { kind: 'drill', need: 1, tries: 2, secs: 5 },
  // How long his hat takes to get there.
  vane: { kind: 'race', need: 3, tries: 5, secs: 1.2 },
};

/** These apply to the whole desk. A move counts once, when the first whole chip posts. */
export const CONTRACTS = {
  grant: ['council', 'Matched funding', 'Every third win pays twice.', 'First win −1.'],
  claim: ['council', 'Travel expenses', 'Win at 5 different stalls. +18. Repeat.', 'Bell −2.'],
  carbon: [
    'council',
    'Duplicate application',
    'Back-to-back wins at different stalls in 2s? Copy the smaller.',
    'Copy costs 1.',
  ],
  holiday: ['council', 'Public holiday', 'Double each stall’s first win.', 'Bell −3.'],
  revival: ['church', 'Resurrection', 'Next win refunds twice your last loss. Max 12.', 'End on a loss? −1.'],
  tithe: ['church', 'The tithe', 'Every fifth donation pays 15.', 'Wins of 2+ donate 1.'],
  bread: ['church', 'Bread & fishes', 'Win 1, get 5 extra.', 'Bigger win? −1.'],
  prayer: ['church', 'Answer to a prayer', 'Smallest win ×10 at the bell.', 'Bell −3.'],
  line: ['machine', 'Assembly line', 'Switch stalls between wins. +1, +2 … +5.', 'Repeat or lose to reset.'],
  print: ['machine', 'Carbon copy', 'Machine wins copy the last result.', 'Even a loss.'],
  clock: ['machine', 'Overclock', '3 wins in 3s? Repeat all 3. Reset.', 'Bell −3.'],
  battery: ['machine', 'Recycling', 'Lose 6 chips. Next win +14. Reset.', 'Bell −1.'],
  appetite: ['bay', 'Hungry', 'Win streak +1, +2 … +5.', 'Lose? Reset and pay 1.'],
  abyss: ['bay', 'The deep', 'Win both ways in one show. +12.', 'Bell −3.'],
  flood: ['bay', 'High water', 'Last 40s. +4 per win.', 'Earlier losses cost 1 extra.'],
  again: ['bay', 'One more', 'Winning Short +4.', 'Losing Short −1 extra.'],
} as const satisfies Record<string, readonly [Power, string, string, string]>;
export type Contract = keyof typeof CONTRACTS;
export const CONTRACT_IDS = Object.keys(CONTRACTS) as Contract[];
export const BAY_TERMS = 'Take or Double. Risk only the bonus on the next move. Take above 128. Bell banks the rest.';

/** Small worked examples, ending with the additional payout for one copy. */
export const EXAMPLE: Record<Contract, (string | number)[]> = {
  grant: [2, 1, 3, 3],
  claim: ['5 stalls', 18],
  carbon: [4, 3, 2],
  holiday: ['1st', 3, 3],
  revival: [-3, 1, 6],
  tithe: ['5th', 15],
  bread: [1, 5],
  prayer: ['Min', 2, 20],
  line: ['A', 'B', 'C', 2],
  print: [4, 'machine', 4],
  clock: [2, 1, 3, 6],
  battery: [-6, 2, 14],
  appetite: [1, 2, 3, 3],
  abyss: ['Buy', 'Short', 12],
  flood: ['40s', 1, 4],
  again: ['Short', 4],
};
