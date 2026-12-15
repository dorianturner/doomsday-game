/**
 * What carries over from one day to the next. Pure rules, plain JSON, no screens.
 * The day's rules (sim/) know nothing about this. This knows about them.
 */
import { night, type Day } from '../sim/day';
import { DAYS, type DayScript } from './days';

export const SAVE_VERSION = 1;
/** You never come back to an empty desk: Mags pawns something. Keeps a bad day from ending the story. */
export const PAWN = 300_000;

export interface DayResult {
  day: number;
  ending: string;
  profit: number;
  sabotages: number;
  flooded: boolean;
  contractsDone: number;
}

export interface Campaign {
  version: number;
  seed: number;
  /** 1 to 10. */
  day: number;
  bank: number;
  /** Things the cast should remember. Set them with `remember`, read them in lines and beats. */
  memory: Record<string, number>;
  history: DayResult[];
}

export const newCampaign = (seed: number): Campaign => ({
  version: SAVE_VERSION,
  seed,
  day: 1,
  bank: 1_000_000,
  memory: {},
  history: [],
});

export const script = (c: Campaign): DayScript => DAYS[c.day - 1];
export const isLastDay = (c: Campaign): boolean => c.day >= DAYS.length;
export const daySeed = (c: Campaign): number => (c.seed + c.day * 7919) | 0;
export const remember = (c: Campaign, key: string, by = 1): void => void (c.memory[key] = (c.memory[key] ?? 0) + by);

/** The exchange limits what you may put on the desk each day. The rest stays in the bank, so one bad lever pull costs a day and not the story. */
export const deskCash = (c: Campaign): number => Math.min(Math.max(c.bank, PAWN), script(c).setup.cash);
export const setupFor = (c: Campaign) => ({ ...script(c).setup, cash: deskCash(c) });

/** Banks the day's result. Call once, when the day is done. */
export function bankDay(c: Campaign, d: Day): void {
  const n = night(d);
  const profit = n.net - d.setup.cash;
  c.bank = Math.max(0, Math.max(c.bank, PAWN) + profit);
  c.history.push({
    day: c.day,
    ending: d.ending ?? 'home',
    profit,
    sabotages: d.sabotages,
    flooded: d.flooded,
    contractsDone: d.contracts.filter((k) => k.status === 'done').length,
  });
  remember(c, 'sabotages', d.sabotages);
  remember(c, 'shortedHarbour', d.shorted.harbour ?? 0);
  if (d.calls.includes('penny')) remember(c, 'pennyFavours');
  if (n.nameTaken) remember(c, 'oswinNameTaken');
  if (d.flooded) remember(c, 'floods');
  if (d.flooded && d.side === 'flood') remember(c, 'betOnFlood');
}

export const seatsAffordable = (c: Campaign, seatPrice: number): number =>
  Math.min(3, Math.floor(c.bank / seatPrice + 1e-6));

/** Moves on to tomorrow. Returns false if there isn't one. */
export function nextDay(c: Campaign): boolean {
  if (isLastDay(c)) return false;
  c.day++;
  return true;
}
