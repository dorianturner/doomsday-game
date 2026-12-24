/** Saves the story in the browser. A desktop build can swap these three functions for files without touching anything else. */
import { upgrade, type Campaign } from '../story/campaign';

// The game's first name. Changing it would lose everybody's saves.
const KEY = 'thirty-days-left/campaign';

export function save(c: Campaign): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    /* private window or blocked storage: the game still plays, it just won't remember */
  }
}
export function load(): Campaign | null {
  try {
    return upgrade(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return null;
  }
}
export function clearSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}

/** Your best week, and who was stood on the wall last time. Kept apart from the story, so starting again doesn't lose it. */
export interface Finished {
  made: number;
  seats: number;
  thing: string;
}
const DONE = 'shorting-doomsday/finished';
export function past(): { best: Finished; stayed: string[] } | null {
  try {
    const p = JSON.parse(localStorage.getItem(DONE) ?? 'null');
    return p && typeof p.best?.made === 'number' && Array.isArray(p.stayed) ? p : null;
  } catch {
    return null;
  }
}
/** Seats first, then money. */
export function finished(now: Finished, stayed: string[]): void {
  const was = past()?.best;
  const better = !was || now.seats > was.seats || (now.seats === was.seats && now.made > was.made);
  try {
    localStorage.setItem(DONE, JSON.stringify({ best: better ? now : was, stayed }));
  } catch {
    /* nowhere to keep it */
  }
}
