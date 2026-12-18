/** Game time for the presentation. Everything staged (pauses, count-ups, dialogue) runs on this, never on setTimeout, so it can be stepped in tests and filming. */
export const clock = { now: 0, manual: false };
// Only instructional loops run faster. Live warnings and mission windows use game time.
export const DEMO_SPEED = 2;
let queue: [number, () => void][] = [];

export const after = (seconds: number, run: () => void): void => void queue.push([clock.now + seconds, run]);
export const cancelAll = (): void => void (queue = []);

export function advance(dt: number): void {
  clock.now += dt;
  const due = queue.filter((e) => e[0] <= clock.now).sort((a, b) => a[0] - b[0]);
  if (!due.length) return;
  queue = queue.filter((e) => e[0] > clock.now);
  for (const [, run] of due) run();
}
