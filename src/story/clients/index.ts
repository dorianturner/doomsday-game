/** Everybody who can turn up in the waiting room. One file each. To add one: copy a file, add its id to sim/types.ts, list it here. */
import { crumb } from './crumb';
import { hoshino } from './hoshino';
import { pellow } from './pellow';
import { pip } from './pip';
import { thrupp } from './thrupp';
import { vane } from './vane';
import type { Client, ClientId, Visit } from './types';

export * from './types';
export const CLIENTS: Client[] = [pellow, hoshino, pip, crumb, thrupp, vane];
export const client = (id: ClientId): Client => CLIENTS.find((c) => c.id === id)!;
/** Who comes on which day is decided by the visits themselves, so the two can never disagree. */
export const visitOn = (id: ClientId, day: number): Visit | undefined => client(id).visits.find((v) => v.day === day);
export const visitors = (day: number): ClientId[] => ORDER[day - 1].filter((id) => visitOn(id, day));
/** The order they sit in. The second and third can see what you have already signed. */
const ORDER: ClientId[][] = [
  ['hoshino', 'pellow'],
  ['pip', 'thrupp', 'pellow'],
  ['crumb', 'hoshino', 'thrupp'],
  ['vane', 'pellow', 'crumb'],
  ['pip', 'thrupp', 'vane'],
  ['hoshino', 'crumb', 'pip'],
  ['thrupp', 'pellow', 'crumb'],
  ['pip', 'hoshino', 'vane'],
  ['crumb', 'hoshino', 'thrupp'],
  ['pip', 'pellow', 'vane'],
];
