/** What the picture looks like right now. Screens set the targets (the `T` fields) and the loop eases towards them. */
import type { Ending } from '../sim/day';
import { calm, clamp } from './dom';

export type Stage =
  'title' | 'paper' | 'morning' | 'market' | 'last' | 'lever' | 'won' | 'lost' | 'after' | 'night' | 'evening' | 'fin';

export interface PitStand {
  id: string;
  name: string;
  mood: 'calm' | 'gathering' | 'bubble' | 'leaving' | 'panic' | 'dazed';
  /** How close it is to going, 0 to 1. */
  strain: number;
  /** Where it is on the screen, in pixels. */
  at: number;
  /** When it last burst, for the picture of the burst. */
  burstAt: number;
  mine: -1 | 0 | 1;
}

export const view = {
  stage: 'title' as Stage,
  ending: null as Ending | null,
  penny: false,
  holding: false,
  pull: 0,
  sh: 0,
  oy: 0,
  god: 0.3,
  godT: 0.3,
  sea: 0,
  seaT: 0,
  dark: 0,
  darkT: 0,
  turn: 0,
  turnT: 0,
  out: 0,
  outT: 0,
  hurt: 0,
  far: 0,
  lamp: 1,
  box: 0,
  shake: 0,
  flash: 0,
  partyOn: false,
  sabotagedAt: -9,
  beat: -9,
  headlineAt: -9,
  /** Who is sitting in front of you, how they feel (-1 to 1), and until when they are talking. */
  visitor: null as string | null,
  visitorMood: 0,
  visitorTalk: 0,
  /** The pit. Each stand as the picture needs it, left to right. */
  pit: [] as PitStand[],
  black: 0,
  blackT: 0,
  stare: 0,
  stareT: 0,
  smoke: 0,
};

export const resetView = (): void =>
  void Object.assign(view, {
    ending: null,
    penny: false,
    holding: false,
    pull: 0,
    godT: 0.3,
    sea: 0,
    seaT: 0,
    darkT: 0,
    turnT: 0,
    out: 0,
    outT: 0,
    hurt: 0,
    far: 0,
    lamp: 1,
    box: 0,
    partyOn: false,
    sabotagedAt: -9,
    visitor: null,
    pit: [],
    black: 0,
    blackT: 0,
    stare: 0,
    stareT: 0,
    smoke: 0,
  });

export const kick = (n: number): void => void (view.shake = calm ? 0 : Math.max(view.shake, n));
export const flash = (n: number): void => void (view.flash = calm ? 0 : n);

export function ease(dt: number): void {
  const to = (k: 'god' | 'sea' | 'dark' | 'turn' | 'black' | 'stare', rate: number) => {
    view[k] += (view[`${k}T`] - view[k]) * Math.min(1, dt * rate);
  };
  to('god', 0.9);
  to('sea', 0.5);
  to('dark', 6);
  to('turn', 0.35);
  to('black', 9);
  to('stare', 3);
  view.smoke = Math.max(0, view.smoke - dt / 9);
  view.out = clamp(view.out + (view.outT ? dt / 4.2 : -9));
  view.shake = view.shake < 0.3 ? 0 : view.shake * Math.exp(-dt * 7);
  view.flash = Math.max(0, view.flash - dt * 2.6);
}
