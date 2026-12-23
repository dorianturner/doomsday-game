/**
 * Everybody who can turn up in the waiting room, and everything they say.
 *
 *   the first time: they introduce themselves, a bubble at a time
 *   after that: what came of last time, and how they are
 *   then always: what they want → you accept or refuse → they say one more thing
 *
 * At the desk you do the job once, by hand, before they go (sim/handshake.ts). You can't fail it. They only say AGAIN.
 *
 * Each of them only ever wants one sort of thing, and it's theirs alone. It's the same every time they come, so it only has to be learned once. The numbers are in
 * MISSIONS (sim/content.ts), and how it works is in sim/missions.ts. Saying no costs you nothing. Keep two promises and they're
 * a friend, and that lasts. Break two, and they turn the same thing on you.
 *
 * A bubble is two or three short sentences at most, and there are never replies to pick from.
 * To add somebody: put them here, their id in sim/types.ts, a face in ui/faces.ts and a voice in ui/voices.ts.
 */
import type { ClientId, StandId } from '../sim/types';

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
  /** The overnight news. */
  kept: string;
  broken: string;
}
export interface Client {
  id: ClientId;
  name: string;
  about: string;
  /** Where they stand in the pit while you're working for them. Mrs Pellow follows the cat. Pip's is his own. */
  stall: StandId;
  /** What they say the first time you meet. */
  meet: string[];
  /** What being their friend gets you, from then on. */
  perk: string;
  /** What's across the screen when they've had enough of you. */
  foe: string;
  visits: Visit[];
}

export const CLIENTS: Client[] = [
  {
    id: 'pellow',
    name: 'Mrs Pellow',
    about: 'Runs a guesthouse. Very good eggs.',
    stall: 'harbour',
    meet: [
      'Mrs Pellow. I run the guesthouse on Dunmore Road.',
      'Four miles inland. Forty years of people asking me where the sea is.',
      'I’ve a gentleman in room six. He’s paid up till the end of the world.',
      'So that’s nearly sorted.',
    ],
    perk: 'Gerald sits by whichever stall starts next',
    foe: 'Get out or Gerald nicks a chip',
    visits: [
      {
        day: 1,
        says: 'Would you mind Gerald for me? He’s a cat. Trade wherever he sits.',
        yes: 'Lovely. He likes the company.',
        no: 'Never mind. I’ll put him in the oven. It’s off.',
        kept: 'Cat ‘had a nice time’',
        broken: 'Cat came home cold',
      },
      {
        day: 2,
        after: {
          kept: 'Gerald came home purring. He’s never purred.',
          broken: 'Gerald came home cold. He’s told the others.',
          refused: 'Gerald stayed in. He watched the sea come up the stairs.',
        },
        life: 'Room two’s got a fish in. He’s paid for breakfast.',
        says: 'He’s wandering more. It’s the damp. Same again, dear?',
        yes: 'You’re a love. He’s in the basket.',
        no: 'Then he can mind *me*.',
        kept: 'Cat seen smiling',
        broken: 'Cat lodges complaint',
      },
      {
        day: 7,
        after: {
          kept: 'He slept right through. I didn’t. I was watching him breathe.',
          broken: 'He’s been at the window, waiting for you. Not kindly.',
          refused: 'I’ve put him in the boat already. He’s steering.',
        },
        life: 'The water’s at the second floor. I’ve put the eggs on the third.',
        says: 'I’m turning the guesthouse into a boat. Mind the captain, would you?',
        yes: 'Bless you. Wipe your feet.',
        no: 'I hope you can swim, dear.',
        kept: 'Guesthouse floats, captained by cat',
        broken: 'Guesthouse sinks, cat unimpressed',
      },
    ],
  },
  {
    id: 'hoshino',
    name: 'Mr Hoshino',
    about: 'Regional Liaison to the thing in the bay. Hasn’t been home.',
    stall: 'harbour',
    meet: [
      'Hoshino. I’m regional liaison to the thing in the bay.',
      'I used to be in stationery. There was a merger.',
      'I haven’t been home since Tuesday. I’m told it’s still Tuesday.',
      'He isn’t a monster. He’s a very *large* client.',
    ],
    perk: 'The eye looks at whatever can’t wait',
    foe: 'Buy or Short costs 1 when it opens',
    visits: [
      {
        day: 1,
        says: 'When the eye says *PAUSE*, leave your trades alone.',
        yes: 'I’ll put it in the minutes. I *am* the minutes.',
        no: 'Then I’ll stand in front of it.',
        kept: 'Thing in bay sees nothing wrong',
        broken: 'Thing in bay ‘saw that’',
      },
      {
        day: 3,
        after: {
          kept: 'He said the office looked dead. It’s his highest praise.',
          broken: 'He saw you trade. He’s been asking what it did.',
          refused: 'I stood in front of the eye. I’ve gone a bit see-through.',
        },
        life: 'My wife’s sent me a photograph of my house. I’ve pinned it up.',
        says: 'He’s coming back. Same as before. Hands off when he opens.',
        yes: 'I’ll stand further back this time.',
        no: 'Then I’ll wave something shiny.',
        kept: 'Office ‘looked dead’, says thing',
        broken: 'Movement detected in office',
      },
      {
        day: 5,
        after: {
          kept: 'He blinked at you. That’s a promotion, for me.',
          broken: 'You moved. He moved. We lost a pier.',
          refused: 'I told him you were out. He looked out. There’s less out now.',
        },
        life: 'He’s met somebody. There’s been humming.',
        says: 'He’s bringing her to see the office. He’s told her how *still* you are.',
        yes: 'I’ll tell him from the car park.',
        no: 'I’ll say it’s a bank holiday.',
        kept: 'Couple enjoy perfectly still office',
        broken: 'Couple see hands',
      },
      {
        day: 6,
        after: {
          kept: 'She liked you. She said you’d make a lovely ornament.',
          broken: 'She asked if you were broken. I said yes.',
          refused: 'I showed her round myself. She ate the lift.',
        },
        life: 'I’ve been asked to give a speech. It has to be in whale.',
        says: 'It’s the wedding. They’ll both be watching. Nobody *fidgets* at a wedding.',
        yes: 'Thank you. I’ve brought my good shoes.',
        no: 'I’ll take the shoes off, then.',
        kept: 'Wedding goes off without a twitch',
        broken: 'Guest fidgets. Tide cancelled',
      },
    ],
  },
  {
    id: 'pip',
    name: 'Arthur Pip',
    about: 'Nine. Owns a lemonade stall, and a worrying amount of everything else.',
    stall: 'lemon',
    meet: [
      'Arthur Pip. I’m nine. I’ve got a stall, and a board of directors.',
      'Two of them are bears. One’s a lawyer.',
      'I’m going to own everything by bedtime. Not *this* bedtime.',
    ],
    perk: 'Two extra chips at the opening bell',
    foe: 'Free lemonade! Marked stalls fall',
    visits: [
      {
        day: 2,
        says: 'I slide a lemonade. You catch it at the *end* of the counter. Employees get three goes.',
        yes: 'Good. You’re an employee now.',
        no: 'Everyone says no once.',
        kept: 'Boy, 9, ‘runs whole desk’',
        broken: 'Boy, 9, lets trader go',
      },
      {
        day: 4,
        after: {
          kept: 'You caught them. Mummy doesn’t even put her hand out.',
          broken: 'I slid it perfectly. You were looking at the money.',
          refused: 'I slid it anyway. It’s still going. I’ve noted it.',
        },
        life: 'I’ve let my babysitter go. She got a very good package.',
        says: 'I’ve made more lemonade. I slide, and you catch. That’s a job.',
        yes: 'The bears are pleased.',
        no: 'I’m not angry. I’m nine.',
        kept: 'Trader waits tables for child',
        broken: 'Child ‘disappointed’',
      },
      {
        day: 5,
        after: {
          kept: 'I told the bears you’re *reactive*. It’s good.',
          broken: 'You were slow. I’ve had a word with your chair.',
          refused: 'I did it all myself. I had to stand on a box.',
        },
        life: 'I’ve been sent to bed twice this week. I’ve bought the bed.',
        says: 'I’ve got a hat now. It means we’re a chain. Same lemonade.',
        yes: 'It’s a test. Everything’s a test.',
        no: 'The gull said yes.',
        kept: 'Boy’s hat now legally binding',
        broken: 'Trader ignores hat',
      },
      {
        day: 7,
        after: {
          kept: 'You listened to the hat. Nobody listens to the hat.',
          broken: 'You didn’t look at the hat. It’s a *very* big hat.',
          refused: 'The gull left. It got a better offer.',
        },
        life: 'Mummy asked if I’d have friends on the ship. I said staff.',
        says: 'It’s the last day of business. I’ll point, and you’ll be *brilliant*.',
        yes: 'You can sit near me. Not *next* to me.',
        no: 'Oh. …All right.',
        kept: 'Boy, 9, retires undefeated',
        broken: 'Boy, 9, points at sea. Sea ignores him',
      },
    ],
  },
  {
    id: 'crumb',
    name: 'Father Crumb',
    about: 'Keeps the parish accounts. Both sets.',
    stall: 'miracle',
    meet: [
      'Father Crumb. St Jude’s, up the hill.',
      'We’re collecting for a new roof.',
      'My old one leaks terribly.',
      'The church? Oh, that’s lead.',
    ],
    perk: 'Your first lost chip each day comes back',
    foe: 'Lightning. Marked stalls fall',
    visits: [
      {
        day: 3,
        says: 'Tap the plate while the Bishop’s looking away. Twice. Let it fill a bit.',
        yes: 'I’ll give him the long hymn.',
        no: 'I shall have to kneel on the damp bit.',
        kept: 'Vicar gets skylight',
        broken: 'Bishop counts fingers',
      },
      {
        day: 4,
        after: {
          kept: 'The skylight’s lovely. I can see the church.',
          broken: 'He asked why the plate was warm.',
          refused: 'I put a bucket under it. We’re collecting in that.',
        },
        life: 'There are two gods now. I’ve registered as a branch.',
        says: 'Two collections. One apiece. Neither need know about the other.',
        yes: 'I’ve had a second pocket put in.',
        no: 'Perhaps they’ll take a cheque.',
        kept: 'Parish income doubles. Accounts unchanged',
        broken: 'Two gods request identical receipts',
      },
      {
        day: 6,
        after: {
          kept: 'They’ve both thanked me for the same candlestick.',
          broken: 'I’ve been asked to produce a book. Any book.',
          refused: 'Neither of them banks locally.',
        },
        life: 'They’ve asked me to marry them. To *each other*. I was relieved.',
        says: 'Twice round at the wedding. Mind the Bishop. He’s in the front pew.',
        yes: 'I’ve put a zip in the cassock.',
        no: 'I shall have to settle for the cake.',
        kept: 'Couple honeymoon on parish roof',
        broken: 'Bishop catches bouquet. And vicar',
      },
    ],
  },
  {
    id: 'thrupp',
    name: 'Colonel Thrupp',
    about: 'Has a war laid on, and no enemy.',
    stall: 'land',
    meet: [
      'Thrupp. Colonel. Four hundred men, nine tanks and a band.',
      'The Ministry sent me here to win a war. They didn’t say with whom.',
      'I’ve been round the town twice. Everyone’s *very* friendly.',
    ],
    perk: 'Covers one disaster loss a day',
    foe: 'Incoming shell. Price falls',
    visits: [
      {
        day: 2,
        says: 'I want to see a drill. When I blow the whistle, get out of everything.',
        yes: 'Good man. Stand easy. Not that easy.',
        no: 'I’ll drill the band.',
        kept: 'Colonel’s retreat ‘best ever seen’',
        broken: 'Retreat fails to retreat',
      },
      {
        day: 3,
        after: {
          kept: 'Splendid retreat. Nothing to retreat *from*, but splendid.',
          broken: 'Somebody stayed in. We held a service.',
          refused: 'I drilled the band. They retreated. They’ve not come back.',
        },
        life: 'There’s a hedge on the east road. It won’t say what it wants.',
        says: 'Again, and sharper. The hedge may be watching.',
        yes: 'I’ll warm the whistle.',
        no: 'I’ll whistle to myself.',
        kept: 'Troops home in record time',
        broken: 'Trader left behind. Flags lowered',
      },
      {
        day: 6,
        after: {
          kept: 'The hedge saw it. It’s pulled back a leaf.',
          broken: 'The hedge saw it. It *rustled*.',
          refused: 'I whistled to myself. The hedge joined in.',
        },
        life: 'The men have taken up gardening. I’ve never seen them so frightened.',
        says: 'I’ve found an enemy at last. It’s a *wedding*. Whistle goes, everybody home.',
        yes: 'I’ll save you some cake.',
        no: 'Then I’ll stand at the back.',
        kept: 'Colonel defeats cake',
        broken: 'Colonel gives away bride',
      },
    ],
  },
  {
    id: 'vane',
    name: 'Sterling Vane',
    about: 'Your rival. Likes to watch.',
    stall: 'machine',
    meet: [
      'Vane. Sterling Vane. The glass building. You’ll have seen me looking down.',
      'I’ve watched you do this for years. It’s like watching a dog drive.',
      'I could buy you. I’d have to think what to do with you.',
    ],
    perk: 'Matches your best win, up to 5 chips',
    foe: 'Vane’s copied you. Now he’ll dump it',
    visits: [
      {
        day: 4,
        says: 'I’ll stand at one of your stalls and bet you can’t win there. You generally can’t.',
        yes: 'Do try. It’s better when they try.',
        no: 'Sensible. Dull, but sensible.',
        kept: 'Vane ‘misled by own research’',
        broken: 'Vane declares independent fortune',
      },
      {
        day: 5,
        after: {
          kept: 'You beat me. I’ve had the day taken off the calendar.',
          broken: 'I made a killing. I’ve told everyone. I’ve told the *lift*.',
          refused: 'I bet against myself. I won. It was very quiet.',
        },
        life: 'My windows have gone. The view’s better, if anything.',
        says: 'I shall bet against you again. I’ve bought a better hat.',
        yes: 'You’ll see me coming.',
        no: 'You’re no fun.',
        kept: 'Hat blamed for poor returns',
        broken: 'Vane wins, tells lift',
      },
      {
        day: 7,
        after: {
          kept: 'I’ve sold the hat. I’m renting it back.',
          broken: 'I bought the hat shop. It’s gone under.',
          refused: 'I paid a man to lose to me. He resigned.',
        },
        life: 'I came up in the lift with Oswin. He asked how I *was*.',
        says: 'One last bet. I rather like seeing our names together.',
        yes: 'I’m rather nervous. How awful for you, every day.',
        no: 'Then I’ll just save you a seat.',
        kept: 'Vane loses. Vane claps',
        broken: 'Vane wins. Vane sorry',
      },
    ],
  },
];
/** The day Arthur Pip turns up in one. */
export const PIPS_HAT = 5;
export const client = (id: ClientId): Client => CLIENTS.find((c) => c.id === id)!;
/** Who comes on which day is decided by the visits themselves, so the two can never disagree. */
export const visitOn = (id: ClientId, day: number): Visit | undefined => client(id).visits.find((v) => v.day === day);
/** The order they sit in. Every contract you've already signed makes the next one pay more. */
const SEATS: ClientId[][] = [
  ['hoshino', 'pellow'],
  ['pip', 'thrupp', 'pellow'],
  ['crumb', 'hoshino', 'thrupp'],
  ['vane', 'pip', 'crumb'],
  ['pip', 'hoshino', 'vane'],
  ['crumb', 'hoshino', 'thrupp'],
  ['pip', 'pellow', 'vane'],
];
export const visitors = (day: number): ClientId[] => SEATS[day - 1].filter((id) => visitOn(id, day));

export const ACKNOWLEDGE: Record<ClientId, string> = {
  crumb: 'God forgive me.',
  hoshino: 'I won’t move.',
  thrupp: 'Yes, sir.',
  vane: 'Delighted.',
  pellow: 'Here, Gerald.',
  pip: 'You’re the boss.',
};

/** When you get it wrong at the desk. They'll go again as many times as you like. */
export const AGAIN: Record<ClientId, string> = {
  pellow: 'He hadn’t finished, dear.',
  hoshino: 'He saw that. He’s starting again.',
  pip: 'That’s on the *floor* now. Again.',
  crumb: 'He turned round! Look holy. Again.',
  thrupp: 'Too slow! Back in position!',
  vane: 'No, no. The *other* way. Even I knew that.',
};
