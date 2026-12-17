/** Speech bubbles and the mumbled voices. */
import { $, esc } from './dom';
import { after, clock } from './clock';
import { play } from './audio';
import { VOICES } from './voices';

export type Who = 'mags' | 'oswin' | 'penny' | 'hoshino' | 'visitor' | 'phone';
export const bubs: Partial<Record<Who, { e: HTMLElement; end: number; talk: number }>> = {};

/** Puts words in somebody's mouth. *Stars* mean the voice goes up. A visitor needs to say whose voice it is. */
export function say(who: Who, text: string, seconds = 3.6, voice: string = who): void {
  hush(who);
  mumble(voice, text);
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

/** The noise of somebody talking, in their own voice. It stops for breath, and it goes up for a question and down for a full stop. */
let saying = 0;
export function mumble(who: string, text: string, side = 0): void {
  const v = VOICES[who];
  if (!v) return;
  const mine = ++saying;
  const n = Math.max(2, Math.min(16, Math.round(text.length / 4)));
  const asks = /[?]\W*$/.test(text);
  let at = 0;
  for (let i = 0; i < n; i++) {
    const last = i >= n - 2;
    // The same line always sounds the same.
    const off = ((((text.charCodeAt((i * 3) % text.length) * 7 + i * 5) % 11) - 5) / 5) * v.wander;
    after(at, () => (side || saying === mine) && play(`say-${who}`, off + (last ? (asks ? 4 : -2) : 0), side));
    at += v.gap * ((i + 1) % v.breath ? 1 : 2.2);
  }
}
