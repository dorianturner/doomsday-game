/** What the picture looks like right now. Screens set the targets (the `T` fields) and the loop eases towards them. */
import type { Ending } from '../sim/day';
import { calm, clamp } from './dom';

export type Stage =
  'title' | 'paper' | 'morning' | 'market' | 'last' | 'lever' | 'won' | 'lost' | 'after' | 'night' | 'fin';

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
  twitch: {} as Record<string, number>,
  pop: {} as Record<string, number>,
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
    twitch: {},
    pop: {},
  });

export const kick = (n: number): void => void (view.shake = calm ? 0 : Math.max(view.shake, n));
export const flash = (n: number): void => void (view.flash = calm ? 0 : n);

export function ease(dt: number): void {
  const to = (k: 'god' | 'sea' | 'dark' | 'turn', rate: number) => {
    view[k] += (view[`${k}T`] - view[k]) * Math.min(1, dt * rate);
  };
  to('god', 0.9);
  to('sea', 0.5);
  to('dark', 6);
  to('turn', 0.35);
  view.out = clamp(view.out + (view.outT ? dt / 4.2 : -9));
  view.shake = view.shake < 0.3 ? 0 : view.shake * Math.exp(-dt * 7);
  view.flash = Math.max(0, view.flash - dt * 2.6);
  for (const m of [view.twitch, view.pop]) for (const k in m) m[k] = Math.max(0, m[k] - dt);
}
