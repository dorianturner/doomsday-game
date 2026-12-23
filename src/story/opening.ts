/**
 * The opening, played at your own desk: an ordinary morning, one candle, and then the sea stands up. Add, cut or reorder here.
 * It waits at `buy` until you do. What the candle fetches is the money you start the story with.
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
}

export const OPENING: Card[] = [
  { line: { who: 'mags', text: 'One candle, forty pence. That’s us for the day.' }, seconds: 3.2, god: -0.3 },
  {
    line: { who: 'oswin', text: 'The sea’s standing up! Does it *normally* stand up?' },
    seconds: 3.4,
    god: 0.42,
    sound: 'moan',
    shake: 12,
  },
  { line: { who: 'mags', text: 'Well? People will want candles. *Buy* it.' }, seconds: 0, god: 0.42, buy: true },
  { line: { who: 'penny', text: 'The world is ending. We are up.' }, seconds: 3.4, god: 0.3, soar: true },
];
/** Under the title, once it lands. */
export const PREMISE = 'Seven days. One ship. Three of you.';
/** What the candle cost, in pounds. */
export const CANDLE = 0.4;
