/** Every shape the rules use. All of it is plain JSON, so a day can be saved, replayed or handed to a robot. */

export type StandId = 'harbour' | 'candle' | 'lemon' | 'miracle' | 'lifeboat' | 'land' | 'machine';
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
  /** A price on its way somewhere. */
  glide: { a: number; b: number; at: number; len: number } | null;
  /** Each stall's own notes, such as how much wax is left. Numbers in `n`, words in `s`. */
  n: Record<string, number>;
  s: Record<string, string>;
  rounds: number;
}
/** A pile on a stall. Each chip remembers the price it went down at. */
export interface Position {
  at: number[];
  dir: Dir;
}

/** Each client has one sort of mission, and it's only ever theirs. */
export type JobKind =
  /** Pellow. Keep a chip wherever the cat is sitting. */
  | 'cat'
  /** Hoshino. Press nothing while the eye is open. */
  | 'still'
  /** Pip. Do what he points at. */
  | 'says'
  /** Crumb. Leave a pile alone until he says amen. */
  | 'grace'
  /** Thrupp. Get everything home when he whistles. */
  | 'drill'
  /** Vane. Get a chip down before his hat does. */
  | 'race';
export interface Job {
  client: ClientId;
  kind: JobKind;
  /** In chips. Paid the moment it's done, and taken the moment it can't be. */
  pays: number;
  costs: number;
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
  kind: 'still' | 'says' | 'grace' | 'drill' | 'race' | 'offer' | 'foe';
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
  /** In the order they open. The first three are open at the bell. */
  board: StandId[];
  /** What's been signed for which stall, and which of those come without the catch today. */
  deals: Partial<Record<StandId, DealId>>;
  gifts: StandId[];
  plans: Plan[];
  /** The market makes its own trouble after this many seconds. Never, if it's Infinity... which JSON can't say, so -1. */
  wild: number;
  jobs: Pick<Job, 'client' | 'kind' | 'pays' | 'costs'>[];
  /** Clients who like you enough to help, and ones who have had enough of you. */
  friends: ClientId[];
  foes: ClientId[];
  /** Who you signed with last night. They've a job for you, and it isn't a question. */
  task: Power | null;
  keith: boolean;
  /** How far Harbour's tide moves the price, 0 to 1. */
  tide: number;
  /** How many stalls may want a decision from you at the same moment. */
  asks: number;
  /** How many may be busy early, in the middle and late. */
  busy: [number, number, number];
  /** Bigger is slower. 1 is as fast as it gets. */
  ease: number;
}

/** What a stall with a deal on it remembers about you, until the bell. */
export interface Ledger {
  last: 'won' | 'lost' | null;
  /** Wins in a row, and how many extra chips they've paid. */
  run: number;
  extra: number;
  /** The part of a chip that was left over, full or drained. */
  jar: number;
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
  /** A chip went down. */
  | { type: 'put'; id: StandId; dir: Dir; n: number }
  /** A pile came back: `put` chips went in, and `got` came out. `owed` is anything on top that came out of your hand. */
  | { type: 'took'; id: StandId; dir: Dir; put: number; got: number; owed: number; why: Why }
  /** Your pile got big enough for another stall to open. */
  | { type: 'opens'; id: StandId }
  | { type: 'keith'; id: StandId; dir: Dir }
  | { type: 'moment'; m: Moment }
  /** It's over. `good` is whether that suited you. */
  | { type: 'over'; m: Moment; good: boolean }
  | { type: 'cat'; id: StandId }
  | { type: 'job'; job: Job }
  /** Somebody gave you chips, or took them. */
  | { type: 'gift'; who: ClientId | Power | 'mags'; n: number; id?: StandId }
  | { type: 'lull' | 'bail' | 'bell' };

export interface Day {
  setup: DaySetup;
  rng: number;
  /** Separate dice for everything that isn't the market, so a mission never changes the prices. */
  side: { rng: number };
  phase: 'morning' | 'market' | 'done';
  t: number;
  /** Chips in your hand. Always whole. */
  hand: number;
  board: StandId[];
  /** How many of the board are open. They never shut again. */
  opened: number;
  stands: Record<StandId, Stand>;
  pos: Partial<Record<StandId, Position>>;
  plans: Plan[];
  /** Nothing new starts before this. */
  quietUntil: number;
  /** When each window last lit up. */
  lit: Partial<Record<StandId, number>>;
  /** What's about to start, and when. */
  coming: { id: StandId; at: number } | null;
  /** On the early days, a moment to breathe after each decision. */
  breather: number;
  rests: [number, number][];
  resting: boolean;
  lastRun: StandId | null;
  keith: { id: StandId; dir: Dir; until: number } | null;
  jobs: Job[];
  moment: Moment | null;
  /** Moments still to come. */
  queue: { kind: Moment['kind']; who: Moment['who']; at: number }[];
  cats: { id: StandId; until: number }[];
  /** What last night's company wants done. You get two goes at it, and it only ever pays. */
  task: { who: Power; status: 'open' | 'kept' | 'missed'; goes: number } | null;
  ledger: Partial<Record<StandId, Ledger>>;
  /** What the Church has added to your next win, wherever it is. */
  blessed: number;
  /** Favours already used today. */
  spent: ClientId[];
  /** Chips each stall has made or lost you, and each person. */
  net: Partial<Record<StandId, number>>;
  gifts: Partial<Record<ClientId | Power | 'mags', number>>;
  /** How many piles you've taken back, how many of them won, and the best one. */
  calls: { n: number; won: number; best: { id: StandId; gain: number } | null };
  /** Mags has already found you some more. */
  bailed: boolean;
  wealth: number[];
  events: DayEvent[];
}

/** Everything a player can do. One press, one command. */
export type Command =
  | { type: 'ring' }
  /** One chip. Buys if you have nothing there, or adds to what you have. */
  | { type: 'buy' | 'short'; id: StandId }
  /** Takes the whole pile back. Always allowed, always at once. */
  | { type: 'cash'; id: StandId }
  /** Whatever the middle window is asking. `n` is which picture or box. */
  | { type: 'answer'; n: number };
