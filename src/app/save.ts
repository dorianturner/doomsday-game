/** Saves the story in the browser. A desktop build can swap these three functions for files without touching anything else. */
import { SAVE_VERSION, type Campaign } from '../story/campaign';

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
    const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Campaign | null;
    // When SAVE_VERSION goes up, convert old saves here and not by throwing them away.
    return c && c.version === SAVE_VERSION ? c : null;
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
