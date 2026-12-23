/**
 * Shaking on it. Before a client leaves the desk you do their job once, for nothing, with your own hands. It's the same press
 * you'll need in the pit, at the same speed, so it explains itself. You can't fail: they only ask you to go again.
 */
import { MISSIONS, plateValue, TUNING } from './content';
import type { ClientId, Dir } from './types';

export interface Toy {
  who: ClientId;
  /** Seconds into this go. Below nought is the breath before they start again. */
  t: number;
  have: number;
  need: number;
  held: boolean;
  /** Which of the three you've already got out of. */
  out: boolean[];
  done: boolean;
}
/** They want another go, something has started, that was right, or that's all of it. */
export type Told = 'again' | 'cue' | 'good' | 'done' | null;

/** How long you stroke the cat, and how long before the eye opens, the whistle goes and the hand arrives. */
export const HOLD = 2;
export const LEAD = { hoshino: 1.4, thrupp: 1, vane: 1.6 };
/** How long Vane leaves his hand there before he's got you. */
const GRIP = 2;
const SIGNS: Dir[] = [1, -1];

/** What's on the buttons. Hoshino's are only there to be left alone. */
export const KEYS: Record<ClientId, string[]> = {
  pellow: ['Hold to stroke'],
  hoshino: ['Buy', 'Out', 'Short'],
  pip: ['Buy', 'Out', 'Short'],
  crumb: ['Take'],
  thrupp: ['Out', 'Out', 'Out'],
  vane: ['Switch'],
};

export const toy = (who: ClientId): Toy => ({
  who,
  t: 0,
  have: 0,
  need: { pellow: HOLD, hoshino: 1, pip: SIGNS.length, crumb: 1, thrupp: 3, vane: 1 }[who],
  held: false,
  out: [false, false, false],
  done: false,
});
/** What Pip is holding up. */
export const pointing = (g: Toy): Dir => SIGNS[Math.min(g.have, SIGNS.length - 1)];
/** Which button is right at this moment, or null to keep your hands still. */
export function wanted(g: Toy): number | null {
  if (g.done || g.t < 0) return null;
  switch (g.who) {
    case 'pellow':
      return g.held ? null : 0;
    case 'pip':
      return pointing(g) > 0 ? 0 : 2;
    case 'crumb':
      return g.t > 1 ? 0 : null;
    case 'thrupp':
      return g.t >= LEAD.thrupp ? g.out.indexOf(false) : null;
    case 'vane':
      return g.t >= LEAD.vane ? 0 : null;
    default:
      return null;
  }
}

function again(g: Toy): Told {
  Object.assign(g, { t: -0.7, have: 0, held: false, out: [false, false, false] });
  return 'again';
}
function finish(g: Toy): Told {
  g.done = true;
  return 'done';
}

export function stepToy(g: Toy, dt: number): Told {
  if (g.done) return null;
  const was = g.t;
  g.t += dt;
  const passed = (at: number): boolean => was < at && g.t >= at;
  switch (g.who) {
    case 'pellow':
      if (!g.held) return null;
      g.have = Math.min(g.need, g.have + dt);
      return g.have >= g.need ? finish(g) : null;
    case 'hoshino':
      if (g.t >= LEAD.hoshino + MISSIONS.hoshino.secs) return finish(g);
      return passed(LEAD.hoshino) ? 'cue' : null;
    case 'crumb':
      if (g.t >= MISSIONS.crumb.secs) return again(g);
      return passed(MISSIONS.crumb.secs - TUNING.warn) ? 'cue' : null;
    case 'thrupp':
      if (g.t >= LEAD.thrupp + MISSIONS.thrupp.secs) return again(g);
      return passed(LEAD.thrupp) ? 'cue' : null;
    case 'vane':
      if (g.t >= LEAD.vane + GRIP) return again(g);
      return passed(LEAD.vane) ? 'cue' : null;
    default:
      return null;
  }
}

/** A button goes down. */
export function pressToy(g: Toy, n: number): Told {
  if (g.done || g.t < 0) return null;
  switch (g.who) {
    case 'pellow':
      g.held = true;
      return 'good';
    case 'hoshino':
      return g.t >= LEAD.hoshino ? again(g) : null;
    case 'pip':
      if (n !== wanted(g)) return again(g);
      return ++g.have >= g.need ? finish(g) : 'good';
    case 'crumb':
      g.have = plateValue(g.t);
      return finish(g);
    case 'thrupp':
      if (g.t < LEAD.thrupp || g.out[n]) return null;
      g.out[n] = true;
      return ++g.have >= g.need ? finish(g) : 'good';
    case 'vane':
      return g.t >= LEAD.vane ? finish(g) : again(g);
  }
}
/** And comes up again. Only the cat minds. */
export function releaseToy(g: Toy): Told {
  if (g.who !== 'pellow' || !g.held || g.done) return null;
  return again(g);
}
