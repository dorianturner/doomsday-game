/**
 * After hours. Four powerful people, and you spend the evening with one of them. Then you pick one of two front pages, or
 * neither. Both are the same deal, on a different stall, and it lasts a day or two.
 *
 * Each power has one deal: DEALS in sim/content.ts, which is always true. The morning after, they'd also like a moment of your
 * time. That's in sim/missions.ts, and it only ever does you good. Everything anybody says is here.
 */
import type { Power, StandId } from '../sim/content';
import { allowed } from './approved';

export interface PowerDef {
  name: string;
  /** Who comes to the door, and their face in ui/faces.ts. Their voice is in ui/voices.ts. */
  who: string;
  face: string;
  /** The first evening you spend with them. */
  meet: string[];
  /** Every one after that. */
  chats: string[][];
  yes: string;
  /** If you leave with nothing. */
  no: string;
  /** The front page, if you say yes. */
  pages: Record<StandId, string>;
}

export const POWERS: Record<Power, PowerDef> = {
  council: {
    name: 'The Council',
    who: 'Councillor Dray',
    face: 'dray',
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
    pages: {
      harbour: 'Harbour rounded up',
      candle: 'Half a candle ‘counts as one’',
      lemon: 'Lemonade measured generously',
      miracle: 'Near-miracles now count',
      lifeboat: 'Half a boat ‘basically a boat’',
      land: 'Coast rounded up to whole',
      machine: 'Unfinished art ‘finished’, says Council',
    },
  },
  church: {
    name: 'The Church',
    who: 'The Bishop',
    face: 'bishop',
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
    pages: {
      harbour: 'Sea forgiven',
      candle: 'Candles ‘deserve another chance’',
      lemon: 'Boy absolved. Boy asks what of',
      miracle: 'Barry forgiven in advance',
      lifeboat: 'Sunk boats pardoned',
      land: 'Thing in bay ‘meant well’',
      machine: 'Machine confesses, at length',
    },
  },
  machine: {
    name: 'The Machine',
    who: 'The Machine',
    face: 'machine',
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
    pages: {
      harbour: 'Harbour to get an assistant',
      candle: 'Assistant to hold your candle',
      lemon: 'Boy, 9, gets helpful box',
      miracle: 'Box to decide when miracles stop',
      lifeboat: 'Box to lower lifeboats',
      land: 'Box to hold the map',
      machine: 'Machine now assists itself',
    },
  },
  bay: {
    name: 'The bay',
    who: 'Mr Hoshino',
    face: 'hoshino',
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
    pages: {
      harbour: 'Harbour deeper than thought',
      candle: 'Candles stocked underwater',
      lemon: 'Lemonade now by the bucket',
      miracle: 'Bigger miracles, wetter saint',
      lifeboat: 'Lifeboats found bottomless',
      land: 'More land, all of it under',
      machine: 'Machine gets out of its depth',
    },
  },
};
export const ORDER: Power[] = ['council', 'church', 'machine', 'bay'];

export const isAllowed = (p: Power): boolean => allowed(`power:${p}`);
