/** What a contract says. The same words on the paper you sign and in the list you can open at any time. */
import { instalment, MISSIONS } from '../sim/content';
import type { ClientId, Job } from '../sim/types';

/** What to do, in one line. */
export const TASK: Record<ClientId, string> = {
  pellow: 'Hold a position by the cat',
  hoshino: 'Don’t trade while the eye is open',
  pip: 'Do what Pip points at',
  crumb: 'Hold your position till amen',
  thrupp: 'At the whistle, Out of everything',
  vane: 'Get in before Vane’s hat lands',
};
export function detail(who: ClientId, stalls: number): string {
  const { need, tries, secs } = MISSIONS[who];
  const extra = instalment(stalls);
  switch (who) {
    case 'pellow':
      return `${need}s in all. +${extra} every 5s with him`;
    case 'hoshino':
      return `${need} × ${secs}s. Double wins while he looks`;
    case 'crumb':
      return `${need} × ${secs}s. Double wins there at amen`;
    case 'thrupp':
      return `${need} × ${secs}s. +${extra} per exposure at the whistle`;
    case 'pip':
    case 'vane':
      return `${need} of ${tries}. ${secs}s each. +${extra} for each success`;
  }
}
/** How far through it you are. */
export const progress = (j: Job): string =>
  j.status === 'kept' ? `${j.need}/${j.need}` : `${Math.floor(j.have)}/${j.need}`;

/** The stopwatch counts down, so every time anybody tells you is a time on it. */
export const onTheClock = (left: number): string => {
  const s = Math.max(0, Math.ceil(left));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
