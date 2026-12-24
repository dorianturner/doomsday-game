/** Keeps the picture moving on a slow machine, by drawing it with fewer pixels. */
import { setGrain } from './ink';
import { size } from './scene';

const STEPS = [1, 0.75, 0.6];
/** Two seconds at a time, and anything slower than about forty-five a second is too slow. */
const LOOK = 2;
const SLOW = 1 / 45;
let step = 0,
  sum = 0,
  before = 0,
  settled = false;
const seen: number[] = [];

function use(i: number): void {
  step = i;
  setGrain(STEPS[i]);
  size();
}
/**
 * Told how long every frame really took. It goes by the middle one, so a single hitch never costs you any sharpness. If fewer
 * pixels didn't help, they weren't the trouble, and it puts them back.
 */
export function pace(dt: number): void {
  // A gap this long is somebody looking at another tab.
  if (settled || dt <= 0 || dt > 0.25) return;
  sum += dt;
  seen.push(dt);
  if (sum < LOOK) return;
  const took = seen.sort((a, b) => a - b)[seen.length >> 1];
  seen.length = sum = 0;
  if (before && took > before * 0.87) {
    use(step - 1);
    settled = true;
  } else if (took > SLOW && step < STEPS.length - 1) {
    before = took;
    use(step + 1);
  } else before = 0;
}
