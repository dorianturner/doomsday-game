/** What a contract says, exactly. Used on the paper you sign and on the strip above the stalls, so the two always agree. */
import { stand } from '../sim/content';
import type { Job } from '../sim/types';

const chips = (n: number): string =>
  n === 0.5 ? 'half a chip' : n === 1 ? '1 chip' : n === 1.5 ? 'a chip and a half' : `${n} chips`;
type Goal = Pick<Job, 'kind' | 'target' | 'dir' | 'goal' | 'secs'>;

export function inFull(j: Goal): string {
  const n = j.target ? stand(j.target).short : '';
  const how = j.dir === -1 ? `betting against ${n}` : j.dir === 1 ? `buying ${n}` : n ? `on ${n}` : 'on anything';
  switch (j.kind) {
    case 'profit':
      return `Win ${chips(j.goal)} or more ${how}, in one go.`;
    case 'lose':
      return `Lose ${chips(j.goal)} or more ${how}, in one go.`;
    case 'sellAt':
      return `Buy ${n}, and sell at ${j.goal}p or more.`;
    case 'room':
      return `Buy ${n}, and sell with room for ${j.goal} or fewer left in the boat.`;
    case 'hold':
      return j.target === 'candle'
        ? `Have ${chips(j.goal)} or more in ${n} when one goes out.`
        : `Have ${chips(j.goal)} or more in ${n} when it goes.`;
    case 'ruin':
      return `Ruin ${n} before the bell.`;
    case 'leave':
      return j.target ? `Don’t ruin ${n}. Anything else is fine.` : 'Don’t ruin anything.';
    case 'avoid':
      return `Don’t buy, short or ruin ${n}. At all.`;
    case 'only':
      return `Trade nothing but ${n}. Anything with Pip’s name painted on it counts.`;
    case 'richer':
      return 'Finish the day richer than you start it.';
    case 'park':
      return `Keep ${chips(j.goal)} or more in ${n} for ${j.secs} seconds, all told.`;
    case 'bursts':
      return `See ${j.goal} stalls go.`;
  }
}
/** The same thing in a few words, for when there's no time to read. */
export function inShort(j: Goal): string {
  const n = j.target ? stand(j.target).short : '';
  const how = j.dir === -1 ? `shorting ${n}` : j.dir === 1 ? `buying ${n}` : n ? `on ${n}` : 'in one go';
  switch (j.kind) {
    case 'profit':
      return `Win ${j.goal === 0.5 ? 'half' : j.goal} ${how}`;
    case 'lose':
      return `Lose ${j.goal} ${how}`;
    case 'sellAt':
      return `Sell ${n} at ${j.goal}p+`;
    case 'room':
      return `Sell with ${j.goal} seats or fewer`;
    case 'hold':
      return `Hold ${j.goal} as ${n === 'Candles' ? 'a candle goes out' : `${n} goes`}`;
    case 'ruin':
      return `Ruin ${n}`;
    case 'leave':
      return j.target ? `Don’t ruin ${n}` : 'Ruin nothing';
    case 'avoid':
      return `Hands off ${n}`;
    case 'only':
      return `Only ${n}`;
    case 'richer':
      return 'Finish richer';
    case 'park':
      return `Keep ${j.goal} in ${n}, ${j.secs}s`;
    case 'bursts':
      return `${j.goal} must go`;
  }
}
