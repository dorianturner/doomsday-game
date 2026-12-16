/** The shapes shared by the rules. Everything here is plain JSON, so a day can be saved, replayed and tested. */
import type { HasRng } from './rng';

export type StandId = 'harbour' | 'candle' | 'lemon' | 'miracle' | 'lifeboat' | 'land' | 'machine';
/** The four powers who fight over the stalls. Pip is the fifth, but he never rings. */
export type Power = 'council' | 'church' | 'machine' | 'bay';
export type Owner = Power | 'pip';
export type ClientId = 'pellow' | 'hoshino' | 'pip' | 'crumb' | 'thrupp' | 'vane';
export type Dir = 1 | -1;

/**
 * calm: nothing doing. gather: the crowd is running and the clue is out. live: the price is going somewhere.
 * dark: a candle has gone out and nobody has found a match. dazed: it's over, and everyone has been paid.
 */
export type StallPhase = 'calm' | 'gather' | 'live' | 'dark' | 'dazed';

export interface Stand {
  id: StandId;
  phase: StallPhase;
  since: number;
  price: number;
  /** Price when this round began. */
  from: number;
  chart: number[];
  /** Mobs standing here, 0 to 3. There are only ever three in the building. */
  mobs: number;
  /** When a ruined or shelled stall goes. */
  doom: number | null;
  /** Nobody can trade here until this time. */
  shut: number;
  shutBy: 'man' | 'paint' | null;
  /** A price on its way somewhere. */
  glide: { a: number; b: number; at: number; len: number } | null;
  /** Whatever this kind of stall needs to remember. */
  n: Record<string, number>;
  s: Record<string, string>;
  rounds: number;
}

/** A pile on a stall. Each chip remembers the price it went down at. */
export interface Position {
  at: number[];
  dir: Dir;
}

export type JobKind =
  /** Win, or lose, this many chips in one go. */
  | 'win'
  | 'lose'
  /** Have this many on it when it goes. */
  | 'hold'
  /** Don't touch it. With a `dir`, don't bet that way. */
  | 'avoid'
  /** Keep this many on it, for this long in all. */
  | 'park'
  /** Cash out of a boat with this many seats left, or fewer. */
  | 'room'
  /** Have this many chips at the bell. */
  | 'finish';
export interface Job {
  client: ClientId;
  kind: JobKind;
  target?: StandId;
  dir?: Dir;
  /** Chips or seats. */
  goal: number;
  /** Seconds, for `park`. */
  secs?: number;
  /** In chips. Paid the moment it's done, and taken the moment it can't be. */
  pays: number;
  costs: number;
  status: 'open' | 'kept' | 'broken';
  have: number;
}

/** Something arranged before the bell. Clients, hints and the tutorial all use these. */
export interface Plan {
  id: StandId;
  at: number;
  n?: Record<string, number>;
  s?: Record<string, string>;
  mobs?: number;
  tag?: string;
}

export interface Sabotage {
  who: ClientId;
  furious: boolean;
  at: number;
  warn: number;
  stage: 'waiting' | 'warning' | 'on' | 'over';
  until: number;
  target: StandId | null;
}

/** Everything that can differ from one day to the next. The story hands one of these in, so a new day is data and not code. */
export interface DaySetup {
  seconds: number;
  /** What you buy in for. */
  chips: number;
  /** In the order they open. The first three are open at the bell. */
  board: StandId[];
  laws: Partial<Record<StandId, Owner>>;
  plans: Plan[];
  /** false means only the planned things happen. */
  wild: boolean;
  /** Seconds nothing starts for at the beginning, because of a parade. */
  parade: number;
  jobs: Job[];
  sabotage: { who: ClientId; furious: boolean }[];
  keith: boolean;
  /** How far the tide goes, as a share of the price. */
  tide: number;
  /** How far Harbour sinks over the day, as a share of the price. */
  sink: number;
  /** Props Pip has learned to use. */
  props: string[];
  /** Nothing nasty happens by chance before this time. The tutorial uses it. */
  safe: number;
  /** How many stalls may want a decision from you at the same moment. */
  asks: number;
}

export type Why = 'you' | 'burst' | 'end' | 'good' | 'bell' | 'left' | 'turned' | 'painted';
export type DayEvent =
  | { type: 'start'; id: StandId; mobs: number; tag?: string }
  | { type: 'go'; id: StandId }
  | { type: 'beat'; id: StandId; what: string; dir: Dir | 0 }
  | { type: 'settle'; id: StandId; why: Why; change: number }
  /** A chip went down. */
  | { type: 'put'; id: StandId; dir: Dir; n: number }
  /** A pile came back: `put` chips went in, and `got` came out. */
  | { type: 'took'; id: StandId; dir: Dir; put: number; got: number; why: Why }
  /** Your pile got big enough for another stall to open. */
  | { type: 'opens'; id: StandId }
  | { type: 'warning' | 'sabotage' | 'sabotageOver'; s: Sabotage }
  | { type: 'keith'; id: StandId; dir: Dir }
  | { type: 'job'; job: Job }
  | { type: 'lull' | 'bail' | 'vaneFooled' | 'bell' };

export interface Day {
  setup: DaySetup;
  rng: number;
  /** Keith has his own luck, so watching him never changes anyone else's. */
  kr: HasRng;
  phase: 'morning' | 'market' | 'done';
  t: number;
  /** Chips in your hand. Always whole. */
  hand: number;
  board: StandId[];
  /** How many of the board are open. They never shut again. */
  opened: number;
  stands: Record<string, Stand>;
  pos: Record<string, Position>;
  plans: Plan[];
  quietUntil: number;
  /** On the early days, a moment to breathe after each decision. */
  breather: number;
  rests: [number, number][];
  resting: boolean;
  lastRun: StandId | null;
  sabotage: Sabotage[];
  darkUntil: number;
  stareUntil: number;
  keith: { id: StandId; dir: Dir; until: number } | null;
  jobs: Job[];
  bursts: number;
  shorted: Record<string, number>;
  bought: Record<string, number>;
  net: Record<string, number>;
  /** How many piles you've taken back, how many of them won, and the best one. */
  calls: { n: number; won: number; best: { id: StandId; gain: number } | null };
  /** Mags has already found you some more. */
  bailed: boolean;
  wealth: number[];
  events: DayEvent[];
}

export type Command =
  | { type: 'ring' }
  /** One chip. Buys if you have nothing there, or adds to what you have. */
  | { type: 'buy' | 'short'; id: StandId }
  /** Takes the whole pile back. */
  | { type: 'cash'; id: StandId }
  /** Gives the man from room six a chip. */
  | { type: 'feed'; id: StandId };
