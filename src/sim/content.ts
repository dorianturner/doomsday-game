/** The seven stalls, the laws that can be nailed to them, and the numbers that make the Pit feel the way it does. */
import type { Owner, StandId } from './types';

export type { ClientId, Dir, Owner, Power, StandId } from './types';

export const TUNING = {
  /** A 10% move pays this many times 10% of your bet. */
  leverage: 1.6,
  /** Each chip you put down in one go moves the price this much against you. It settles back over a few seconds. */
  shove: 0.009,
  settle: 2.5,
  /** A day's desk money divided by this is one chip. */
  chips: 10,
  /** Seconds of people running before anything happens. This is your warning. */
  gather: 2.6,
  /** Seconds a stall sulks for afterwards. */
  dazed: 2,
  /** How often a burned crowd runs straight to another stall. */
  chain: 0.45,
  tin: 3,
  keithWrong: 0.7,
};

export interface StandDef {
  id: StandId;
  name: string;
  short: string;
  /** Who is shouting. */
  seller: string;
  /** One line on how it plays. Every stall must play differently, not just look different. */
  trait: string;
  home: Owner;
  ruin: string;
}

export const STANDS: StandDef[] = [
  {
    id: 'harbour',
    name: 'Harbour Homes',
    short: 'Harbour',
    seller: 'Desmond',
    trait: 'Tide out, price up. Tide in, price down',
    home: 'council',
    ruin: 'Someone has opened the sluice',
  },
  {
    id: 'candle',
    name: 'Candle & Robe',
    short: 'Candles',
    seller: 'Brother Wick',
    trait: 'Climbs till it goes out. A ducking flame may be the end',
    home: 'church',
    ruin: 'Church candle blown out. By whom?',
  },
  {
    id: 'lemon',
    name: 'Pip’s Lemonade',
    short: 'Lemonade',
    seller: 'Arthur Pip',
    trait: 'Watch what he picks up',
    home: 'pip',
    ruin: 'Lemonade is ‘mostly sink’, says sink',
  },
  {
    id: 'miracle',
    name: 'Barry’s Miracles',
    short: 'Miracles',
    seller: 'Barry, provisional saint',
    trait: 'Will he manage it? Look backstage',
    home: 'church',
    ruin: 'Saint’s trapdoor nailed shut',
  },
  {
    id: 'lifeboat',
    name: 'Lifeboats Ltd',
    short: 'Lifeboats',
    seller: 'Cap’n Sue',
    trait: 'Climbs as it fills. Sinks if it’s too full',
    home: 'council',
    ruin: 'Someone has pulled the plug out',
  },
  {
    id: 'land',
    name: 'Dry Land',
    short: 'Dry Land',
    seller: 'Edna, mapmaker',
    trait: 'Falls as it’s eaten. Springs up if it disagrees with him',
    home: 'bay',
    ruin: 'Map left out in the rain',
  },
  {
    id: 'machine',
    name: 'The Machine',
    short: 'Machine',
    seller: 'Unit 4',
    trait: 'It draws with its price. Name the picture',
    home: 'machine',
    ruin: 'Machine unplugged by hand. Whose hand?',
  },
];
export const stand = (id: StandId): StandDef => STANDS.find((t) => t.id === id)!;

/**
 * What each law does, in one true line. Printed on the front page and on the stall itself.
 * A law may say how a stall works. It must never say which way the price will go.
 */
export const RULES: Record<StandId, Record<Owner, string>> = {
  harbour: {
    council: 'Tides are half the size, and come twice as often.',
    church: 'One tide in four stops dead for a while, then carries on.',
    machine: 'Pumps. No stray waves and no second thoughts, until a pump fails. One will.',
    bay: 'Tides are half as big again, and half as often.',
    pip: 'Under new management. Pip keeps one chip in ten you win here.',
  },
  candle: {
    council: 'Half-length candles only, for safety.',
    church: 'Extra tall candles. They’re draughty, and may go out with no warning.',
    machine: 'Electric candles. No wax to judge them by, only the flicker.',
    bay: 'Damp candles. More likely to go out, and half of them relight at once.',
    pip: 'Under new management. Pip keeps one chip in ten you win here.',
  },
  lemon: {
    council: 'Licensed. Twice the warning, and everything moves about half as far.',
    church: 'A sin. Only customers can see the price.',
    machine: 'Pip has an assistant. He picks up two things, and only means one.',
    bay: 'Salted. Everything goes nearly twice as far, either way.',
    pip: 'Nobody tells Pip what to do.',
  },
  miracle: {
    council: 'Harness on. Small miracles only.',
    church: 'Barry believes in himself. Only the hardest miracles.',
    machine: 'Special effects. The props come out whether he needs them or not, so they tell you less.',
    bay: 'If he fails, he tries again at once.',
    pip: 'Under new management. Pip keeps one chip in ten you win here.',
  },
  lifeboat: {
    council: 'Boats hold 10, not 20, and fill twice as fast.',
    church: 'Blessed. One boat in four floats however full it is. You can’t tell which.',
    machine: 'Luggage is weighed and labelled honestly. Nothing may go overboard, and people fidget more.',
    bay: 'Something is nibbling seats off as it fills.',
    pip: 'Under new management. Pip keeps one chip in ten you win here.',
  },
  land: {
    council: 'Edna fills in a form between bites. Longer waits, bigger bites.',
    church: 'He says grace first. Longer warnings, and one bite in five he changes his mind.',
    machine: 'The map updates itself. One shadow in four isn’t there, and his stomach is harder to hear.',
    bay: 'Second helpings. Everything is nearly twice the size, both ways.',
    pip: 'Under new management. Pip keeps one chip in ten you win here.',
  },
  machine: {
    council: 'It only paints councillors. They all start with a hat.',
    church: 'It only paints angels, arks and whales.',
    machine: 'It paints half as fast again.',
    bay: 'It only paints what’s at the window. Mostly that’s tentacles.',
    pip: 'Under new management. Pip keeps one chip in ten you win here.',
  },
};

/** Barry's repertoire, easiest first: how often he manages it, and how far the price goes if he does. */
export const MIRACLES = [
  { name: 'Water into wine', chance: 0.8, up: 0.1 },
  { name: 'Walking on the sea', chance: 0.65, up: 0.16 },
  { name: 'Feeding five thousand', chance: 0.5, up: 0.25 },
  { name: 'Waking the dead', chance: 0.38, up: 0.36 },
  { name: 'Parting the sea', chance: 0.25, up: 0.52 },
];

/** What Pip picks up. `usual` is what it normally does to the price, in stages: how far, and over how many seconds. */
export interface Prop {
  id: string;
  clue: string;
  usual: [number, number][];
  odd: [number, number][];
}
export const PROPS: Prop[] = [
  {
    id: 'sign',
    clue: 'A sign saying FREE',
    usual: [
      [-0.16, 3],
      [0.4, 2.6],
    ],
    odd: [
      [-0.16, 3],
      [-0.1, 2.5],
    ],
  },
  {
    id: 'sums',
    clue: 'A calculator',
    usual: [
      [0.22, 3],
      [-0.27, 3.2],
    ],
    odd: [[-0.17, 3]],
  },
  {
    id: 'bucket',
    clue: 'A bucket of seawater',
    usual: [
      [0.17, 4.6],
      [-0.28, 1.4],
    ],
    odd: [
      [0.14, 4],
      [0.16, 2],
    ],
  },
  { id: 'watch', clue: 'His watch. It’s teatime', usual: [[-0.19, 3]], odd: [[0.2, 3]] },
  { id: 'suit', clue: 'A small boy in a big suit', usual: [[0.17, 3.4]], odd: [[-0.2, 2.4]] },
  { id: 'brush', clue: 'A paintbrush', usual: [[0.24, 3.6]], odd: [[-0.26, 2.6]] },
];

/** The Machine's pictures, one step up or down for each line it draws. Several start alike, on purpose. */
export interface Picture {
  id: string;
  name: string;
  lines: number[];
  set?: 'council' | 'church' | 'bay';
  also?: 'church';
}
export const PICTURES: Picture[] = [
  { id: 'cat', name: 'A cat', lines: [2, -1, 1, -3, 0, 0, 0, 3] },
  { id: 'castle', name: 'A castle', lines: [2, -2, 2, -2, 2, -2, 2, -3] },
  { id: 'rocket', name: 'A rocket', lines: [2, -1, 1, 2, 2, 1, 0, -8] },
  { id: 'stairs', name: 'Some stairs', lines: [1, 0, 1, 0, 1, 0, 1, -5] },
  { id: 'cliff', name: 'A cliff', lines: [1, 0, 1, 0, 0, -4, -1, 0] },
  { id: 'whale', name: 'A whale', lines: [1, 1, 1, 0, -1, -2, -1, 2], also: 'church' },
  { id: 'mountain', name: 'A mountain', lines: [1, 1, 2, -1, -1, -2, -1, 0] },
  { id: 'bath', name: 'A bath', lines: [-2, -1, 0, 0, 0, 1, 2, 0] },
  { id: 'kettle', name: 'Mags’s kettle', lines: [-2, -1, 2, 0, 0, 2, -2, 1] },
  { id: 'fish', name: 'A fish', lines: [-1, -1, 2, 2, -1, -2, 1, 0] },
  { id: 'dray', name: 'Councillor Dray', lines: [0, 3, 0, -3, -2, 0, 1, 1], set: 'council' },
  { id: 'tall', name: 'A councillor on a box', lines: [0, 3, 0, -3, 2, 0, 1, -3], set: 'council' },
  { id: 'wet', name: 'A councillor in the sea', lines: [0, 3, 0, 1, -3, -2, -1, 2], set: 'council' },
  { id: 'angel', name: 'An angel', lines: [1, 1, -1, 2, -1, -2, -1, 0], set: 'church' },
  { id: 'ark', name: 'An ark', lines: [-1, 0, 2, 1, -1, 0, -3, 0], set: 'church' },
  { id: 'dove', name: 'A dove', lines: [-1, 0, 2, -2, 2, -1, -2, 0], set: 'church' },
  { id: 'arm', name: 'A tentacle', lines: [1, -2, 3, -4, 4, -3, 2, -1], set: 'bay' },
  { id: 'wave', name: 'A tentacle, waving', lines: [1, -2, 3, 1, -2, -3, 2, 0], set: 'bay' },
  { id: 'knock', name: 'A tentacle, knocking', lines: [1, -2, -1, 3, -1, 3, -3, 0], set: 'bay' },
];

/** What people bring aboard, by how heavy it is. The first of each pair is lighter than the second. */
export const LUGGAGE: Record<'s' | 'm' | 'b', [string, number][]> = {
  s: [
    ['A child with a balloon', 1],
    ['A clerk and his hat', 2],
  ],
  m: [
    ['A lady and a trunk', 3],
    ['A grandfather clock', 4],
  ],
  b: [
    ['The mayor, eleven oars', 5],
    ['A piano', 7],
  ],
};
/** What the same luggage looks like from across the room. */
export const LOOKS: Record<'s' | 'm' | 'b', string> = {
  s: 'Somebody small',
  m: 'Somebody with a trunk',
  b: 'Somebody with a piano-shaped box',
};

export const PLACES = [
  'Kent',
  'Little Tidmouth',
  'Upper Sock',
  'Norfolk',
  'Nether Grimble',
  'Dunmore Road',
  'Much Wading',
  'The Wash',
  'Bogham',
  'St Odo’s Elbow',
  'Cold Trousers',
  'Slough',
];

export const SABOTAGE = {
  warn: 10,
  warnFurious: 6,
  man: 12,
  dark: 10,
  stare: 3,
};
