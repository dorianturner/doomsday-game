/**
 * The waiting room. A visit is a short conversation that writes a contract:
 *
 *   1. They say what they want. The first line depends on how you treated them last time.
 *   2. You say one of three things. What you say decides which two deals they will offer.
 *   3. You pick a deal: push for more, scheme with them, or listen. Then the contract goes on the desk.
 *
 * Money is counted in chips, so a job is worth the same effort on day two and day nine.
 */
import type { ClientId, Dir, JobKind, Plan, StandId } from '../../sim/types';

export type { ClientId } from '../../sim/types';
export type Deal = 'push' | 'scheme' | 'listen';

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
  ask: { say: string; back: string; opens: [Deal, Deal] }[];
  /** They agree to pay a quarter more. */
  push: string;
  /** They make something happen in the Pit, and tell you when. It costs you two fifths of the pay. */
  scheme: { back: string; note: string; plan: Omit<Plan, 'tag'> };
  /** They let something slip. It is true. */
  listen: { back: string; note: string; plan?: Omit<Plan, 'tag'> };
  job: { kind: JobKind; target?: StandId; dir?: Dir; goal?: number; secs?: number; pays: number; title: string };
  yes: string;
  no: string;
  paper: { kept: PaperItem; broken: PaperItem; refused: PaperItem };
}
export interface Client {
  id: ClientId;
  name: string;
  about: string;
  /** How you put each deal to them. */
  deals: Record<Deal, string>;
  /** Said as they leave, if you refuse them when they're already cross. Something is going to happen in the Pit. */
  threat: string;
  /** What the sabotage is, in one line, for the strip above the stalls. */
  sabotage: string;
  /** Who they have an opinion about, and what they say if that person was looked after, or let down. */
  gossip: { about: ClientId; kept: string; broken: string };
  visits: Visit[];
}
