/** What a contract says. The same words on the paper you sign and in the list you can open at any time. */
import { MISSIONS } from '../sim/content';
import type { ClientId, Job } from '../sim/types';

/** What to do, in one line. */
export const TASK: Record<ClientId, string> = {
  pellow: 'Keep a chip by the cat',
  hoshino: 'Press nothing while the eye is open',
  pip: 'Do what Pip points at',
  crumb: 'Leave the pile alone till amen',
  thrupp: 'Whistle: get every chip home',
  vane: 'Get a chip down before Vane’s hat lands',
};
const times = (n: number): string => ['', 'Once', 'Twice', '3 times', '4 times'][n] ?? `${n} times`;
/** How it works: how much of it, and how long you get. */
export function detail(who: ClientId): string {
  const { need, tries, secs } = MISSIONS[who];
  switch (who) {
    case 'pellow':
      return `${need} seconds in all. He moves about`;
    case 'hoshino':
    case 'crumb':
      return `${times(need)}, ${secs} seconds each`;
    case 'thrupp':
      return `${times(need)}. You get ${secs} seconds`;
    case 'pip':
      return `${need} out of ${tries}. You get ${secs} seconds`;
    case 'vane':
      return `${need} out of ${tries}. Buy or short, it’s up to you`;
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
