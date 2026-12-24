/** What happens overnight, one short film between each day and the next. Pictures are in ui/overnight.ts, under the same number. */
import type { ClientId } from '../sim/types';
import type { Campaign } from './campaign';
import { fateOf } from './endings';

export interface Shot {
  at: number;
  text?: string;
  sound?: string;
}
export interface Film {
  seconds: number;
  shots: Shot[];
  /** Whose window you go past at the end, if you've made a friend or an enemy of them. */
  window: ClientId;
}
export const FILMS: Film[] = [
  {
    seconds: 7.4,
    window: 'pellow',
    shots: [
      { at: 0.4, text: 'The sea came up the high street.' },
      { at: 0.9, sound: 'tide' },
      { at: 3.4, text: 'It used the crossing.', sound: 'ding' },
      { at: 5.2, sound: 'tide' },
    ],
  },
  {
    seconds: 7.4,
    window: 'pip',
    shots: [
      { at: 0.4, text: 'The last ship came in.' },
      { at: 1.6, sound: 'horn' },
      { at: 4, text: 'Everybody went down to look at it. Then at the prices.' },
    ],
  },
  {
    seconds: 8.4,
    window: 'thrupp',
    shots: [
      { at: 0.4, text: 'The last bus went home. So had the road.' },
      { at: 2.9, sound: 'thud' },
      { at: 3.1, sound: 'tide' },
      { at: 4.4, text: 'Oswin got off early, and came back to work.' },
    ],
  },
  {
    seconds: 7.8,
    window: 'crumb',
    shots: [
      { at: 0.4, text: 'It wasn’t looking at the town. It was waiting for somebody.' },
      { at: 1.8, sound: 'moan' },
      { at: 4.6, text: 'They’ve been shy about it for nine thousand years.', sound: 'amen' },
    ],
  },
  {
    seconds: 7.6,
    window: 'vane',
    shots: [
      { at: 0.4, text: 'They put the bunting up for the wedding.' },
      { at: 1.2, sound: 'ding' },
      { at: 4, text: 'It looked better when the street was dry.', sound: 'pop' },
    ],
  },
  {
    seconds: 8.4,
    window: 'hoshino',
    shots: [
      { at: 0.4, text: 'Nobody slept. The ship tried its engines.' },
      { at: 1.8, sound: 'boom' },
      { at: 4.2, text: 'It sails tomorrow.', sound: 'horn' },
    ],
  },
];
/** How long you look at somebody's window. */
export const WINDOW = 3.6;
export const WINDOWS: Record<ClientId, { good: string; bad: string }> = {
  pellow: { good: 'Mrs Pellow left a light on for you.', bad: 'Mrs Pellow has put your photo in the litter tray.' },
  pip: { good: 'Pip has named a flavour after you.', bad: 'Pip has been drawing you. With horns.' },
  thrupp: { good: 'Colonel Thrupp saluted your window. Twice.', bad: 'Colonel Thrupp has dug a trench. It faces you.' },
  crumb: { good: 'Father Crumb prayed for you. By name, and postcode.', bad: 'Father Crumb prayed *about* you.' },
  vane: { good: 'Sterling Vane has a bet on you. To win.', bad: 'Sterling Vane has a bet on you. To drown.' },
  hoshino: { good: 'Mr Hoshino asked it to mind your roof.', bad: 'Mr Hoshino gave it your address.' },
};
export interface Glimpse {
  who: ClientId;
  fate: 'good' | 'bad';
  text: string;
}
/** The film for the night just gone. The day has already turned over. */
export function overnight(c: Campaign): Film & { night: number; glimpse: Glimpse | null } {
  const night = c.day - 1;
  const film = FILMS[night - 1];
  const fate = fateOf(c, film.window);
  return {
    ...film,
    night,
    glimpse: fate === 'plain' ? null : { who: film.window, fate, text: WINDOWS[film.window][fate] },
  };
}
