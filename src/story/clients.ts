/**
 * Everybody who can turn up in the waiting room, and everything they say.
 *
 *   the first time: they introduce themselves, a bubble at a time
 *   after that: what came of last time, and how they are
 *   then always: what they want → you accept or refuse → they say one more thing
 *
 * A bubble is two or three short sentences at most, and there are never replies to pick from. The job is exact, and the info is true. `{t}` in the info becomes a time on the stopwatch.
 * To add somebody: put them here, their id in sim/types.ts, a face in ui/faces.ts and a voice in scenes/room.ts.
 */
import type { ClientId, Job, Plan } from '../sim/types';

export type { ClientId } from '../sim/types';
export type Outcome = 'kept' | 'broken' | 'refused';
export interface Visit {
  day: number;
  /** What came of what you did last time. Not needed on a first visit. */
  after?: Record<Outcome, string>;
  /** How things are with them. */
  life?: string;
  /** What they want. */
  says: string;
  yes: string;
  no: string;
  /** They make something happen in the Pit, and tell you when. Only if they aren't cross with you. */
  info: { text: string; plan: Omit<Plan, 'tag'> };
  job: Pick<Job, 'kind' | 'target' | 'dir' | 'goal' | 'secs' | 'pays'>;
  /** Tomorrow's paper. */
  kept: string;
  broken: string;
}
export interface Client {
  id: ClientId;
  name: string;
  about: string;
  /** What they say the first time you meet. */
  meet: string[];
  /** The headlines, if you turn them away. */
  snubbed: [string, string];
  /** What's across the screen when they come for you. */
  sabotage: string;
  visits: Visit[];
}

export const CLIENTS: Client[] = [
  {
    id: 'pellow',
    name: 'Mrs Pellow',
    about: 'Runs a guesthouse. Very good eggs.',
    meet: [
      'Mrs Pellow. I run the guesthouse on Dunmore Road.',
      'Four miles inland. Forty years of people asking me where the sea is.',
      'I’ve a gentleman in room six. He’s paid up till the end of the world.',
      'So that’s nearly sorted.',
    ],
    snubbed: ['Desk too busy for nice old lady', 'Nice old lady ‘remembers faces’'],
    sabotage: 'The man from room six is coming',
    visits: [
      {
        day: 1,
        says: 'I’d like a sea view. Make Harbour sink, dear.',
        yes: 'Lovely. I’ll order deckchairs.',
        no: 'Then I’ll stand on something.',
        info: { text: 'Tide comes in at {t}', plan: { id: 'harbour', at: 52, n: { dir: -1, len: 8 } } },
        job: { kind: 'win', target: 'harbour', dir: -1, goal: 1, pays: 2 },
        kept: 'Guesthouse gains sea view',
        broken: 'Guesthouse still inland',
      },
      {
        day: 2,
        after: {
          kept: 'I opened the curtains this morning, and there it was.',
          broken: 'I opened the curtains. It was next door’s bins.',
          refused: 'You said no, so I asked it myself. It was very good about it.',
        },
        life: 'Room two’s got a fish in. He’s paid for breakfast.',
        says: 'It’s in the dining room now. Could you push it back?',
        yes: 'I’ll keep you some soup. It’s mostly local.',
        no: 'Then I’ll serve fish.',
        info: { text: 'Tide goes out at {t}', plan: { id: 'harbour', at: 50, n: { dir: 1, len: 9 } } },
        job: { kind: 'win', target: 'harbour', dir: 1, goal: 1, pays: 2 },
        kept: 'Sea leaves dining room',
        broken: 'Soup now fish soup',
      },
      {
        day: 4,
        after: {
          kept: 'You got it out of the dining room. It took the good chairs.',
          broken: 'I served soup for nine. It was mostly sea.',
          refused: 'I moved the tables upstairs. The sea came too.',
        },
        life: 'The neighbours left in a hurry. They let me have it cheap.',
        says: 'I’ve bought the house next door. Get Harbour *up*, dear.',
        yes: 'I knew you’d see sense.',
        no: 'I’ll remember that.',
        info: { text: 'Tide goes out at {t}', plan: { id: 'harbour', at: 60, n: { dir: 1, len: 10 } } },
        job: { kind: 'win', target: 'harbour', dir: 1, goal: 1, pays: 2 },
        kept: 'Mrs Pellow buys the coast',
        broken: 'Mrs Pellow sells the coast, wet',
      },
      {
        day: 7,
        after: {
          kept: 'I’ve four houses now, thanks to you. Two are above water.',
          broken: 'I own a very wet house, dear. I think of you when I mop.',
          refused: 'I paid full price in the end. I’ve written that down.',
        },
        life: 'Room six came down for breakfast. He had everything.',
        says: 'I’ve a couple booked in. They’d like it *dark*.',
        yes: 'You’re a romantic.',
        no: 'Then they’ll shut their eyes. All nine.',
        info: { text: 'Today’s shortest candle at {t}', plan: { id: 'candle', at: 48, n: { wax: 5 }, mobs: 2 } },
        job: { kind: 'win', target: 'candle', dir: -1, goal: 1, pays: 2 },
        kept: 'Candles out ‘for romance’',
        broken: 'Couple kept awake by lighting',
      },
      {
        day: 10,
        after: {
          kept: 'They had a lovely evening. They’ve asked for the same candle.',
          broken: 'It was lit up like a shop. They held hands over each other’s eyes.',
          refused: 'They made do with a blanket. There were nine of them. It was a big blanket.',
        },
        life: 'The water’s at the second floor. I’ve put the eggs on the third.',
        says: 'I’m turning the guesthouse into a boat. Make boats look popular.',
        yes: 'Bless you. Wipe your feet.',
        no: 'I hope you can swim, dear.',
        info: { text: 'A boat starts over half full at {t}', plan: { id: 'lifeboat', at: 65, n: { aboard: 12 } } },
        job: { kind: 'room', target: 'lifeboat', goal: 3, pays: 3 },
        kept: 'Guesthouse floats',
        broken: 'Guesthouse sinks, eggs saved',
      },
    ],
  },
  {
    id: 'hoshino',
    name: 'Mr Hoshino',
    about: 'Regional Liaison to the thing in the bay. Hasn’t been home.',
    meet: [
      'Hoshino. I’m regional liaison to the thing in the bay.',
      'I used to be in stationery. There was a merger.',
      'I haven’t been home since Tuesday. I’m told it’s still Tuesday.',
      'He isn’t a monster. He’s a very *large* client.',
    ],
    snubbed: ['Liaison seen standing in corridor', 'Liaison still in corridor'],
    sabotage: 'His manager is coming to look',
    visits: [
      {
        day: 1,
        says: 'My manager would like to be worshipped. Candles, please.',
        yes: 'I’ll put it in the minutes. I *am* the minutes.',
        no: 'I’ll stand in the corridor.',
        info: { text: 'Everyone runs to Candles at {t}', plan: { id: 'candle', at: 60, n: { wax: 9 }, mobs: 3 } },
        job: { kind: 'win', target: 'candle', dir: 1, goal: 1, pays: 2 },
        kept: 'Thing in bay ‘pleased’',
        broken: 'Thing in bay ‘just disappointed’',
      },
      {
        day: 3,
        after: {
          kept: 'He was pleased on Monday. Eleven people felt it.',
          broken: 'Nobody worshipped him. He went quiet. Boats moved.',
          refused: 'I told him you were busy. He asked what busy tastes like.',
        },
        life: 'My wife’s sent me a photograph of my house. I’ve pinned it up.',
        says: 'He has plans on Sunday. He’d like *expensive* candles.',
        yes: 'I’ll stand further back this time.',
        no: 'He’ll think about you. I’m sorry.',
        info: { text: 'Today’s tallest candle at {t}', plan: { id: 'candle', at: 55, n: { wax: 18 }, mobs: 2 } },
        job: { kind: 'win', target: 'candle', dir: 1, goal: 2, pays: 2 },
        kept: 'Candles ‘priceless’',
        broken: 'Candles reduced to clear',
      },
      {
        day: 6,
        after: {
          kept: 'He loved the candles. He ate them.',
          broken: 'The candles were reasonably priced. I had to apologise in person.',
          refused: 'I bought one candle myself. He thanked me. He used the wrong name.',
        },
        life: 'They’ve given me a bigger desk. It’s in the water.',
        says: 'I’ve been promoted. He wants you to finish with ten chips.',
        yes: 'He says you’re promising. He thinks it’s a flavour.',
        no: 'Then I’ll draw the line up myself.',
        info: { text: 'He eats at {t}. The 4th bite may come back', plan: { id: 'land', at: 50, n: { sure: 3 } } },
        job: { kind: 'finish', goal: 10, pays: 2 },
        kept: 'Line goes up',
        broken: 'Line drawn on with ruler',
      },
      {
        day: 8,
        after: {
          kept: 'He’s had your ten chips framed. Then he ate the frame.',
          broken: 'He asked about the line. I said it was resting.',
          refused: 'I drew the line myself. He said it had feeling.',
        },
        life: 'He’s met somebody. There’s been humming.',
        says: 'He’s buying a ring. He’s paying in land.',
        yes: 'I’ll tell him from the car park.',
        no: 'He’ll propose with the weather.',
        info: { text: 'He eats at {t}. The 3rd bite may come back', plan: { id: 'land', at: 58, n: { sure: 2 } } },
        job: { kind: 'win', target: 'land', goal: 2, pays: 2 },
        kept: 'Ring bought. Coast smaller',
        broken: 'Proposal postponed, with hail',
      },
      {
        day: 9,
        after: {
          kept: 'She said yes. We felt it in the car park.',
          broken: 'He proposed with a lighthouse. She said yes anyway.',
          refused: 'He bought the ring himself. It’s most of a beach.',
        },
        life: 'I’ve been asked to give a speech. It has to be in whale.',
        says: 'It’s the wedding. Please don’t bet *against* anything.',
        yes: 'Thank you. I’ve brought my shoes.',
        no: 'I’ll unpack the shoes.',
        info: { text: 'Barry’s practised the one at {t}', plan: { id: 'miracle', at: 60, n: { odds: 0.75 } } },
        job: { kind: 'avoid', dir: -1, goal: 0, pays: 3 },
        kept: 'Man, 140, goes home',
        broken: 'Man, 140, stays late',
      },
    ],
  },
  {
    id: 'pip',
    name: 'Arthur Pip',
    about: 'Nine. Owns a lemonade stall, and a worrying amount of everything else.',
    meet: [
      'Arthur Pip. I’m nine. I’ve got a stall, and a board of directors.',
      'Two of them are bears. One’s a lawyer.',
      'I’m going to own everything by bedtime. Not *this* bedtime.',
    ],
    snubbed: ['Boy, 9, told no. Writes it down', 'Boy, 9, starts second list'],
    sabotage: 'Free lemonade. Everyone will leave',
    visits: [
      {
        day: 2,
        says: 'Put money on my lemonade, and *leave it there*.',
        yes: 'You’ll be safe in phase four.',
        no: 'What’s your full name?',
        info: { text: 'Pip does sums at {t}', plan: { id: 'lemon', at: 40, n: { odds: 0.8 }, s: { prop: 'sums' } } },
        job: { kind: 'park', target: 'lemon', goal: 2, secs: 15, pays: 2 },
        kept: 'Boy ‘has backers’',
        broken: 'Boy, 9, calls in loan',
      },
      {
        day: 5,
        after: {
          kept: 'You left the money in. Most grown-ups fiddle.',
          broken: 'You took the money out. The bears noticed.',
          refused: 'I didn’t need your money. I’ve bought my school.',
        },
        life: 'I’ve let my babysitter go. She got a very good package.',
        says: 'That man turns water into wine. That’s a *drinks company*.',
        yes: 'I’ve got lawyers looking at the sea, too.',
        no: 'I’ve drawn what happens to people who say no.',
        info: { text: 'Barry hasn’t practised the one at {t}', plan: { id: 'miracle', at: 35, n: { odds: 0.2 } } },
        job: { kind: 'win', target: 'miracle', dir: -1, goal: 1, pays: 2 },
        kept: 'Saint ‘just a man’, says boy',
        broken: 'Wine still free',
      },
      {
        day: 6,
        after: {
          kept: 'Barry cried. I gave him a lemonade. *Half* price.',
          broken: 'People still like free wine. I’ve had to have a lie down.',
          refused: 'I told Barry about you. We’re friends now. It’s *strategic*.',
        },
        life: 'I’ve got an office now. It’s got a slide.',
        says: 'People who leave can’t buy lemonade. Sink the boats.',
        yes: 'I said to Mummy that you’d say yes. She works for me.',
        no: 'I’m not angry. I’m nine.',
        info: { text: 'Heavy luggage from {t}', plan: { id: 'lifeboat', at: 70, n: { heavy: 1 } } },
        job: { kind: 'win', target: 'lifeboat', dir: -1, goal: 2, pays: 2 },
        kept: 'Lifeboats ‘overrated’',
        broken: 'Boats still floating',
      },
      {
        day: 8,
        after: {
          kept: 'The boats went down. Sales went up. That’s maths.',
          broken: 'The boats kept leaving. I waved. I was *charging* for waving.',
          refused: 'You like boats more than me. That’s all right. It’s written down.',
        },
        life: 'I’ve been sent to bed twice this week. I’ve bought the bed.',
        says: 'Today, lemonade is the only thing that matters.',
        yes: 'There’s a clause.',
        no: 'Everyone says no once.',
        info: {
          text: 'Pip gets his brush out at {t}',
          plan: { id: 'lemon', at: 30, n: { odds: 0.8 }, s: { prop: 'brush' } },
        },
        job: { kind: 'win', target: 'lemon', goal: 2, pays: 2 },
        kept: 'Lemonade now a currency',
        broken: 'Boy ‘reviewing’ friends',
      },
      {
        day: 10,
        after: {
          kept: 'Lemonade’s money now. You helped. You’re on the stamp.',
          broken: 'Everybody went back to money. I had to have a nap.',
          refused: 'Everyone said yes in the end, except you. I keep thinking about it.',
        },
        life: 'Mummy asked if I’d have friends on the ship. I said staff.',
        says: 'It’s the only boat. I want it to *stay* the only boat.',
        yes: 'You can sit near me. Not *next* to me.',
        no: 'Oh. …All right.',
        info: { text: 'Heavy luggage from {t}', plan: { id: 'lifeboat', at: 40, n: { heavy: 1 } } },
        job: { kind: 'win', target: 'lifeboat', dir: -1, goal: 2, pays: 3 },
        kept: 'One ship left. A boy owns it',
        broken: 'Other boats seen',
      },
    ],
  },
  {
    id: 'crumb',
    name: 'Father Crumb',
    about: 'A vicar. Has promised Sunday to two gods.',
    meet: [
      'Father Crumb. I’ve the little church on the hill.',
      'I prayed for a sign. Two of them turned up.',
      'They’re both very tall. They each think they’re the only one.',
      'I can’t say no to anybody. I’ve four dogs.',
    ],
    snubbed: ['Vicar turned away. Vicar apologises', 'Vicar apologises for last apology'],
    sabotage: 'The lights are going out',
    visits: [
      {
        day: 3,
        says: 'I’ve promised Sunday to two gods. Make the church look shut.',
        yes: 'Bless you. Either of them will.',
        no: 'I’ll say the roof fell in.',
        info: { text: 'A small crowd at Candles at {t}', plan: { id: 'candle', at: 28, n: { wax: 14 }, mobs: 1 } },
        job: { kind: 'win', target: 'candle', dir: -1, goal: 1, pays: 2 },
        kept: 'Church ‘shut for years’',
        broken: 'Two gods turn up',
      },
      {
        day: 4,
        after: {
          kept: 'They both thought it was shut. I was hiding in the organ.',
          broken: 'They met in the porch. There was a great deal of light.',
          refused: 'I said the roof fell in. One of them lifted it to check.',
        },
        life: 'I’ve been to the bottom of the garden to shout. It helps.',
        says: 'I’ve found a saint. He’s called Barry. Do back him.',
        yes: 'I’ll let him out of the font.',
        no: 'He’ll cry on the loaves.',
        info: { text: 'Barry’s practised the one at {t}', plan: { id: 'miracle', at: 35, n: { odds: 0.8 } } },
        job: { kind: 'win', target: 'miracle', dir: 1, goal: 1, pays: 2 },
        kept: 'Saint ‘quite good’',
        broken: 'Saint asks to be a plumber',
      },
      {
        day: 6,
        after: {
          kept: 'Barry did a loaf. He’s told everyone. It was a *good* loaf.',
          broken: 'Barry tried his best. We’re still finding fish.',
          refused: 'Barry asked if you didn’t like him. I said you were tired.',
        },
        life: 'One of the gods is staying with me. He’s under the stairs. And over them.',
        says: 'He’s eaten the organ. My flock would like to leave.',
        yes: 'I’ll mention you to whichever one’s listening.',
        no: 'Then I’ll part the car park.',
        info: { text: 'A boat starts nearly half full at {t}', plan: { id: 'lifeboat', at: 35, n: { aboard: 8 } } },
        job: { kind: 'room', target: 'lifeboat', goal: 4, pays: 2 },
        kept: 'Flock sails',
        broken: 'Flock damp',
      },
      {
        day: 7,
        after: {
          kept: 'The flock got away. They’ve sent a postcard. It’s damp.',
          broken: 'The flock are still here. They’re being brave, loudly.',
          refused: 'I parted the car park. We lost two bicycles.',
        },
        life: 'They’ve met, you know. Properly. They were *polite*.',
        says: 'They’d like some privacy, by candlelight. Nobody touch Candles.',
        yes: 'You’re very discreet.',
        no: 'Then I’ll stand in front, and hum.',
        info: { text: 'Barry’s practised the one at {t}', plan: { id: 'miracle', at: 50, n: { odds: 0.75 } } },
        job: { kind: 'avoid', target: 'candle', goal: 0, pays: 2 },
        kept: 'Two gods seen dining',
        broken: 'Two gods interrupted',
      },
      {
        day: 9,
        after: {
          kept: 'It went well. Nobody interrupted. The moon’s moved, slightly.',
          broken: 'Somebody made them jump. We don’t have a Thursday now.',
          refused: 'I hummed for three hours. They’ve asked me to do it again.',
        },
        life: 'They’ve asked me to marry them. To *each other*. I was relieved.',
        says: 'I’m doing the service. Make the church look *full*.',
        yes: 'I’ll cry now, and get it over with.',
        no: 'I’ll draw faces on the hymn books.',
        info: { text: 'Today’s tallest candle at {t}', plan: { id: 'candle', at: 45, n: { wax: 18 }, mobs: 2 } },
        job: { kind: 'win', target: 'candle', dir: 1, goal: 2, pays: 3 },
        kept: 'Church full. Some were people',
        broken: 'Hymn books ‘moved to tears’',
      },
    ],
  },
  {
    id: 'thrupp',
    name: 'Colonel Thrupp',
    about: 'Has a war laid on, and no enemy.',
    meet: [
      'Thrupp. Colonel. Four hundred men, nine tanks and a band.',
      'The Ministry sent me here to win a war. They didn’t say with whom.',
      'I’ve been round the town twice. Everyone’s *very* friendly.',
    ],
    snubbed: ['Colonel refused. Band plays anyway', 'Colonel refused. Band asked to stop'],
    sabotage: 'Incoming shell',
    visits: [
      {
        day: 2,
        says: 'I’ve a war, and no enemy. Stand near something that goes *bang*.',
        yes: 'Good man. I’ll have you shot last.',
        no: 'Pity. I’d hoped you’d be the enemy.',
        info: { text: 'Everyone charges Candles at {t}', plan: { id: 'candle', at: 30, n: { wax: 8 }, mobs: 3 } },
        job: { kind: 'hold', target: 'candle', goal: 2, pays: 3 },
        kept: 'Colonel wins war with candle',
        broken: 'Colonel seeks enemy',
      },
      {
        day: 3,
        after: {
          kept: 'Splendid bang. The men wept. The band played something.',
          broken: 'No bang. I had to shout it myself.',
          refused: 'I stood next to a kettle in the end. It was a good kettle.',
        },
        life: 'There’s a hedge on the east road. It won’t say what it wants.',
        says: 'Same again. Just be holding a candle when it goes.',
        yes: 'I’ll tell the hedge we’re busy.',
        no: 'Then it’s the hedge. God help us.',
        info: { text: 'Everyone charges Candles at {t}', plan: { id: 'candle', at: 78, n: { wax: 5 }, mobs: 3 } },
        job: { kind: 'hold', target: 'candle', goal: 1, pays: 2 },
        kept: 'Second candle defeated',
        broken: 'Colonel surrenders to hedge',
      },
      {
        day: 5,
        after: {
          kept: 'Two candles beaten. The Ministry’s sent a medal. It’s chocolate.',
          broken: 'The candle got away. The hedge saw.',
          refused: 'I went alone. The candle won.',
        },
        life: 'The hedge advanced four inches in the night. We never heard it.',
        says: 'I’ve surrendered to a hedge. It’s religious. Be nice to Barry.',
        yes: 'The hedge will be told. Slowly.',
        no: 'Then I’ll pack Kent.',
        info: { text: 'Barry’s practised the one at {t}', plan: { id: 'miracle', at: 60, n: { odds: 0.8 } } },
        job: { kind: 'avoid', target: 'miracle', dir: -1, goal: 0, pays: 2 },
        kept: 'Hedge ‘satisfied’',
        broken: 'Hedge takes Kent',
      },
      {
        day: 7,
        after: {
          kept: 'You were decent to Barry. The hedge has stopped leaning.',
          broken: 'You bet against Barry. The hedge has *flowered*. At me.',
          refused: 'The hedge asked who you were. I gave it next door’s address.',
        },
        life: 'I’m its second in command now. It’s a proper job.',
        says: 'The hedge outranks me. It’s afraid of fire.',
        yes: 'It’ll be pleased. It’ll *rustle*.',
        no: 'I’ll tell it you’re evergreen.',
        info: { text: 'Today’s tallest candle at {t}', plan: { id: 'candle', at: 28, n: { wax: 18 }, mobs: 2 } },
        job: { kind: 'avoid', target: 'candle', dir: 1, goal: 0, pays: 2 },
        kept: 'Hedge promoted',
        broken: 'Hedge singed',
      },
      {
        day: 9,
        after: {
          kept: 'No fires. It’s made me a wreath. I think that’s a compliment.',
          broken: 'Somebody bought candles. There’s been singeing.',
          refused: 'I told it you were evergreen. It wants to meet you.',
        },
        life: 'The men have taken up gardening. I’ve never seen them so frightened.',
        says: 'I’ve found an enemy at last! It’s a *wedding*.',
        yes: 'I’ll save you some cake.',
        no: 'Then I’ll stand at the back.',
        info: { text: 'Everyone charges Candles at {t}', plan: { id: 'candle', at: 75, n: { wax: 6 }, mobs: 3 } },
        job: { kind: 'hold', target: 'candle', goal: 2, pays: 3 },
        kept: 'Colonel defeats cake',
        broken: 'Colonel gives away bride',
      },
    ],
  },
  {
    id: 'vane',
    name: 'Sterling Vane',
    about: 'Your rival. Likes to watch.',
    meet: [
      'Vane. Sterling Vane. The glass building. You’ll have seen me looking down.',
      'I’ve watched you do this for years. It’s like watching a dog drive.',
      'I could buy you. I’d have to think what to do with you.',
    ],
    snubbed: ['Rival snubbed. Seen smiling at wall', 'Rival snubbed again. Wall smiles back'],
    sabotage: 'Vane is copying your biggest pile',
    visits: [
      {
        day: 4,
        says: 'I’ll pay you to *lose*. I just want to watch.',
        yes: 'I’ll bring a chair.',
        no: 'I’ll win anyway.',
        info: { text: 'Tide comes in at {t}', plan: { id: 'harbour', at: 45, n: { dir: -1, len: 9 } } },
        job: { kind: 'lose', target: 'harbour', goal: 1, pays: 3 },
        kept: 'Vane seen smiling',
        broken: 'Vane sells chair',
      },
      {
        day: 5,
        after: {
          kept: 'I enjoyed that enormously. I’ve told people.',
          broken: 'You *won*. I’d hired a cellist.',
          refused: 'You turned me down. I’ve had my lawyer read it to me twice.',
        },
        life: 'My windows have gone. The view’s better, if anything.',
        says: 'Two chips. In one go. I’m not a monster.',
        yes: 'I’ll bring opera glasses.',
        no: 'You’re no fun.',
        info: { text: 'He eats at {t}. The 1st bite may come back', plan: { id: 'land', at: 50, n: { sure: 0 } } },
        job: { kind: 'lose', goal: 2, pays: 4 },
        kept: 'Vane enjoys evening',
        broken: 'Vane sells hat',
      },
      {
        day: 8,
        after: {
          kept: 'I still think about that one. The little face you made.',
          broken: 'You couldn’t even lose properly. I’ve sold the hat.',
          refused: 'I’ve had to watch other people lose. It isn’t the same.',
        },
        life: 'I’ve let the staff go. I make my own coffee. It’s *brown*.',
        says: 'Everything I’ve left is in the Machine. Do something.',
        yes: 'I’m not going to thank you.',
        no: 'I’d have laughed, too.',
        info: { text: 'Pip does sums at {t}', plan: { id: 'lemon', at: 70, n: { odds: 0.9 }, s: { prop: 'sums' } } },
        job: { kind: 'win', target: 'machine', goal: 1, pays: 2 },
        kept: 'Vane keeps shoes',
        broken: 'Vane sells shoes',
      },
      {
        day: 10,
        after: {
          kept: 'The Machine paid out. I’ve still got shoes. I’m told that’s rare.',
          broken: 'The Machine had a bad day. I walked here. It’s a *long* way down.',
          refused: 'I lost the building. A boy bought it. He’s put in a slide.',
        },
        life: 'I came up in the lift with Oswin. He asked how I *was*.',
        says: 'I’d like to pay you to *win*. Just once.',
        yes: 'I’m rather nervous. How awful for you, every day.',
        no: 'Then I’ll just hope for you.',
        info: { text: 'He eats at {t}. The 4th bite may come back', plan: { id: 'land', at: 55, n: { sure: 3 } } },
        job: { kind: 'win', goal: 3, pays: 3 },
        kept: 'Vane claps',
        broken: 'Vane sells ticket',
      },
    ],
  },
];
export const client = (id: ClientId): Client => CLIENTS.find((c) => c.id === id)!;
/** Who comes on which day is decided by the visits themselves, so the two can never disagree. */
export const visitOn = (id: ClientId, day: number): Visit | undefined => client(id).visits.find((v) => v.day === day);
/** The order they sit in. The second and third can see what you have already signed. */
const SEATS: ClientId[][] = [
  ['hoshino', 'pellow'],
  ['pip', 'thrupp', 'pellow'],
  ['crumb', 'hoshino', 'thrupp'],
  ['vane', 'pellow', 'crumb'],
  ['pip', 'thrupp', 'vane'],
  ['hoshino', 'crumb', 'pip'],
  ['thrupp', 'pellow', 'crumb'],
  ['pip', 'hoshino', 'vane'],
  ['crumb', 'hoshino', 'thrupp'],
  ['pip', 'pellow', 'vane'],
];
export const visitors = (day: number): ClientId[] => SEATS[day - 1].filter((id) => visitOn(id, day));
