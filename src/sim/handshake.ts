/**
 * Shaking on it. Before a client leaves the desk you do their job once, for nothing, with your own hands. It's the same press
 * you'll need in the pit, at the same speed, so it explains itself. You can't fail: they only ask you to go again.
 */
import { MISSIONS, plateValue, TUNING } from './content';
import type { ClientId, Power, StandId } from './types';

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
export const LEAD = { hoshino: 1.4, thrupp: 1, vane: 1, pip: TUNING.warn };

/** What's on the buttons. Hoshino's are only there to be left alone. */
export const KEYS: Record<ClientId, string[]> = {
  pellow: ['Hold to stroke'],
  hoshino: ['Buy', 'Out', 'Short'],
  pip: ['Catch'],
  crumb: ['Take'],
  thrupp: ['Out', 'Out', 'Out'],
  vane: ['Buy', 'Out', 'Short'],
};

export const toy = (who: ClientId): Toy => ({
  who,
  t: 0,
  have: 0,
  need: { pellow: HOLD, hoshino: 1, pip: 1, crumb: 1, thrupp: 3, vane: 1 }[who],
  held: false,
  out: [false, false, false],
  done: false,
});
/** Which button is right at this moment, or null to keep your hands still. */
export function wanted(g: Toy): number | null {
  if (g.done || g.t < 0) return null;
  switch (g.who) {
    case 'pellow':
      return g.held ? null : 0;
    case 'pip':
      return g.t >= LEAD.pip ? 0 : null;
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
      return passed(LEAD.vane) ? 'cue' : null;
    case 'pip':
      if (g.t >= LEAD.pip + MISSIONS.pip.secs) return again(g);
      return passed(LEAD.pip) ? 'cue' : null;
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
      return g.t >= LEAD.pip ? finish(g) : again(g);
    case 'crumb':
      g.have = plateValue(g.t);
      return finish(g);
    case 'thrupp':
      if (g.t < LEAD.thrupp || g.out[n]) return null;
      g.out[n] = true;
      return ++g.have >= g.need ? finish(g) : 'good';
    case 'vane':
      // It's going up. He says you'll get it wrong.
      if (g.t < LEAD.vane) return null;
      return n === 0 ? finish(g) : again(g);
  }
}
/** And comes up again. Only the cat minds. */
export function releaseToy(g: Toy): Told {
  if (g.who !== 'pellow' || !g.held || g.done) return null;
  return again(g);
}

/** How long you get when one of the four asks in the pit, and here too. */
export const OFFER_SECS = 7;
/**
 * The four who ring up ask for something in the pit as well, so you do that once first too. It's the same window, the same presses
 * and the same time to do it in.
 */
export interface Favour {
  who: Power;
  /** Seconds into this go. Below nought is the breath before they start again. */
  t: number;
  done: number;
  need: number;
  pictures: StandId[];
  /** Which picture is right. Only the Machine minds. */
  answer: number;
  agreed: boolean;
}
export const favour = (who: Power, board: readonly StandId[]): Favour => ({
  who,
  t: 0,
  done: 0,
  need: who === 'council' ? 3 : 1,
  pictures: board.slice(0, 4),
  answer: who === 'machine' ? 2 : 0,
  agreed: false,
});
/** A different question each time, so you can't just press the same place. */
function askAgain(f: Favour): Told {
  Object.assign(f, { t: -0.7, done: 0, answer: f.who === 'machine' ? (f.answer + 3) % f.pictures.length : 0 });
  return 'again';
}
export function stepFavour(f: Favour, dt: number): Told {
  if (f.agreed) return null;
  f.t += dt;
  return f.t >= OFFER_SECS ? askAgain(f) : null;
}
export function pressFavour(f: Favour, n: number): Told {
  if (f.agreed || f.t < 0) return null;
  if (n !== f.answer) return askAgain(f);
  if (++f.done < f.need) return 'good';
  f.agreed = true;
  return 'done';
}
