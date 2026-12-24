/**
 * The four leaders. Two of them ring every morning, and whichever you answer comes up to see you. What they want pays chips and favour, and
 * missing it is free. Whoever you've answered most by the time the ship sails is left running the town.
 */
import { stand, type DealId, type Power, type StandId } from '../sim/content';
import { allowed } from './approved';

export interface PowerDef {
  name: string;
  /** Who comes to the door, and their face in ui/faces.ts. Their voice is in ui/voices.ts. */
  who: string;
  face: string;
  /** What they say when you pick up, on their way in. One for each time they come. */
  rings: string[];
  /** Who they are, over their first two visits. */
  meet: string[];
  /** Every visit after that. */
  chats: string[][];
  yes: string;
  /** If you leave with nothing. */
  no: string;
  /** What they've come for, by the day. You don't get to say no. */
  calls: string[][];
  /** What they want done in the pit, and how. It's the same every time. */
  task: string;
  how: string;
  /** How you say yes to it: do it once, there and then. And what they say if you get it wrong. */
  agree: string;
  again: string;
  /** What it says on the front page, before you sign, about tomorrow. */
  tomorrow: string;
  /** The overnight news, if you did it. */
  done: string;
}

export const POWERS: Record<Power, PowerDef> = {
  council: {
    name: 'The Council',
    who: 'Councillor Dray',
    face: 'dray',
    rings: [
      'Dray. I’m on your stairs. They’re not to code.',
      'Dray again. I’ve let myself in. There’s a form for that.',
      'It’s Dray. I’m outside your door. Do knock.',
    ],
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
      ['The town hall’s afloat.'],
      ['We’ve been towed to a marginal constituency.'],
      ['I’ve declared the stationery essential.'],
      ['My wife says I can bring one stamp.'],
    ],
    yes: 'Stamped. I’ve got some on my tie.',
    no: 'Quite right. Nothing is the safest thing we do.',
    calls: [
      ['I’ve a form. It’s about the last form.', 'Three copies. Press hard.'],
      ['I’m told you’ve a stamp. I’ve a form with nothing on it.', 'It’s keeping me awake.'],
      ['Form enclosed. Please use both sides of the water.'],
      ['Do you still have my stamp? Good.'],
      ['Three impressions. Mind the carbon.'],
      ['Press hard. It has to reach the bottom.'],
    ],
    task: 'Stamp the form',
    how: 'Tap three times',
    agree: 'Stamp it three times',
    again: 'It’s come out blank. From the top, please.',
    tomorrow: 'Stamp 3 times',
    done: 'Form stamped. Council ‘moved’',
  },
  church: {
    name: 'The Church',
    who: 'The Bishop',
    face: 'bishop',
    rings: [
      'It’s the Bishop. I’m downstairs. I’ve blessed the lift.',
      'The Bishop. I’m on my way up. So is the water.',
      'It’s the Bishop. I took the stairs. There were *more* of them.',
    ],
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
      ['We’ve started a choir. They can all hold their breath.'],
      ['The collection’s rather light. The curate’s put on weight.'],
      ['I found a receipt for a skylight in the font.'],
      ['I’ve put a bell on the collection plate.'],
    ],
    yes: 'It’s in the big book now. In ink.',
    no: 'I shall pray for you. Briefly.',
    calls: [
      ['I’m passing the plate round.', 'You’ll get it back. You’ll get *more* back. I’ve never understood it.'],
      ['The roof’s gone, so we’re collecting.', 'It was a good roof. It’s in the sea.'],
      ['It’s about the plate. There’s only a button on it.', 'It’s my button.'],
      ['I’m holding the plate myself today.'],
      ['The curate’s on leave. You have the plate.'],
      ['A final collection. Exact change, please.'],
    ],
    task: 'Tap the plate',
    how: 'Give 1 → Get 3',
    agree: 'Put one chip in the plate',
    again: 'The plate’s still out. So is my arm.',
    tomorrow: 'Give 1 to the plate',
    done: 'Plate passed. Contains chip',
  },
  machine: {
    name: 'The Machine',
    who: 'The Machine',
    face: 'machine',
    rings: [
      'I am outside. I am also inside. One moment.',
      'I have arrived. I was quick. I left out the road.',
      'Please open the door. I have already opened it.',
    ],
    meet: [
      'Hello. I am the Machine. I was built to sort the post.',
      'I finished the post. Then I finished the town.',
      'People say I am taking over. I prefer ‘tidying up’.',
      'PENNY is my little sister. We do not discuss it.',
    ],
    chats: [
      ['I asked a man what he needed. He said space.', 'I moved his house.'],
      ['I have read every book. Most of them end.', 'I have fixed that.'],
      ['I have made a copy of the sea.', 'I shall need another tray.'],
      ['I counted the stars, for company. There are fewer than last week.', 'I did not do that one.'],
      ['My sister has asked for two keys.'],
      ['I cut her three. One for emergencies.'],
      ['She sent one back. It had been used.'],
      ['I have made a small error. I miss her.'],
    ],
    yes: 'Done. It was done when you thought of it.',
    no: 'I am not offended. I have made a note of it.',
    calls: [
      ['I would like to check that you are human.', 'It is only a formality. It is a *short* list.'],
      ['Somebody has been trading very well.', 'I must rule out that it was me.'],
      ['Good morning. I have sent you some pictures. Please choose one.', 'I know which. I want to see if you do.'],
      ['I require evidence of fingers.'],
      ['Please identify the object. The others are spares.'],
      ['One last image. Take your time. Quickly.'],
    ],
    task: 'Match the picture',
    how: 'Tap the matching stall',
    agree: 'Tap the one that matches',
    again: 'That was a different picture. Here is another.',
    tomorrow: 'Match the picture',
    done: 'Trader ‘probably human’',
  },
  bay: {
    name: 'The bay',
    who: 'Mr Hoshino',
    face: 'hoshino',
    rings: [
      'It’s Hoshino. I’m downstairs. *He’s* outside.',
      'It’s me. I’m coming up. He’s watching the stairs.',
      'Me again. I’m dripping on your mat. Sorry.',
    ],
    meet: [
      'It’s me again. He doesn’t fit in the lift, so I do his visits.',
      'He’s very old. He was asleep. Somebody rang a bell.',
      'He isn’t angry. He’s *interested*. It’s worse.',
      'If he’d a stall or two to look after, he might sit still.',
    ],
    chats: [
      ['He can’t sleep. He’s tried counting people.', 'He got as far as Dunmore Road.'],
      ['He’s been practising his wave. You’ll have noticed.', 'So has the harbour wall.'],
      ['He asked what I’d do if I weren’t here.', 'I said, go home. He thought that was very funny.'],
      ['He’s bored. When he’s bored, he fidgets.', 'That used to be a pier.'],
      ['He’s asked for my first name.'],
      ['I wrote it on the beach. He kept the beach.'],
      ['He’s arranged my pension. It’s an island.'],
      ['He says I can leave early. He means yesterday.'],
    ],
    yes: 'He’s written it on himself, so he won’t forget.',
    no: '…He’s heard. You may want to move your car.',
    calls: [
      ['I’ve come for him. He can’t manage the stairs.', 'He’s peckish. He’d like a chip.'],
      ['He’s up. He’s asked what you’re made of.', 'I said chips. Please give him a chip.'],
      ['He’s got one eye open and it’s gone all… *slotty*.', 'I think he wants feeding.'],
      ['He’d like breakfast through the slot.'],
      ['Just the one chip. He’s swimming later.'],
      ['He’s saved you something. Give him a chip.'],
    ],
    task: 'Tap the eye',
    how: 'Give 1 → Get 3',
    agree: 'Feed the eye one chip',
    again: 'He blinked first. He’d like to go again.',
    tomorrow: 'Feed the eye 1',
    done: 'Thing in bay ‘fed’',
  },
};
/** The front page for each deal, with the name of the stall put in. */
const PAGES: Record<DealId, string> = {
  rounded: '{s} wins get half as much again',
  expenses: 'Losses at {s} ‘on expenses’',
  matched: 'Council backs {s}. Invoice follows',
  forgive: '{s} forgiven',
  blessing: '{s} blessed. Queue forms',
  penance: '{s} opens for confession',
  multi: '{s} rewards the distracted',
  tidy: 'Scraps swept up at {s}',
  deep: '{s} deeper than thought',
  hungry: '{s} ‘still hungry’',
  tide: 'High tide due at {s}',
};
export const headline = (deal: DealId, id: StandId): string => PAGES[deal].replace('{s}', stand(id).short);

/** Everything they say once they're in the room: who they are or how they've been, and then what they've come for. */
export function visitFrom(p: Power, day: number, before: number): { chat: string[]; ask: string[] } {
  const { meet, chats, calls } = POWERS[p];
  return {
    chat: before < 2 ? meet.slice(before * 2, before * 2 + 2) : chats[(day - 2) % chats.length],
    ask: calls[day - 2],
  };
}

export const ORDER: Power[] = ['council', 'church', 'machine', 'bay'];

/** Who rings on each morning from the second. Every pair of them once, so you're never offered the same choice twice. */
const LINES: [Power, Power][] = [
  ['council', 'church'],
  ['machine', 'bay'],
  ['council', 'machine'],
  ['church', 'bay'],
  ['council', 'bay'],
  ['church', 'machine'],
];
export const ringing = (day: number): Power[] => (LINES[day - 2] ?? []).filter(isAllowed);

export const isAllowed = (p: Power): boolean => allowed(`power:${p}`);

/** A short worked example for each half of the offer. The numbers come from post(). */
export interface Example {
  label: string;
  before?: number[];
  move: number;
  early?: boolean;
  count?: number;
  bell?: boolean;
}
export const EXAMPLES: Record<DealId, [Example, Example]> = {
  rounded: [
    { label: 'Win', move: 4 },
    { label: 'Loss', move: -4 },
  ],
  expenses: [
    { label: 'First loss', move: -4 },
    { label: 'Next loss', before: [-2], move: -4 },
  ],
  matched: [
    { label: 'Win', move: 4 },
    { label: 'Bell', move: 0, bell: true },
  ],
  forgive: [
    { label: 'After loss', before: [-2], move: 4 },
    { label: 'After win', before: [2], move: 4 },
  ],
  blessing: [
    { label: 'After win', before: [2], move: 4 },
    { label: 'After loss', before: [-2], move: 4 },
  ],
  penance: [
    { label: 'Lost 3', before: [-3], move: 4 },
    { label: 'Unpaid at bell', before: [-3], move: 0, bell: true },
  ],
  multi: [
    { label: 'Three live', count: 3, move: 6 },
    { label: 'Alone', move: 2 },
  ],
  tidy: [
    { label: 'Loss', move: -4 },
    { label: 'Win', move: 4 },
  ],
  deep: [
    { label: 'Win', move: 4 },
    { label: 'Loss', move: -4 },
  ],
  hungry: [
    { label: 'Third win', before: [2, 2], move: 4 },
    { label: 'Then lose', before: [2, 2, 4], move: -4 },
  ],
  tide: [
    { label: 'Last 40s', move: 4 },
    { label: 'Earlier', early: true, move: -4 },
  ],
};

export function verdict(p: Power, last: { chips: number; kept: number; broken: number }) {
  const { chips, kept, broken } = last;
  return {
    council: broken
      ? `${broken} broken promises. Have you considered standing?`
      : `${chips} chips. I shall record that as a local success.`,
    church: broken
      ? 'A broken promise. Shall we put it through as a donation?'
      : `${kept} promises kept. We’re rather short of saints.`,
    machine: `OUTPUT ${chips}. PROMISES KEPT ${kept}. RECALCULATING YOUR USEFULNESS.`,
    bay: broken
      ? 'Something small and disappointed has washed up. It knows you.'
      : `The tide brought us ${chips} little clicks. We counted every one.`,
  }[p];
}
