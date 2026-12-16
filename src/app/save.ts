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
