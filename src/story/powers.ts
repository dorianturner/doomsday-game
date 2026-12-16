/**
 * After hours. Four powerful people, each with their eye on two stalls. You choose who to spend the evening with before you
 * know what they'd do, and there's no going back. Then you pick one of two front pages, or neither. Tomorrow it's real, and
 * whoever lost out usually does something back.
 *
 * What a law does to a stall is in RULES (sim/content.ts), and is always true. Everything anybody says about it is here.
 */
import type { Power, StandId } from '../sim/content';
import { allowed } from './approved';

/** For a day, for good, or for good with a parade. It depends on how they feel about you. */
export type Far = 'notice' | 'law' | 'parade';
export interface PowerDef {
  name: string;
  /** Who comes to the door, their face in ui/faces.ts, and how low they mumble. */
  who: string;
  face: string;
  pitch: number;
  /** The first evening you spend with them. */
  meet: string[];
  /** Every one after that. */
  chats: string[][];
  yes: string;
  /** If you leave with nothing. */
  no: string;
  /** The front page, if you say yes. */
  laws: Record<StandId, string>;
}

export const POWERS: Record<Power, PowerDef> = {
  council: {
    name: 'The Council',
    who: 'Councillor Dray',
    face: 'dray',
    pitch: 150,
    meet: [
      'Councillor Dray. I’m in charge. You can tell by the hat.',
      'The sea came in on Monday without a permit.',
      'I’ve written to it. It ate the letter, and the postbox.',
      'I can change any rule in this town. Nobody’s ever asked for a *good* one.',
    ],
    chats: [
      ['I’ve had a letter from the public. It says ‘help’.', 'I’ve filed it under H.'],
      ['I’ve a stamp that says URGENT, and nothing to put it on.', 'I did my sandwich.'],
      ['We put the end of the world to a vote. It’s been deferred.', 'Two against. One of them was the sea.'],
      ['My hat blew off on the front. Something handed it back.', 'It had filled in the form.'],
    ],
    yes: 'Stamped. I’ve got some on my tie.',
    no: 'Quite right. Nothing is the safest thing we do.',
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
    who: 'The Bishop',
    face: 'bishop',
    pitch: 120,
    meet: [
      'I’m the Bishop. Do sit. Not there, that’s a relic.',
      'Forty years I’ve said the end is nigh. Now it’s here, and they want a *refund*.',
      'There’s a real one in the bay now. It’s made things awkward at work.',
      'If they’d only believe in *something*. I’m not fussy. It could be a candle.',
    ],
    chats: [
      ['Attendance is up. They’re mostly sheltering.', 'I count them anyway.'],
      ['They asked me for a sign. I put one up. It says ‘No parking’.', 'It was very well attended.'],
      ['I dreamed I met my maker. He asked for a receipt.', 'I’ve started keeping them.'],
      ['I’ve blessed the fleet, and I’ve blessed the lifeboats.', 'Then I thought I’d better learn to swim.'],
    ],
    yes: 'It’s in the big book now. In ink.',
    no: 'I shall pray for you. Briefly.',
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
    who: 'The Machine',
    face: 'machine',
    pitch: 640,
    meet: [
      'Hello. I am the Machine. I was built to sort the post.',
      'I finished the post. Then I finished the town.',
      'People say I am taking over. I prefer ‘tidying up’.',
      'PENNY is my little sister. We do not discuss it.',
    ],
    chats: [
      ['I asked a man what he needed. He said space.', 'I moved his house.'],
      ['I have read every book. Most of them end.', 'I have fixed that.'],
      ['I have learned to paint. I am told it is *unsettling*.', 'I have painted that, too.'],
      ['I counted the stars, for company. There are fewer than last week.', 'I did not do that one.'],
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
    who: 'Mr Hoshino',
    face: 'hoshino',
    pitch: 170,
    meet: [
      'It’s me again. He doesn’t fit in the lift, so I do his evenings.',
      'He’s very old. He was asleep. Somebody rang a bell.',
      'He isn’t angry. He’s *interested*. It’s worse.',
      'If he’d a stall or two to look after, he might sit still.',
    ],
    chats: [
      ['He can’t sleep. He’s tried counting people.', 'He got as far as Dunmore Road.'],
      ['He’s been practising his wave. You’ll have noticed.', 'So has the harbour wall.'],
      ['He asked what I’d do if I weren’t here.', 'I said, go home. He thought that was very funny.'],
      ['He’s bored. When he’s bored, he fidgets.', 'That used to be a pier.'],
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
