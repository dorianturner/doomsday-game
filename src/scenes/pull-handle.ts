import { $, calm, clamp } from '../ui/dom';
import { clock } from '../ui/clock';
import { play } from '../ui/audio';
import { kick, view } from '../ui/view';

const SECONDS_TO_PULL = 1.1;

/** Makes the lever something you hold down, with your hand or the space bar. Letting go early lets it spring back. */
export function pullHandle(done: () => void): void {
  const l = $<HTMLButtonElement>('#lever');
  const grab = (e: Event): void => {
    e.preventDefault();
    if (!l.disabled) view.holding = true;
  };
  const release = (): void => void (view.holding = false);
  l.onpointerdown = (e) => {
    grab(e);
    try {
      l.setPointerCapture(e.pointerId);
    } catch {
      /* not a real pointer */
    }
  };
  l.onpointerup = l.onpointercancel = l.onblur = release;
  l.onkeydown = (e) => (e.key === ' ' || e.key === 'Enter') && grab(e);
  l.onkeyup = release;
  l.oncontextmenu = (e) => e.preventDefault();
  onPulled = done;
}
let onPulled: () => void = () => {};

export function updateHandle(dt: number): void {
  const arm = $('#arm');
  if (!arm) return;
  const before = view.pull;
  view.pull = clamp(view.pull + (view.holding ? dt / SECONDS_TO_PULL : -dt * 4));
  if (view.holding && Math.floor(view.pull * 16) !== Math.floor(before * 16)) {
    play('pull', view.pull);
    kick(2 + view.pull * 14);
  }
  const idle = !$<HTMLButtonElement>('#lever').disabled && !view.holding && !calm ? Math.sin(clock.now * 9) * 2.5 : 0;
  arm.setAttribute('transform', `translate(0 ${view.pull * 64}) rotate(${idle} 55 130)`);
  view.darkT = view.holding ? view.pull * 0.95 : 0;
  if (view.pull >= 1) onPulled();
}
