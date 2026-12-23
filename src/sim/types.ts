/** Every shape the rules use. All of it is plain JSON, so a day can be saved, replayed or handed to a robot. */

import type { Contract } from './content';
import type { Desk } from './desk';
export type StandId = 'harbour' | 'candle' | 'lemon' | 'miracle' | 'lifeboat' | 'land' | 'machine' | 'auction';
/** The four you can spend an evening with, and Pip, who only ever owns his own stall. */
export type Power = 'council' | 'church' | 'machine' | 'bay';
export type Owner = Power | 'pip';
/** What you can sign. Each belongs to one of the four, and is explained in DEALS. */
export type DealId =
  | 'rounded'
  | 'expenses'
  | 'matched'
  | 'forgive'
  | 'blessing'
  | 'penance'
  | 'multi'
  | 'tidy'
  | 'deep'
  | 'hungry'
  | 'tide';
export type ClientId = 'pellow' | 'hoshino' | 'pip' | 'crumb' | 'thrupp' | 'vane';
export type Dir = 1 | -1;

/** calm: nothing on. gather: people are running in. live: the price is moving. dark: only a candle does this. dazed: it just ended. */
export type StallPhase = 'calm' | 'gather' | 'live' | 'dark' | 'dazed';
export interface Stand {
  id: StandId;
  phase: StallPhase;
  since: number;
  price: number;
  /** The price when this round began. */
  from: number;
  mobs: number;
  /** Each stall's own notes, such as how much wax is left. Numbers in `n`, words in `s`. */
  n: Record<string, number>;
  s: Record<string, string>;
  rounds: number;
}
export interface Position {
  dir: Dir;
}

/** Each client has one sort of mission, and it's only ever theirs. */
export type JobKind =
  /** Pellow. Hold a position wherever the cat is sitting. */
  | 'cat'
  /** Hoshino. No trades while the eye is open. */
  | 'still'
  /** Pip. Catch the lemonade he slides you, at the end of the counter. */
  | 'slide'
  /** Crumb. Skim the collection before the Bishop turns. */
  | 'grace'
  /** Thrupp. Get everything home when he whistles. */
  | 'drill'
  /** Vane. He bets you can't win at a stall. Win there once. */
  | 'dare';
export interface Job {
  client: ClientId;
  kind: JobKind;
  /** In chips. Paid the moment it's done, and taken the moment it can't be. */
  pays: number;
  /** Instalments already paid, even on a subsequent failure. */
  earned: number;
  costs: number;
  /** Unpaid part of a failed demand. Costs then records only chips collected. */
  owed?: number;
  status: 'open' | 'kept' | 'broken';
  /** How much is done, out of how much. Times, or seconds for the cat. */
  have: number;
  need: number;
  /** How many times you've missed, and how many you're allowed to. */
  missed: number;
  spare: number;
}

/** Something happening in the middle window, or to you. Only ever one at a time, so nobody's can get in the way of anybody else's. */
export interface Moment {
  kind: 'still' | 'slide' | 'grace' | 'drill' | 'dare' | 'offer' | 'foe';
  who: ClientId | Power;
  from: number;
  /** When it begins to count. Before that is the warning. */
  at: number;
  until: number;
  targets: StandId[];
  dir: Dir | 0;
  /** Which picture is the right one, if it's a question. */
  answer: number;
  /** How far through it you are, if it takes more than one press. */
  done: number;
  /** Contingent on completing this hold or evacuation. */
  pending?: number;
  pictures: StandId[];
}

/** Something arranged before the bell. The tutorial is made of these. `n` and `s` go straight into the stall's notes. */
export interface Plan {
  id: StandId;
  at: number;
  mobs?: number;
  n?: Record<string, number>;
  s?: Record<string, string>;
}

export interface DaySetup {
  seconds: number;
  /** What you buy in for. */
  chips: number;
  /** In board order. All open at the bell. */
  board: StandId[];
  /** What's been signed for which stall, and which of those come without the catch today. */
  deals: Partial<Record<StandId, DealId>>;
  gifts: StandId[];
  plans: Plan[];
  lulls: [number, number][];
  /** Give the tutorial room before the first visitor. */
  visitorsAt?: number;
  catAt?: number;
  jobs: Pick<Job, 'client' | 'kind' | 'pays' | 'costs'>[];
  /** Clients who like you enough to help, and ones who have had enough of you. */
  friends: ClientId[];
  foes: ClientId[];
  /** Who you signed with last night. They've a job for you, and it isn't a question. */
  task: Power | null;
  keith: boolean;
  /** Resting positions expire when a fresh performance opens. */
  fresh?: boolean;
  contracts?: Contract[];
  /** Big things that happen at a set time, whatever you do. */
  acts?: Act[];
}
/**
 * leaving: everybody you've dealt with runs through, and friends throw you chips. sea: the pit floods. It changes nothing but the
 * picture. horn: from here to the bell, every win pays double.
 */
export interface Act {
  at: number;
  what: 'leaving' | 'sea' | 'horn';
}

/** What a stall with a deal on it remembers about you, until the bell. */
export interface Ledger {
  last: 'won' | 'lost' | null;
  /** Wins in a row, and how many extra chips they've paid. */
  run: number;
  extra: number;
  /** Chips lost here and not yet forgiven. */
  saved: number;
  /** The Council has already paid for one. */
  claimed: boolean;
}

export type Why = 'you' | 'burst' | 'end' | 'good' | 'bell' | 'left';
export type DayEvent =
  /** This one's next. Only the cat knows. */
  | { type: 'coming'; id: StandId }
  | { type: 'start'; id: StandId; mobs: number }
  | { type: 'go'; id: StandId }
  | { type: 'beat'; id: StandId; what: string; dir: Dir | 0 }
  | { type: 'settle'; id: StandId; why: Why; change: number }
  | { type: 'put'; id: StandId; dir: Dir }
  | { type: 'closed'; id: StandId }
  | { type: 'took'; id: StandId; dir: Dir }
  | { type: 'effect'; id: StandId; by: Power; delta: number }
  | { type: 'combo'; id: StandId; card: Contract; gain: number; held: boolean; chain: number }
  | { type: 'bank'; n: number; outcome: 'stake' | 'won' | 'lost' | 'taken' }
  | { type: 'trade'; id: StandId; gain: number; multiplier: number }
  | { type: 'keith'; id: StandId; dir: Dir }
  | { type: 'moment'; m: Moment }
  /** It's over. `good` is whether that suited you. */
  | { type: 'over'; m: Moment; good: boolean }
  | { type: 'cat'; id: StandId }
  | { type: 'tip'; who: ClientId; n: number }
  | { type: 'job'; job: Job }
  | { type: 'invoice'; n: number; who: ClientId }
  | { type: 'lit' }
  | { type: 'score'; receipt: import('./press').Score }
  /** Somebody gave you chips, or took them. */
  | { type: 'gift'; who: ClientId | Power | 'mags'; n: number; id?: StandId }
  | { type: 'act'; what: Act['what'] }
  /** Somebody on their way to the boats, and what they threw you. */
  | { type: 'leaver'; who: ClientId; n: number }
  | { type: 'lull' | 'bail' | 'bell' };

export interface Movement {
  id: StandId;
  key: string;
  base: number;
  disaster: boolean;
}

export interface Day {
  setup: DaySetup;
  desk: Desk;
  rng: number;
  /** Separate dice for everything that isn't the market, so a mission never changes the prices. */
  side: { rng: number };
  phase: 'morning' | 'market' | 'done';
  t: number;
  /** Chips in your hand. Always whole. */
  hand: number;
  board: StandId[];
  stands: Record<StandId, Stand>;
  pos: Partial<Record<StandId, Position>>;
  plans: Plan[];
  /** When each window last lit up. */
  lit: Partial<Record<StandId, number>>;
  /** What's about to start, and when. */
  coming: { id: StandId; at: number } | null;
  rests: [number, number][];
  resting: boolean;

  keith: { id: StandId; dir: Dir; until: number } | null;
  jobs: Job[];
  moment: Moment | null;
  /** Moments still to come. */
  queue: { kind: Moment['kind']; who: Moment['who']; at: number }[];
  cats: { id: StandId; until: number }[];
  /** What last night's company wants done. You get two goes at it, and it only ever pays. */
  task: { who: Power; status: 'open' | 'kept' | 'missed'; goes: number } | null;
  moves: Movement[];
  /** What the same orders paid at the unmodified rate, before gifts. */
  adjusted: Partial<Record<StandId, number>>;
  ordinary: Partial<Record<StandId, number>>;
  effects: Partial<Record<Power, number>>;
  finished: StandId[];
  deep: Record<string, number>;
  carry: Partial<Record<StandId, number>>;
  results: Record<
    string,
    { gain: number; withheld: number; cover: number; insured: boolean; combined?: boolean; churchDue?: boolean }
  >;
  ledger: Partial<Record<StandId, Ledger>>;
  /** What the Church has added to your next win, wherever it is. */
  blessed: number;
  /** Favours already used today. */
  spent: ClientId[];
  /** Chips each stall has made or lost you, and each person. */
  net: Partial<Record<StandId, number>>;
  gifts: Partial<Record<ClientId | Power | 'mags', number>>;
  /** How many moves paid out, how many of them won, and the best one. */
  calls: { n: number; won: number; best: { id: StandId; gain: number } | null };
  /** Mags has already found you some more. */
  bailed: boolean;
  wealth: number[];
  events: DayEvent[];
}

/** Everything a player can do. One press, one command. */
export type Command =
  | { type: 'ring' }
  | { type: 'take' | 'double' }
  /** Set direction immediately. */
  | { type: 'buy' | 'short'; id: StandId }
  /** Out. Always allowed, always at once. */
  | { type: 'cash'; id: StandId }
  /** Whatever the middle window is asking. `n` is which picture or box. */
  | { type: 'answer'; n: number };
