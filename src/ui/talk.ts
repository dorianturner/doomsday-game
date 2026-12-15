/** Speech bubbles and the mumbled voices. */
import { $ } from './dom';
import { after, clock } from './clock';
import { play } from './audio';

export type Who = 'mags' | 'oswin' | 'penny' | 'line';
const PITCH: Record<Who, number> = { mags: 250, oswin: 430, penny: 640, line: 95 };
export const bubs: Partial<Record<Who, { e: HTMLElement; end: number; talk: number }>> = {};

export function say(who: Who, text: string, seconds = 3.6): void {
  hush(who);
  if (innerWidth < 720) hushAll();
  const e = document.createElement('div');
  e.className = 'bub';
  e.textContent = text;
  $('#bubs').append(e);
  const b = (bubs[who] = {
    e,
    end: clock.now + seconds,
    talk: clock.now + Math.min(seconds - 0.4, text.length * 0.045),
  });
  for (let i = 0; i < Math.min(16, text.length / 3.4); i++)
    after(i * 0.085, () => bubs[who] === b && play('blip', PITCH[who]));
}
export function hush(who: Who): void {
  bubs[who]?.e.remove();
  delete bubs[who];
}
export const hushAll = (): void => (Object.keys(bubs) as Who[]).forEach(hush);
export const expire = (): void => (Object.keys(bubs) as Who[]).forEach((k) => clock.now > bubs[k]!.end && hush(k));
