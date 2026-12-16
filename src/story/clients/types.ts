/**
 * The waiting room. Each client has three visits: the first, one after you kept your promise, and one after you didn't.
 * What they say next time depends on what you did in the pit, not on how polite you were.
 *
 * Money is a share of what's on the desk that day, so a job is worth the same effort on day two and day nine.
 */
import type { StandId } from '../../sim/content';
import type { JobKind, Wave } from '../../sim/day';
import type { PaperItem } from '../factions';

export type ClientId = 'pellow' | 'hoshino' | 'pip' | 'crumb' | 'thrupp' | 'vane';
export type Answer = 'yes' | 'collude' | 'lie' | 'no';

export interface Pitch {
  hello: string;
  /** Things you can ask. Each can be asked once. `pays` raises the fee. */
  asks: { say: string; back: string; pays?: number }[];
  job: { kind: JobKind; target?: StandId; goal: number; reward: number; title: string };
  /** They do something at a set time, and you know about it first. Pays less, because you'll make it back. */
  collude?: { offer: string; wave: Omit<Wave, 'tag'> & { headline: string }; note: string };
  kept: PaperItem;
  broken: PaperItem;
}
export interface Client {
  id: ClientId;
  name: string;
  about: string;
  replies: Record<Answer, string>;
  visits: { first: Pitch; kept: Pitch; broken: Pitch };
}
