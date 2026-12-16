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

export interface Position {
  stake: number;
  units: number;
  entry: number;
  dir: Dir;
}

export type JobKind =
  'profit' | 'lose' | 'sellAt' | 'room' | 'hold' | 'ruin' | 'leave' | 'avoid' | 'only' | 'richer' | 'park' | 'bursts';
export interface Job {
  client: ClientId;
  kind: JobKind;
  target?: StandId;
  dir?: Dir;
  /** Chips, pence, seats or a count, depending on the kind. */
  goal: number;
  /** Seconds, for `park`, or the time after which `leave` no longer matters. */
  secs?: number;
  /** In pounds. Part of the reward is paid on signing. */
  reward: number;
  advance: number;
  forfeit: number;
  title: string;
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
  /** Money on the desk this morning, and what one chip is worth all day. */
  cash: number;
  chip: number;
  board: StandId[];
  laws: Partial<Record<StandId, Owner>>;
  plans: Plan[];
  /** false means only the planned things happen. */
  wild: boolean;
  /** Seconds nothing starts for at the beginning, because of a parade. */
  parade: number;
  ruins: number;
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
}

export type Why = 'you' | 'burst' | 'end' | 'good' | 'bell' | 'wiped' | 'left' | 'turned' | 'painted';
export type DayEvent =
  | { type: 'start'; id: StandId; mobs: number; tag?: string }
  | { type: 'go'; id: StandId }
  | { type: 'beat'; id: StandId; what: string; dir: Dir | 0 }
  | { type: 'settle'; id: StandId; why: Why; change: number }
  | { type: 'opened'; id: StandId; dir: Dir; chips: number; added: boolean }
  | { type: 'closed'; id: StandId; dir: Dir; gain: number; chips: number; why: Why; part: boolean }
  | { type: 'ruin'; id: StandId }
  | { type: 'warning' | 'sabotage' | 'sabotageOver'; s: Sabotage }
  | { type: 'keith'; id: StandId; dir: Dir }
  | { type: 'job'; job: Job }
  | { type: 'lull' | 'tin' | 'vaneFooled' | 'bell' };

export interface Day {
  setup: DaySetup;
  rng: number;
  /** Keith has his own luck, so watching him never changes anyone else's. */
  kr: HasRng;
  phase: 'morning' | 'market' | 'done';
  t: number;
  cash: number;
  board: StandId[];
  stands: Record<string, Stand>;
  pos: Record<string, Position>;
  /** Chips' worth of shoving still in each price: up if you've been buying, down if you've been selling. */
  shove: Record<string, number>;
  plans: Plan[];
  quietUntil: number;
  rests: [number, number][];
  resting: boolean;
  lastRun: StandId | null;
  sabotage: Sabotage[];
  darkUntil: number;
  stareUntil: number;
  keith: { id: StandId; dir: Dir; until: number } | null;
  jobs: Job[];
  ruins: number;
  ruined: StandId[];
  bursts: number;
  shorted: Record<string, number>;
  bought: Record<string, number>;
  net: Record<string, number>;
  best: { id: StandId; gain: number; dir: Dir } | null;
  tin: boolean;
  /** Chips in Mags's tin. */
  inconvenienced: number;
  wealth: number[];
  events: DayEvent[];
}

export type Command =
  | { type: 'ring' }
  /** +5, +1, -1 or -5. It stops at nothing on the way past, so you never flip by accident. */
  | { type: 'chips'; id: StandId; n: number }
  | { type: 'close' | 'ruin' | 'feed'; id: StandId };
