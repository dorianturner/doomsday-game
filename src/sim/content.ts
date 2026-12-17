/** The seven stalls, the eleven deals, and the numbers that make the Pit feel the way it does. */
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
    how: 'A whole tide pays two chips. When it stands up the water drops, and houses are worth more. Before every move it stops, the gulls land, and it looks where it’s going next.',
    signs: [
      { see: 'It stops and looks up', means: 'It’s about to stand', dir: 1 },
      { see: 'It stops and looks down', means: 'It’s about to sit', dir: -1 },
    ],
  },
  {
    id: 'candle',
    name: 'Candle & Robe',
    short: 'Candles',
    seller: 'Brother Wick',
    home: 'church',
    how: 'A lit candle climbs, and climbs faster near the end. Get in early, and get out before it dies. Once it’s out, the price slides until somebody finds a match.',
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
    how: 'Pip holds something up, and a few seconds later he does it. Two chips either way.',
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
    how: 'The crowd sets the price first. When Barry raises his arms, look backstage. From wine to parting the sea, the bigger the miracle, the bigger the jump.',
    signs: [
      { see: 'Hands raised', means: 'The build-up goes up', dir: 1 },
      { see: 'Arms folded', means: 'The build-up goes down', dir: -1 },
      { see: 'A wire and a trapdoor', means: 'The reveal goes up', dir: 1 },
      { see: 'The instructions', means: 'The reveal goes down', dir: -1 },
    ],
  },
  {
    id: 'lifeboat',
    name: 'Lifeboats Ltd',
    short: 'Lifeboats',
    seller: 'Cap’n Sue',
    home: 'council',
    how: 'The price climbs as the boat fills. The tag on the steps says how many are getting on next. Count the empty seats.',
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
    how: 'Incoming trains put the price up. Outgoing trains put it down. Both tracks show the trains already on their way: the one nearest its signal goes first.',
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
    how: 'It draws a picture, and the line is its own price. The pencil waits where the line is going next. Guess the picture, and you’ll know the line after that.',
    signs: [
      { see: 'The pencil waits higher up', means: 'Up next', dir: 1 },
      { see: 'The pencil waits lower down', means: 'Down next', dir: -1 },
      { see: 'Its hand shakes', means: 'It’s going to scribble the lot out', dir: 0 },
    ],
  },
];
export const stand = (id: StandId): StandDef => STANDS.find((t) => t.id === id)!;

/**
 * What you can sign. A deal is a trade: something good, and something smaller it costs you. It only ever changes what your chips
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

/** Barry's repertoire, easiest first: how far the price goes if he manages it, and how far it drops if he doesn't. */
export const MIRACLES = [
  { name: 'Water into wine', chips: 1 },
  { name: 'Walking on the sea', chips: 2 },
  { name: 'Feeding five thousand', chips: 3 },
  { name: 'Waking the dead', chips: 4 },
  { name: 'Parting the sea', chips: 5 },
];

/** Trains pass the station signal at this interval. Their entire order is visible from the start. */
export const RAIL_GAP = 3.8;
export const RAIL_RUNS = ['++--', '+-++', '--++', '-+--', '+--+', '-++-'];

/** Barry's performance has a gradual build-up and a still, fully warned reveal. */
export const MIRACLE_BUILD = 5;

/** What Pip picks up, and what it does to the price. One thing, one jump, the same every time, and worth two chips. */
export const PROPS: { id: string; clue: string; by: number; often: number }[] = [
  { id: 'brush', clue: 'A paintbrush', by: 2, often: 1 },
  { id: 'suit', clue: 'A lawyer', by: 2, often: 1 },
  // Half the time, or anybody could make a living by always buying.
  { id: 'sign', clue: 'A sign saying FREE', by: -2, often: 2 },
];
/** What the lawyer does to whoever he's pointing at. */
export const SUED = -2;

/** The Machine's pictures, one step up or down for each line it draws. Several start alike, on purpose. */
export interface Picture {
  id: string;
  name: string;
  lines: number[];
}
export const PICTURES: Picture[] = [
  { id: 'cat', name: 'A cat', lines: [2, -1, 1, -3, 0, 0, 3] },
  { id: 'castle', name: 'A castle', lines: [2, -2, 2, -2, 2, -2] },
  { id: 'rocket', name: 'A rocket', lines: [2, 2, 1, 1, -3, -3] },
  { id: 'stairs', name: 'Some stairs', lines: [1, 0, 2, 0, 2, -4] },
  { id: 'cliff', name: 'A cliff', lines: [1, 0, 1, 0, -4, -1] },
  { id: 'whale', name: 'A whale', lines: [1, 2, 1, -1, -2, 2] },
  { id: 'mountain', name: 'A mountain', lines: [1, 2, 2, -2, -2, -2] },
  { id: 'bath', name: 'A bath', lines: [-2, -2, 0, 0, 2, 2] },
  { id: 'kettle', name: 'Mags’s kettle', lines: [-2, 2, 0, 2, -2, 1] },
  { id: 'fish', name: 'A fish', lines: [-1, 2, 2, -2, -2, 2] },
  { id: 'hat', name: 'A councillor', lines: [0, 3, 0, -3, 0, 1] },
  { id: 'arm', name: 'A tentacle', lines: [1, -2, 3, -3, 2, -1] },
];

/** Two to seven stalls. Each extra promise signed that morning adds the same
 * premium as one instalment. The two holds match actual wins instead. */
export const instalment = (stalls: number) => Math.ceil(stalls / 3);
export const FEES: Record<ClientId, number[]> = {
  pellow: [4, 6, 10, 15, 20, 25],
  hoshino: [5, 8, 13, 19, 26, 35],
  pip: [2, 3, 4, 6, 8, 10],
  crumb: [3, 5, 8, 12, 16, 20],
  thrupp: [4, 6, 10, 15, 20, 25],
  vane: [3, 4, 6, 9, 12, 15],
};
/**
 * What each client's mission asks. It's one thing, and it's the same one every time they come: a mission on day ten is the one you
 * learned on day two. `need` is how many times, or how many seconds for the cat. `tries` is how many chances you get.
 */
export const MISSIONS: Record<ClientId, { kind: JobKind; need: number; tries: number; secs: number }> = {
  // How long the cat sits still for.
  pellow: { kind: 'cat', need: 20, tries: 0, secs: 22 },
  // How long he looks for.
  hoshino: { kind: 'still', need: 2, tries: 2, secs: 3 },
  // How long he points for.
  pip: { kind: 'says', need: 2, tries: 3, secs: 6 },
  // How long it is until the amen.
  crumb: { kind: 'grace', need: 2, tries: 2, secs: 6 },
  thrupp: { kind: 'drill', need: 2, tries: 2, secs: 5 },
  // How long his hat takes to get there.
  vane: { kind: 'race', need: 3, tries: 5, secs: TUNING.warn },
};
