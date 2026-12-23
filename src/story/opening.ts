/**
 * The opening, played at your own desk with the lights cut off: a ship you can't afford, one candle, and then the sea stands up.
 * Add, cut or reorder here. It waits at `buy` and at `out` until you press. What the candle fetches is the money you start with.
 */
import type { Line } from './director';

export interface Card {
  line?: Line;
  seconds: number;
  /** How far out of the sea it is by now. See story/world.ts. */
  god: number;
  sound?: string;
  /** Everything jumps. */
  shake?: number;
  /** Nothing happens until you buy the candle. */
  buy?: boolean;
  /** The candle is worth more by the second. */
  soar?: boolean;
  /** It's smoking. Nothing happens until you get out. */
  out?: boolean;
  /** The lights come back on, and so does everything else. */
  back?: boolean;
}

export const OPENING: Card[] = [
  {
    line: { who: 'mags', text: 'They’ve cut us off. This is the final demand. It’s *very* final.' },
    seconds: 3.8,
    god: -0.3,
  },
  {
    line: { who: 'oswin', text: 'There’s a ship out! It’s only five million pounds a *seat*!' },
    seconds: 3.8,
    god: -0.3,
  },
  { line: { who: 'mags', text: 'We’ve got forty pence, Oswin. And your candle.' }, seconds: 3.4, god: -0.3 },
  { line: { who: 'penny', text: 'I have added it up. It did not take long.' }, seconds: 3, god: -0.3 },
  {
    line: { who: 'oswin', text: 'The sea’s standing up! Does it *normally* stand up?' },
    seconds: 3.4,
    god: 0.42,
    sound: 'moan',
    shake: 12,
  },
  {
    line: { who: 'mags', text: 'Everybody’s going to want a candle. Put it on. *All* of it.' },
    seconds: 0,
    god: 0.42,
    buy: true,
  },
  { line: { who: 'mags', text: 'Don’t touch it. Don’t *breathe* on it.' }, seconds: 4.4, god: 0.36, soar: true },
  { line: { who: 'mags', text: 'It’s smoking! Get out! *Out!*' }, seconds: 0, god: 0.36, out: true },
  {
    line: { who: 'oswin', text: 'A hundred thousand pounds! We’re *back*!' },
    seconds: 3.2,
    god: 0.3,
    back: true,
    sound: 'jackpot',
    shake: 16,
  },
];
/** Under the title, once it lands. */
export const PREMISE = 'Seven days. One ship. Three of you.';
/** What the candle cost, in pounds. */
export const CANDLE = 0.4;
