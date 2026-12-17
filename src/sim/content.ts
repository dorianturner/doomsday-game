/** The seven stalls, the four deals, and the numbers that make the Pit feel the way it does. */
import type { ClientId, JobKind, Owner, Power, StandId } from './types';

export type { ClientId, Dir, JobKind, Owner, Power, StandId } from './types';

export const TUNING = {
  /** You buy in for this many chips. */
  chips: 5,
  /** The most you can have on one stall, and the most on one the bay has made deeper. */
  cap: 3,
  deep: 5,
  /** The Machine's assistant takes a pile out when it's this far up. */
  assist: 2,
  /** How many stalls are open at the bell, and how many chips you need for each one after that. */
  open: 3,
  opensAt: [8, 10, 12, 15],
  /** A 10% move is this many times 10% of a chip. Whole chips need something to move them. */
  swing: 2.1,
  /** The least warning you ever get, in seconds. Nothing in the pit changes without it. */
  warn: 2.6,
  /** Seconds of people running before anything happens. */
  gather: 2.6,
  /** Seconds a stall sulks for afterwards. */
  dazed: 2,
  /** Seconds between something being on its way and people starting to run. Only Mrs Pellow's cat can tell. */
  coming: 3,
  mobs: 5,
  /** On the early days, seconds between one decision and the next. */
  breather: 1.4,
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
    how: 'The thing in the bay is the tide. When it stands up the water drops, and houses are worth more. Before every move it stops, the gulls land, and it looks where it’s going next.',
    signs: [
      { see: 'It stops and looks up', means: 'It’s about to stand', dir: 1 },
      { see: 'It stops and looks down', means: 'It’s about to sit', dir: -1 },
      { see: 'A big wave on its way in', means: 'A short, sharp drop', dir: -1 },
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
    how: 'Pip holds something up, and a few seconds later he does it. One thing, one jump.',
    signs: [
      { see: 'Calculator, paintbrush or lawyer', means: 'Good for business', dir: 1 },
      { see: 'FREE sign, bucket or watch', means: 'Bad for business', dir: -1 },
      { see: 'The lawyer, over another stall', means: 'He’s suing them. They’ll drop', dir: -1 },
    ],
  },
  {
    id: 'miracle',
    name: 'Barry’s Miracles',
    short: 'Miracles',
    seller: 'Barry, provisional saint',
    home: 'church',
    how: 'Barry tries a miracle. Over his head is which one: the harder it is, the further the price goes. Behind the curtain is whether he’ll manage it.',
    signs: [
      { see: 'A wire and a trapdoor', means: 'He’ll do it', dir: 1 },
      { see: 'He’s still reading the instructions', means: 'He won’t', dir: -1 },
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
    id: 'land',
    name: 'Dry Land',
    short: 'Dry Land',
    seller: 'Edna, mapmaker',
    home: 'bay',
    how: 'He eats the coast a bite at a time, and the price drops with each one. Now and then something disagrees with him, and it all comes back.',
    signs: [
      { see: 'A shadow, and a tongue', means: 'A bite', dir: -1 },
      { see: 'A shadow, and his stomach rumbles', means: 'It’s coming back up', dir: 1 },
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
 * One deal for each power. A deal is a trade: something good, and something small it costs you. It only ever changes what your
 * chips do. How a stall behaves, and how it warns you, is never for sale, and neither is getting your chips back.
 */
export interface Deal {
  name: string;
  good: string;
  catch: string;
}
export const DEALS: Record<Power, Deal> = {
  council: {
    name: 'Rounded up',
    good: 'A chip that’s half full pays out as a whole one.',
    catch: 'A chip that’s half drained counts as lost.',
  },
  church: {
    name: 'Forgiveness',
    good: 'After a loss there, your next win pays 3 extra.',
    catch: 'After a win there, your next win pays 1 less.',
  },
  machine: {
    name: 'Assistant',
    good: 'Takes your pile out for you at 2 up, or 1 down.',
    catch: 'So it never wins more than 2.',
  },
  bay: {
    name: 'Deep',
    good: 'Holds 5 chips, not 3.',
    catch: 'Any losing pile loses 1 more.',
  },
};

/** Barry's repertoire, easiest first: how far the price goes if he manages it, and how far it drops if he doesn't. */
export const MIRACLES = [
  { name: 'Water into wine', up: 0.14, down: 0.14 },
  { name: 'Walking on the sea', up: 0.19, down: 0.18 },
  { name: 'Feeding five thousand', up: 0.25, down: 0.23 },
  { name: 'Waking the dead', up: 0.32, down: 0.29 },
  { name: 'Parting the sea', up: 0.42, down: 0.36 },
];

/** What Pip picks up, and what it does to the price. One thing, one jump, the same every time. */
export const PROPS: { id: string; clue: string; by: number }[] = [
  { id: 'sums', clue: 'A calculator', by: 0.24 },
  { id: 'brush', clue: 'A paintbrush', by: 0.2 },
  { id: 'suit', clue: 'A small boy in a big suit', by: 0.18 },
  { id: 'sign', clue: 'A sign saying FREE', by: -0.22 },
  { id: 'bucket', clue: 'A bucket of seawater', by: -0.19 },
  { id: 'watch', clue: 'His watch. It’s teatime', by: -0.17 },
];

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

/** What each client's mission asks, level by level. `need` is how many times, or how many seconds for the cat. */
export const MISSIONS: Record<ClientId, { kind: JobKind; need: number[]; secs: number[] }> = {
  // One cat that stays put, then one that wanders, then two.
  pellow: { kind: 'cat', need: [15, 25, 30, 35, 40], secs: [99, 22, 20, 16, 13] },
  // How long he looks for.
  hoshino: { kind: 'still', need: [1, 2, 2, 3, 3], secs: [2.5, 3, 4, 4, 5] },
  pip: { kind: 'says', need: [2, 3, 3, 3, 4], secs: [6, 5.5, 4.5, 5, 4.5] },
  // How long it is until the amen.
  crumb: { kind: 'grace', need: [1, 2, 2, 2, 2], secs: [5, 5, 8, 10, 9] },
  thrupp: { kind: 'drill', need: [1, 2, 2, 2, 2], secs: [4.5, 4, 3.5, 3.5, 3] },
  // How often he's right, out of a hundred.
  vane: { kind: 'duel', need: [1, 1, 1, 1], secs: [52, 60, 66, 70] },
};
/** From these levels on: a second cat, Pip's hat, a second pile to pray over, and a charge after the drill. */
export const TWIST: Partial<Record<ClientId, number>> = { pellow: 3, pip: 4, crumb: 5, thrupp: 4 };
