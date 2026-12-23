/** What the picture looks like right now. Screens set the targets (the `T` fields) and the loop eases towards them. */
import type { ClientId, DealId, Dir, Moment, Power, StallPhase, StandId } from '../sim/types';
import { calm, clamp } from './dom';

export type Stage = 'title' | 'paper' | 'morning' | 'market' | 'count' | 'office' | 'pier' | 'film' | 'fin';

/** What's outside the window today. The days themselves are in story/world.ts. */
export interface Outlook {
  god: number;
  flood: number;
  ship?: boolean;
  two?: boolean;
  wedding?: boolean;
  lodger?: boolean;
  packed?: boolean;
}
/** The end. `row` is everybody on the wall, `at` is who's turned round, and `near` is whoever the thing is talking to. */
export interface Farewell {
  scene: 'thing' | 'wall';
  since: number;
  near: string[];
  row: string[];
  /** How many are on the ship. */
  aboard: number;
  at: number | null;
  was: number | null;
  turned: number;
  /** When it lifted its arm out of the way. */
  arm: number | null;
  /** It's speaking for itself. */
  itself: boolean;
  wave: number | null;
}

/** One night's film. `cutAt` is when it moved on to somebody's window. */
export interface FilmView {
  night: number;
  since: number;
  cutAt: number | null;
  glimpse: { who: string; fate: 'good' | 'bad' } | null;
}
/** Alongside the ship, paying for a seat. `paid` is how much of the fare is on the crate, 0 to 1. */
export interface Pier {
  aboard: { face: string; name: string }[];
  paid: number;
  holding: boolean;
  litAt: number;
  /** When they started up the gangplank, and who's staying. */
  boarding: { since: number; left: string[] } | null;
}

/** One stall as the picture needs it. `n` and `s` are the stall's own notes, and are only ever read. */
export interface PitStand {
  id: StandId;
  phase: StallPhase;
  price: number;
  n: Record<string, number>;
  s: Record<string, string>;
  /** Seconds since this phase began. */
  age: number;
  mobs: number;
  /** How close it is to going, 0 to 1. */
  strain: number;
  /** What time it is in the pit, to set against the times in `n`. */
  now: number;
  /** 0 at low tide, 1 at high. Harbour only. */
  water: number;
  /** Whose deal is on it. */
  by: Power | null;
  deal: DealId | null;
  /** It wants a decision from you. Its window lights up. */
  ask: boolean;
  carry: number;
  exposed: boolean;
  gain: number;
  effect?: { at: number; by: Power; delta: number };
  closed?: number;
  dir: -1 | 0 | 1;
  /** How many of Mrs Pellow's cats are sitting on it. */
  cat: number;
  /** Something somebody wants to do with it, and how long is left, 1 to 0. */
  mark: { who: ClientId; kind: Moment['kind']; left: number; dir: Dir | 0 } | null;
  /** Pip is looking at it, and this is what he's holding. */
  eyed: string | null;
  /** Where it is on the screen, in pixels. */
  box: Box;
  /** When you last gained or lost a whole chip there. */
  popAt: number;
  /** When it last went, for the picture of it going. */
  burstAt: number;
}
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Guest {
  who: ClientId;
  at: StandId;
  since: number;
  mood: number;
  /** When they last cheered or winced. */
  felt: number;
  gone: number;
}

export const view = {
  stage: 'title' as Stage,
  sh: 0,
  oy: 0,
  god: 0.3,
  godT: 0.3,
  dark: 0,
  darkT: 0,
  /** Everything fades out and back in between one day and the next. 1 is black. */
  veil: 0,
  veilT: 0,
  world: { god: 0.24, flood: 0 } as Outlook,
  fin: null as Farewell | null,
  /** Where a voice is coming from while `fin` is up, in pixels. */
  mouth: { x: 0, y: 0 },
  /** How far up the office the sea has got. 0 is dry, and past 1 it's over PENNY. */
  indoor: 0,
  /** Everybody's gone but PENNY. */
  alone: false,
  /** Who was on the wall when the last story ended, or null if there hasn't been one. */
  finished: null as string[] | null,
  hurt: 0,
  lamp: 1,
  shake: 0,
  flash: 0,
  party: false,
  sabotagedAt: -9,
  /** Who is sitting in front of you, and how they feel, -1 to 1. */
  visitor: null as string | null,
  visitorMood: 0,
  /** The pit, left to right. */
  pit: [] as PitStand[],
  keith: null as { at: StandId; dir: 1 | -1 } | null,
  keithIn: false,
  /** Your corner of the pit: the stopwatch, and the chips in your hand. */

  winBurst: -10,
  self: { box: { x: 0, y: 0, w: 0, h: 0 } as Box, left: 0, chips: 0, mult: 1, changed: -10, split: -10, danger: -10 },
  /** Chips on their way between your hand and a stall. */
  flying: [] as { at: number; a: Box; b: Box; dark: boolean; off: number }[],
  /** The centre eye: how far open it is, how angry, and which stall it's glancing at. */
  eye: 0.45,
  eyeT: 0.45,
  cross: false,
  glance: null as StandId | null,
  visit: null as Moment | null,
  reaction: null as { m: Moment; good: boolean; at: number } | null,
  gerald: null as { from: StandId | null; id: StandId; at: number; asleep: number; progress: number } | null,
  summons: null as { id: StandId; at: number } | null,
  /** Clients you're working for, stood at a stall in person. `mood` is -1 to 1. `gone` is when they were settled, or 0. */
  guests: [] as Guest[],
  /** Vane's hat: on its way to a stall, sat there, or on its way home with nothing. `u` is how far along it is, 0 to 1. */
  hat: null as { to: StandId; how: 'racing' | 'sat' | 'home'; u: number; since: number } | null,
  /** When Oswin last fell off his chair. */
  fellAt: -9,
  /** The table at the end of the day. Everything is in chips. */
  /** Which of the ship's three windows are lit. It lasts all week, so nothing resets it but a new story. */
  booked: [false, false, false] as boolean[],
  film: null as FilmView | null,
  pier: null as Pier | null,
  /** Your last candle: how tall the flame is, 0 to 1, and whether it's smoking. */
  candle: null as { flame: number; smoke: boolean } | null,
  /** Somebody running for the boats, and whether they threw you anything. Day seven only. */
  leaver: null as { who: string; at: number; paid: boolean } | null,
  /** When the sea came into the pit, or null. */
  seaAt: null as number | null,
  count: {
    chips: 0,
    /** The tallest it will get, so it always fits. */
    most: 0,
    line: null as number | null,
    label: '',
    cols: 1,
    /** How many chips each one on the table stands for. */
    unit: 1,
    /** Includes chips still falling from the top of the desk. */
    released: 0,
    air: [] as { at: number; len: number; col: number }[],
    /** The last count. How far up the desk the sea is, and what the whole week came to, once you know. */
    tide: 0,
    week: null as { text: string; at: number } | null,
    /** Money on the table, in pounds, as it climbs. */
    pounds: '',
  },
};

export const resetView = (): void =>
  void Object.assign(view, {
    godT: view.world.god,
    fin: null,
    indoor: 0,
    alone: false,
    darkT: 0,
    veilT: 0,
    hurt: 0,
    lamp: 1,
    party: false,
    film: null,
    pier: null,
    candle: null,
    leaver: null,
    seaAt: null,
    sabotagedAt: -9,
    visitor: null,
    pit: [],
    keith: null,
    keithIn: false,
    flying: [],
    eye: 0.45,
    eyeT: 0.45,
    cross: false,
    glance: null,
    hat: null,
    visit: null,
    reaction: null,
    gerald: null,
    summons: null,
    guests: [],
    fellAt: -9,
  });

export const kick = (n: number): void => void (view.shake = calm ? 0 : Math.max(view.shake, n));
export const flash = (n: number): void => void (view.flash = calm ? 0 : n);

export function ease(dt: number): void {
  const to = (k: 'god' | 'dark' | 'veil' | 'eye', rate: number) => {
    view[k] += (view[`${k}T`] - view[k]) * Math.min(1, dt * rate);
  };
  to('god', 0.9);
  to('dark', 6);
  to('veil', 4.5);
  to('eye', 2.2);
  view.shake = view.shake < 0.3 ? 0 : view.shake * Math.exp(-dt * 7);
  view.flash = clamp(view.flash - dt * 2.6);
}
