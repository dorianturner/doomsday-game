/** What a contract says. The same words on the paper you sign and in the list you can open at any time. */
import { MISSIONS, TWIST } from '../sim/content';
import type { ClientId, Job } from '../sim/types';

const times = (n: number): string => ['', 'Once', 'Twice', '3 times', '4 times'][n] ?? `${n} times`;
const twisted = (who: ClientId, level: number): boolean => level >= (TWIST[who] ?? 99);

/** What to do, in one line. */
export function task(who: ClientId, level: number): string {
  const twist = twisted(who, level);
  switch (who) {
    case 'pellow':
      return twist ? 'Keep a chip by both cats' : 'Keep a chip by the cat';
    case 'hoshino':
      return 'Press nothing while the eye is open';
    case 'pip':
      return twist ? 'Do what Pip says, if his hat’s on' : 'Do what Pip says';
    case 'crumb':
      return twist ? 'Leave two piles alone till amen' : 'Leave a pile alone till amen';
    case 'thrupp':
      return twist ? 'Whistle: all chips home. Then 2 stalls, fast' : 'Whistle: get every chip home';
    case 'vane':
      return 'Finish with more chips than Vane';
  }
}
/** How it works: how much of it, and how long you get. */
export function detail(who: ClientId, level: number): string {
  const { need, secs } = MISSIONS[who];
  const n = need[level - 1];
  const s = secs[level - 1];
  switch (who) {
    case 'pellow':
      return `${n} seconds in all${level > 1 ? '. Cats move' : ''}`;
    case 'hoshino':
    case 'crumb':
      return `${times(n)}, ${s} seconds each`;
    case 'pip':
    case 'thrupp':
      return `${times(n)}. You get ${s} seconds`;
    case 'vane':
      return 'You’ll see every chip he puts down';
  }
}
/** How far through it you are. */
export const progress = (j: Job): string =>
  j.kind === 'duel' ? '' : j.status === 'kept' ? `${j.need}/${j.need}` : `${Math.floor(j.have)}/${j.need}`;

/** The stopwatch counts down, so every time anybody tells you is a time on it. */
export const onTheClock = (left: number): string => {
  const s = Math.max(0, Math.ceil(left));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
