/**
 * After hours. Four powerful people, each reached through a colleague, and each wanting to change one stall. Say yes to one.
 * Tomorrow it's real. Whoever they took it from usually does something back.
 *
 * What a law does to a stall is in RULES (sim/content.ts), and is always true. Everything anybody says about it is here.
 */
import type { Power, StandId } from '../sim/content';
import { allowed } from './approved';

/** For a day, for good, or for good with a parade. It depends on how they feel about you. */
export type Far = 'notice' | 'law' | 'parade';
export interface PowerDef {
  name: string;
  /** Who they ring through. */
  through: 'mags' | 'oswin' | 'penny' | 'hoshino';
  /** One line each time they ask. */
  asks: string[];
  yes: string;
  no: string;
  /** The front page, if you say yes. */
  laws: Record<StandId, string>;
}

export const POWERS: Record<Power, PowerDef> = {
  council: {
    name: 'The Council',
    through: 'mags',
    asks: [
      'Councillor Dray. He wants the sea to stop.',
      'Dray again. He’s had a letter. It says ‘help’.',
      'He’s got a stamp that says URGENT, and nothing to put it on.',
    ],
    yes: 'He’s stamped it. He’s stamped his tie.',
    no: 'I’ll say you’re at lunch. He respects lunch.',
    laws: {
      harbour: 'Tides cut to half-length',
      candle: 'Candles halved ‘for safety’',
      lemon: 'Lemonade must be licensed',
      miracle: 'Saint to wear harness',
      lifeboat: 'Lifeboats limited to ten ‘for comfort’',
      land: 'Thing to apply before each bite',
      machine: 'Council ‘finally captured’',
    },
  },
  church: {
    name: 'The Church',
    through: 'oswin',
    asks: [
      'It’s the Bishop! He wants a sign!',
      'The Bishop says people have stopped believing in things!',
      'He says it’s nearly the end, and he hasn’t done anything *big*!',
    ],
    yes: 'He’s writing it in the *big book*! In ink!',
    no: 'He’s gone very quiet! I think he’s kneeling!',
    laws: {
      harbour: 'Sea stops to listen',
      candle: 'Church orders taller candles',
      lemon: 'Lemonade ‘a sin’',
      miracle: 'Saint ‘believes in himself’',
      lifeboat: 'Lifeboats blessed',
      land: 'Thing says grace',
      machine: 'Machine paints holy works',
    },
  },
  machine: {
    name: 'The Machine',
    through: 'penny',
    asks: [
      'I have helped with everything. I would like something else to help.',
      'I asked a man what he needed. He said ‘space’. I moved his house.',
      'I have read every book. I would rather do some tidying.',
    ],
    yes: 'Done. It was done when you thought of it.',
    no: 'I am not offended. I have made a note of it.',
    laws: {
      harbour: 'Sea now pumped',
      candle: 'Candles now electric',
      lemon: 'Boy hires machine',
      miracle: 'Miracles get special effects',
      lifeboat: 'All luggage to be weighed',
      land: 'Map ‘now live’',
      machine: 'Machine speeds up',
    },
  },
  bay: {
    name: 'The bay',
    through: 'hoshino',
    asks: [
      'He’s bored. When he’s bored, he fidgets.',
      'He’d like to be *helpful*. I’ve asked him not to.',
      'He can’t sleep. He’s tried counting people.',
    ],
    yes: 'He’s written it on himself, so he won’t forget.',
    no: '…He’s heard. You may want to move your car.',
    laws: {
      harbour: 'Tides let out a size',
      candle: 'Candles damp',
      lemon: 'Lemonade ‘saltier’',
      miracle: 'Encore demanded',
      lifeboat: 'Lifeboats nibbled',
      land: 'Thing has seconds',
      machine: 'Machine paints the window',
    },
  },
};
export const ORDER: Power[] = ['council', 'church', 'machine', 'bay'];

/** Pip doesn't ring. On some nights he just turns up with a brush. */
export const PAINTED = [
  'Stall changes hands. It was paint',
  'Another stall ‘always was’ Pip’s',
  'Sign painted over again',
];

export const isAllowed = (p: Power): boolean => allowed(`power:${p}`);
