/** What a contract says. The same words on the paper you sign, on the stall, and in the list you can open at any time. */
import { stand } from '../sim/content';
import type { Job } from '../sim/types';

type Goal = Pick<Job, 'kind' | 'target' | 'dir' | 'goal' | 'secs'>;
const DONT = (dir?: number): string => (dir === -1 ? 'short' : dir === 1 ? 'buy' : 'touch');
const chips = (n: number): string => `${n} chip${n === 1 ? '' : 's'}`;

export function inFull(j: Goal): string {
  const n = j.target ? stand(j.target).short : '';
  const how = j.dir === -1 ? `shorting ${n}` : j.dir === 1 ? `buying ${n}` : n ? `on ${n}` : 'in one go';
  switch (j.kind) {
    case 'win':
      return `Win ${chips(j.goal)} ${how}`;
    case 'lose':
      return `Lose ${chips(j.goal)} ${how}`;
    case 'hold':
      return `Have ${chips(j.goal)} on ${n} as one goes out`;
    case 'avoid':
      return n ? `Don’t ${DONT(j.dir)} ${n}` : 'Don’t short anything';
    case 'park':
      return `Keep ${chips(j.goal)} on ${n} for ${j.secs} seconds`;
    case 'room':
      return `Cash out of a boat with ${j.goal} seats left`;
    case 'finish':
      return `Finish with ${chips(j.goal)}`;
  }
}
/** As short as it can be, for when it's pinned to the stall it's about. ▲ is a buy and ▼ is a short, as they are on your chips. */
export function inShort(j: Goal): string {
  const way = j.dir === -1 ? ' ▼' : j.dir === 1 ? ' ▲' : '';
  switch (j.kind) {
    case 'win':
      return `Win ${j.goal}${way}`;
    case 'lose':
      return `Lose ${j.goal}`;
    case 'hold':
      return `Hold ${j.goal}`;
    case 'avoid':
      return way ? `No${way}` : 'Hands off';
    case 'park':
      return `Keep ${j.goal}, ${j.secs}s`;
    case 'room':
      return `Out at ${j.goal}`;
    case 'finish':
      return `End on ${j.goal}`;
  }
}
/** The stopwatch counts down, so every time anybody tells you is a time on it. */
export const onTheClock = (left: number): string => {
  const s = Math.max(0, Math.ceil(left));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
export const told = (text: string, at: number, seconds: number): string =>
  text.replace('{t}', onTheClock(seconds - at));
