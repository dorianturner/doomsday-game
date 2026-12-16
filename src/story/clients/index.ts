/** Everybody who can turn up in the waiting room. One file each. To add one: copy a file, add its id in types.ts, list it here. */
import { pellow } from './pellow';
import { hoshino } from './hoshino';
import { pip } from './pip';
import { crumb } from './crumb';
import { thrupp } from './thrupp';
import { vane } from './vane';
import type { Client, ClientId } from './types';

export * from './types';
export const CLIENTS: Client[] = [pellow, hoshino, pip, crumb, thrupp, vane];
export const client = (id: ClientId): Client => CLIENTS.find((c) => c.id === id)!;
