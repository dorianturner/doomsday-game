/** One scale for everybody: clients, colleagues, and the powers behind them. */
export type Mood = 0 | 1 | 2 | 3;
export const FURIOUS = 0;
export const CROSS = 1;
export const FINE = 2;
export const FOND = 3;
export const shift = (m: Mood, by: number): Mood => Math.max(0, Math.min(3, m + by)) as Mood;

/**
 * A client's feelings are counted in promises: one up for each you keep, one down for each you break, and nothing for saying no.
 * Two up and they're a friend. Two down and they're coming for you.
 */
export const BEST = 3;
export const WORST = -2;
export const moodOf = (bond: number): Mood => (bond >= 2 ? FOND : bond >= 0 ? FINE : bond > WORST ? CROSS : FURIOUS);
