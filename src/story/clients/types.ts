/**
 * The waiting room. You click on somebody. They say what they want, and what they'll do to help if they like you. You take
 * the job or you refuse it. They say one more thing. That's all, for everybody, every time.
 *
 * Money is counted in chips, so a job is worth the same effort on day two and day nine.
 */
import type { ClientId, Dir, JobKind, Plan, StandId } from '../../sim/types';

export type { ClientId } from '../../sim/types';

export interface PaperItem {
  title: string;
  text: string;
}
export interface Visit {
  day: number;
  /** What they want. Said every time. */
  want: string;
  /** Said first, depending on what you did last time. Left out on a first visit. */
  after?: { kept: string; broken: string; refused: string };
  /** They make something happen in the Pit, and tell you when. Only if they're Fine or better. */
  help: { back: string; note: string; plan: Omit<Plan, 'tag'> };
  /** Something true they let slip once you've signed. */
  tip: string;
  job: { kind: JobKind; target?: StandId; dir?: Dir; goal?: number; secs?: number; pays: number; title: string };
  yes: string;
  no: string;
  paper: { kept: PaperItem; broken: PaperItem; refused: PaperItem };
}
export interface Client {
  id: ClientId;
  name: string;
  about: string;
  /** Said as they leave, if you refuse them when they're already cross. Something is going to happen in the Pit. */
  threat: string;
  /** What the sabotage is, in one line, for the strip above the stalls. */
  sabotage: string;
  /** Who they have an opinion about, and what they say if that person was looked after, or let down. */
  gossip: { about: ClientId; kept: string; broken: string };
  visits: Visit[];
}
