/**
 * Pounds. They exist outside the pit only: you buy in with them in the morning, and get them back at the count.
 * Check any change with `npm run campaign`, which plays ten days as five kinds of player.
 */
import { TUNING } from '../sim/content';

/** What a chip is worth on each day, in pounds. You always buy in for the same number, so every one hurts more. */
export const CHIP = [20, 23, 26, 29, 32, 35, 38, 41, 44, 47].map((k) => k * 1000);
export const chipWorth = (day: number): number => CHIP[day - 1];
export const buyIn = (day: number): number => TUNING.chips * chipWorth(day);
/** The first ticket, the second and the third. They never change, so you always know what you're after. */
export const TICKETS = [5e6, 20e6, 61e6];
/** Nobody sells you one before this night. */
export const ON_SALE = 3;
