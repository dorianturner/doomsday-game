/** What the picture looks like right now. Screens set the targets (the `T` fields) and the loop eases towards them. */
import type { Owner, StallPhase, StandId } from '../sim/types';
import { calm, clamp } from './dom';

export type Stage = 'title' | 'paper' | 'morning' | 'market' | 'count' | 'evening' | 'fin';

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
  /** It is giving itself away. */
  hot: boolean;
  /** 0 at low tide, 1 at high. Harbour only. */
  water: number;
  law: Owner | null;
  /** How likely it is to go wrong next. Only Candles and the Machine use it. */
  risk: number;
  /** It wants a decision from you. Its window lights up. */
  ask: boolean;
  /** What your pile has come to, to the last crumb. */
  exact: number;
  /** What your pile is worth, how many you put in, and which way you bet. In chips. */
  pile: number;
  placed: number;
  dir: -1 | 0 | 1;
  shutBy: 'man' | 'paint' | null;
  /** Something is about to land on it. */
  aimed: boolean;
  /** Pip is looking at it, and this is what he's holding. */
  eyed: string | null;
  /** The shutter is up. */
  open: boolean;
  /** Where it is on the screen, in pixels. */
  box: Box;
  /** When your pile last gained or lost a whole chip there. */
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
  hurt: 0,
  lamp: 1,
  shake: 0,
  flash: 0,
  party: false,
  sabotagedAt: -9,
  headlineAt: -9,
  /** Who is sitting in front of you, and how they feel, -1 to 1. */
  visitor: null as string | null,
  visitorMood: 0,
  /** The pit, left to right. */
  pit: [] as PitStand[],
  keith: null as { at: StandId; dir: 1 | -1 } | null,
  keithIn: false,
  /** Your corner of the pit: the stopwatch, and the chips in your hand. */
  self: { box: { x: 0, y: 0, w: 0, h: 0 } as Box, left: 0, chips: 0 },
  /** Chips on their way between your hand and a stall. */
  flying: [] as { at: number; a: Box; b: Box; dark: boolean; off: number }[],
  parade: false,
  black: 0,
  blackT: 0,
  stare: 0,
  stareT: 0,
  /** When Oswin last fell off his chair. */
  fellAt: -9,
  /** The table at the end of the day. Everything is in chips. */
  count: {
    chips: 0,
    /** The tallest it will get, so it always fits. */
    most: 0,
    line: null as number | null,
    label: '',
    cols: 1,
    landedAt: -9,
    pouring: 0,
    air: [] as { at: number; len: number; way: 'in' | 'lost' | 'ticket'; col: number; off: number }[],
    /** Money on the table, in pounds, as it climbs. */
    pounds: '',
  },
};

export const resetView = (): void =>
  void Object.assign(view, {
    godT: 0.3,
    darkT: 0,
    veilT: 0,
    hurt: 0,
    lamp: 1,
    party: false,
    sabotagedAt: -9,
    visitor: null,
    pit: [],
    keith: null,
    keithIn: false,
    flying: [],
    parade: false,
    black: 0,
    blackT: 0,
    stare: 0,
    stareT: 0,
    fellAt: -9,
  });

export const kick = (n: number): void => void (view.shake = calm ? 0 : Math.max(view.shake, n));
export const flash = (n: number): void => void (view.flash = calm ? 0 : n);

export function ease(dt: number): void {
  const to = (k: 'god' | 'dark' | 'veil' | 'black' | 'stare', rate: number) => {
    view[k] += (view[`${k}T`] - view[k]) * Math.min(1, dt * rate);
  };
  to('god', 0.9);
  to('dark', 6);
  to('veil', 4.5);
  to('black', 9);
  to('stare', 3);
  view.shake = view.shake < 0.3 ? 0 : view.shake * Math.exp(-dt * 7);
  view.flash = clamp(view.flash - dt * 2.6);
}
