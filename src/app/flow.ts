/** Which screen is showing. Only one scene runs at a time, and each cleans up after itself. */
import { cancelAll } from '../ui/clock';
import { hushAll } from '../ui/talk';

export interface Scene {
  name: string;
  enter(): void;
  update?(dt: number): void;
  exit?(): void;
}

let current: Scene | null = null;

export function go(next: Scene): void {
  current?.exit?.();
  cancelAll();
  hushAll();
  current = next;
  next.enter();
}
export const updateScene = (dt: number): void => current?.update?.(dt);
export const sceneName = (): string => current?.name ?? '';
