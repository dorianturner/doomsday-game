/** One scale for everybody: clients, colleagues, and the powers behind them. */
export type Mood = 0 | 1 | 2 | 3;
export const FURIOUS = 0;
export const CROSS = 1;
export const FINE = 2;
export const FOND = 3;
export const MOODS = ['Furious', 'Cross', 'Fine', 'Fond'] as const;
export const shift = (m: Mood, by: number): Mood => Math.max(0, Math.min(3, m + by)) as Mood;
