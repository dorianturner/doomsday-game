/** Speech bubbles and the mumbled voices. */
import { $, esc } from './dom';
import { after, clock } from './clock';
import { play } from './audio';

export type Who = 'mags' | 'oswin' | 'penny' | 'hoshino' | 'visitor';
const PITCH: Record<Who, number> = { mags: 250, oswin: 430, penny: 640, hoshino: 170, visitor: 300 };
export const bubs: Partial<Record<Who, { e: HTMLElement; end: number; talk: number }>> = {};

/** Puts words in somebody's mouth. *Stars* mean the voice goes up. */
export function say(who: Who, text: string, seconds = 3.6, pitch = PITCH[who]): void {
  hush(who);
  mumble(pitch, text);
  if (innerWidth < 720) hushAll();
  const e = document.createElement('div');
  e.className = `bub ${who === 'visitor' ? 'beside' : ''}`;
  e.innerHTML = `<p>${esc(text).replace(/\*(.+?)\*/g, '<em>$1</em>')}</p>`;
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
export const hushAll = (): void => (Object.keys(bubs) as Who[]).forEach(hush);
export const expire = (): void => (Object.keys(bubs) as Who[]).forEach((k) => clock.now > bubs[k]!.end && hush(k));
/** 0 to 1: how open their mouth is. */
export const mouth = (who: Who): number =>
  bubs[who] && clock.now < bubs[who]!.talk ? Math.abs(Math.sin(clock.now * 17)) : 0;

/** The noise of somebody talking. */
function mumble(pitch: number, text: string): void {
  for (let i = 0; i < Math.min(16, text.length / 3.4); i++) after(i * 0.085, () => play('blip', pitch));
}
