/** Speech bubbles and the mumbled voices. */
import { $, esc } from './dom';
import { after, clock } from './clock';
import { play } from './audio';

export type Who = 'mags' | 'oswin' | 'penny' | 'hoshino';
const PITCH: Record<Who, number> = { mags: 250, oswin: 430, penny: 640, hoshino: 170 };
export const bubs: Partial<Record<Who, { e: HTMLElement; end: number; talk: number }>> = {};

export function say(who: Who, text: string, seconds = 3.6): void {
  hush(who);
  mumble(PITCH[who], text);
  if (innerWidth < 720) hushAll();
  const e = document.createElement('div');
  e.className = 'bub';
  // *Stars* mean the voice goes up.
  e.innerHTML = esc(text).replace(/\*(.+?)\*/g, '<em>$1</em>');
  $('#bubs').append(e);
  bubs[who] = {
    e,
    end: clock.now + seconds,
    talk: clock.now + Math.min(seconds - 0.4, text.length * 0.045),
  };
}
export function hush(who: Who): void {
  bubs[who]?.e.remove();
  delete bubs[who];
}
/** Moves their mouth and makes their noise, when the words are already on the desk. */
export function mime(who: Who, text: string): void {
  say(who, text, 90);
  bubs[who]!.e.classList.add('silent');
}
export const hushAll = (): void => (Object.keys(bubs) as Who[]).forEach(hush);
export const expire = (): void => (Object.keys(bubs) as Who[]).forEach((k) => clock.now > bubs[k]!.end && hush(k));

/** The noise of somebody talking. */
export function mumble(pitch: number, text: string): void {
  for (let i = 0; i < Math.min(16, text.length / 3.4); i++) after(i * 0.085, () => play('blip', pitch));
}
