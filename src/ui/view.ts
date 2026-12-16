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
  /** What your pile is worth, in chips, and which way you bet. */
  pile: number;
  dir: -1 | 0 | 1;
  /** What you are up or down there, in chips. */
  gain: number;
  shutBy: 'man' | 'paint' | null;
  /** Something is about to land on it. */
  aimed: boolean;
  /** Where it is on the screen, in pixels. */
  at: number;
  /** When it last went, for the picture of it going. */
  burstAt: number;
}

export const view = {
  stage: 'title' as Stage,
  sh: 0,
  oy: 0,
  god: 0.3,
  godT: 0.3,
  dark: 0,
  darkT: 0,
  hurt: 0,
  lamp: 1,
  shake: 0,
  flash: 0,
  party: false,
  sabotagedAt: -9,
  headlineAt: -9,
  /** Who is sitting in front of you, how they feel (-1 to 1), and until when they are talking. */
  visitor: null as string | null,
  visitorMood: 0,
  visitorTalk: 0,
  /** The pit, left to right. */
  pit: [] as PitStand[],
  keith: null as { at: StandId; dir: 1 | -1 } | null,
  keithIn: false,
  /** Everyone has gone for tea. */
  tea: false,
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
  },
};

export const resetView = (): void =>
  void Object.assign(view, {
    godT: 0.3,
    darkT: 0,
    hurt: 0,
    lamp: 1,
    party: false,
    sabotagedAt: -9,
    visitor: null,
    pit: [],
    keith: null,
    keithIn: false,
    tea: false,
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
  const to = (k: 'god' | 'dark' | 'black' | 'stare', rate: number) => {
    view[k] += (view[`${k}T`] - view[k]) * Math.min(1, dt * rate);
  };
  to('god', 0.9);
  to('dark', 6);
  to('black', 9);
  to('stare', 3);
  view.shake = view.shake < 0.3 ? 0 : view.shake * Math.exp(-dt * 7);
  view.flash = clamp(view.flash - dt * 2.6);
}
