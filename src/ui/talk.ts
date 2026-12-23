/** Speech bubbles and the mumbled voices. */
import { $, esc } from './dom';
import { after, clock } from './clock';
import { play } from './audio';
import { speech, type Syllable } from './voices';

export type Who = 'mags' | 'oswin' | 'penny' | 'hoshino' | 'visitor' | 'phone';
export const bubs: Partial<Record<Who, { e: HTMLElement; end: number; from: number; line: Syllable[]; id: number }>> =
  {};

/** Puts words in somebody's mouth. *Stars* mean the voice goes up. A visitor needs to say whose voice it is. */
export function say(who: Who, text: string, seconds = 3.6, voice: string = who): void {
  hush(who);
  const line = speech(voice, text);
  if (innerWidth < 720) hushAll();
  const e = document.createElement('div');
  e.className = `bub ${who === 'visitor' ? 'beside' : ''}`;
  e.innerHTML = `<p>${esc(text).replace(/\*(.+?)\*/g, '<em>$1</em>')}</p>`;
  $('#bubs').append(e);
  bubs[who] = {
    e,
    end: clock.now + seconds,
    from: clock.now,
    line,
    id: talk(voice, line),
  };
}
export function hush(who: Who): void {
  bubs[who]?.e.remove();
  // They stop talking when the bubble goes, not when they've finished.
  if (bubs[who]?.id === saying) (saying++, (quiet = clock.now));
  delete bubs[who];
}
export const hushAll = (): void => (Object.keys(bubs) as Who[]).forEach(hush);
export const expire = (): void => (Object.keys(bubs) as Who[]).forEach((k) => clock.now > bubs[k]!.end && hush(k));
/** 0 to 1: how open their mouth is. It opens on every syllable you hear, and shuts between them. */
export function mouth(who: Who): number {
  const b = bubs[who];
  if (!b) return 0;
  const t = clock.now - b.from;
  const s = b.line.findLast((q) => q.at <= t);
  return s && t < s.at + s.long ? Math.sin(((t - s.at) / s.long) * Math.PI) * (s.hard ? 1 : 0.85) : 0;
}

let saying = 0;
let quiet = 0;
/** Somebody's in the middle of a sentence, so the music leans back. */
export const talking = (): boolean => clock.now < quiet;

function talk(who: string, line: Syllable[], side = 0): number {
  const mine = ++saying;
  const end = line[line.length - 1];
  quiet = end ? clock.now + end.at + end.long : clock.now;
  for (const s of line)
    after(
      s.at,
      () => (side || saying === mine) && play(`say-${who}-${s.vowel}${s.start}${s.hard ? '!' : ''}`, s.up, side),
    );
  return mine;
}
/** The noise of somebody talking, in their own voice, without a bubble. */
export const mumble = (who: string, text: string, side = 0): void => void talk(who, speech(who, text), side);
