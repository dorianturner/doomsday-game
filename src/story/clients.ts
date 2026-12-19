/**
 * Everybody who can turn up in the waiting room, and everything they say.
 *
 *   the first time: they introduce themselves, a bubble at a time
 *   after that: what came of last time, and how they are
 *   then always: what they want → you accept or refuse → they say one more thing
 *
 * Each of them only ever wants one sort of thing, and it's theirs alone. It's the same every time they come, so it only has to be learned once. The numbers are in
 * MISSIONS (sim/content.ts), and how it works is in sim/missions.ts. Saying no costs you nothing. Keep two promises and they're
 * a friend, and that lasts. Break two, and they turn the same thing on you.
 *
 * A bubble is two or three short sentences at most, and there are never replies to pick from.
 * To add somebody: put them here, their id in sim/types.ts, a face in ui/faces.ts and a voice in ui/voices.ts.
 */
import type { ClientId } from '../sim/types';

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
        day: 4,
        after: {
          kept: 'He sleeps on your chair now. It isn’t your chair any more.',
          broken: 'He sat by the door all night, facing away.',
          refused: 'I took him next door. They’ve gone. He’s kept the house.',
        },
        life: 'The neighbours left in a hurry. They let me have it cheap.',
        says: 'He’s found next door’s cushions. Mind him again? I’ve got curtains to hang.',
        yes: 'He’ll want the warm side.',
        no: 'I’ll use the other oven.',
        kept: 'Cat and trader ‘inseparable’',
        broken: 'Cat forms committee',
      },
      {
        day: 7,
        after: {
          kept: 'He came home fat. I blame you, dear.',
          broken: 'He came home late, with a solicitor.',
          refused: 'He minded himself. Nobody enjoyed it.',
        },
        life: 'Room six came down for breakfast. He had everything.',
        says: 'He’s restless today. He knows something. Keep him company, would you?',
        yes: 'He asked for you by name. It was more of a yowl.',
        no: 'I’ll sit with him. I’ve a book.',
        kept: 'Cat calm. Nobody knows why',
        broken: 'Cat leaves town. Cat returns',
      },
      {
        day: 10,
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
        day: 6,
        after: {
          kept: 'He blinked at you. That’s a promotion, for me.',
          broken: 'You moved. He moved. We lost a pier.',
          refused: 'I told him you were out. He looked out. There’s less out now.',
        },
        life: 'They’ve given me a bigger desk. It’s in the water.',
        says: 'He liked it last time, so he’s bringing a chair. Please be *boring*.',
        yes: 'He says you’re promising. He thinks it’s a flavour.',
        no: 'Then I’ll be boring for both of us.',
        kept: 'Nothing happens, to great relief',
        broken: 'Pier lost after fidget',
      },
      {
        day: 8,
        after: {
          kept: 'He says you’re the stillest person he’s never eaten.',
          broken: 'He saw your hands. He’d like some.',
          refused: 'He looked in, and nobody was being still at him. He sulked.',
        },
        life: 'He’s met somebody. There’s been humming.',
        says: 'He’s bringing her to see the office. He’s told her how *still* you are.',
        yes: 'I’ll tell him from the car park.',
        no: 'I’ll say it’s a bank holiday.',
        kept: 'Couple enjoy perfectly still office',
        broken: 'Couple see hands',
      },
      {
        day: 9,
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
        says: 'When I point at a stall, do what I say. Employees get three goes.',
        yes: 'Good. You’re an employee now.',
        no: 'Everyone says no once.',
        kept: 'Boy, 9, ‘runs whole desk’',
        broken: 'Boy, 9, lets trader go',
      },
      {
        day: 5,
        after: {
          kept: 'You did everything I said. That’s more than Mummy does.',
          broken: 'I pointed, and you looked at my finger.',
          refused: 'I pointed anyway. Nobody came. I’ve noted it.',
        },
        life: 'I’ve let my babysitter go. She got a very good package.',
        says: 'I’ve had more ideas. I’ll point, and you do them. That’s a job.',
        yes: 'The bears are pleased.',
        no: 'I’m not angry. I’m nine.',
        kept: 'Trader takes orders from child',
        broken: 'Child ‘disappointed’',
      },
      {
        day: 6,
        after: {
          kept: 'I told the bears you’re *reactive*. It’s good.',
          broken: 'You were slow. I’ve had a word with your chair.',
          refused: 'I did it all myself. I had to stand on a box.',
        },
        life: 'I’ve got an office now. It’s got a slide.',
        says: 'I’m going to point *harder*. It’s called growth.',
        yes: 'There’s a clause.',
        no: 'I’ll ask again when I’m ten.',
        kept: 'Boy points, market moves',
        broken: 'Boy points, nobody moves',
      },
      {
        day: 8,
        after: {
          kept: 'You’re Employee of the Month. It’s been a week.',
          broken: 'I gave your badge to a gull.',
          refused: 'I hired a gull. It’s very loyal.',
        },
        life: 'I’ve been sent to bed twice this week. I’ve bought the bed.',
        says: 'I’ve got a hat now. It means I’m right. Do what the hat says.',
        yes: 'It’s a test. Everything’s a test.',
        no: 'The gull said yes.',
        kept: 'Boy’s hat now legally binding',
        broken: 'Trader ignores hat',
      },
      {
        day: 10,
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
        life: 'The organist’s seen my new tiles. He wants in.',
        says: 'Two plates again. He’s learnt another verse.',
        yes: 'Do leave the buttons.',
        no: 'I’ll put the organist off.',
        kept: 'Organist acquires conservatory',
        broken: 'Bishop requests shorter hymns',
      },
      {
        day: 6,
        after: {
          kept: 'He’s growing tomatoes. He sent me six.',
          broken: 'The Bishop’s taken up the organ. Very hard to get behind him.',
          refused: 'The organist has gone straight. I miss him.',
        },
        life: 'There are two gods now. I’ve registered as a branch.',
        says: 'Two collections. One apiece. Neither need know about the other.',
        yes: 'I’ve had a second pocket put in.',
        no: 'Perhaps they’ll take a cheque.',
        kept: 'Parish income doubles. Accounts unchanged',
        broken: 'Two gods request identical receipts',
      },
      {
        day: 7,
        after: {
          kept: 'They’ve both thanked me for the same candlestick.',
          broken: 'I’ve been asked to produce a book. Any book.',
          refused: 'Neither of them banks locally.',
        },
        life: 'They’re courting. There’s talk of a wedding.',
        says: 'Two more plates. The larger god would like a marquee.',
        yes: 'We’ll call it a building fund.',
        no: 'Then it’s the vestry. One at a time.',
        kept: 'Marquee visible from France',
        broken: 'Bishop finds third pocket',
      },
      {
        day: 9,
        after: {
          kept: 'We got the marquee up. It’s got weather inside.',
          broken: 'He’s made me sew the pockets shut.',
          refused: 'I’ve booked the coast. What’s left of it.',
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
        day: 5,
        after: {
          kept: 'The hedge saw it. It’s pulled back a leaf.',
          broken: 'The hedge saw it. It *rustled*.',
          refused: 'I whistled to myself. The hedge joined in.',
        },
        life: 'It advanced four inches in the night. We never heard it.',
        says: 'I’ve surrendered to it. It’d like to see the drill.',
        yes: 'The hedge will be told. Slowly.',
        no: 'Then I’ll pack Kent.',
        kept: 'Hedge ‘impressed’',
        broken: 'Hedge unmoved, then moved',
      },
      {
        day: 7,
        after: {
          kept: 'It clapped. I think it clapped. It was windy.',
          broken: 'The hedge has *flowered*. At me.',
          refused: 'The hedge asked who you were. I gave it next door’s address.',
        },
        life: 'I’m its second in command now. It’s a proper job.',
        says: 'New orders from the hedge. Same drill. It likes the *running*.',
        yes: 'That’s the spirit. Mind the roots.',
        no: 'I’ll tell it you’re evergreen.',
        kept: 'Hedge salutes. Colonel weeps',
        broken: 'Hedge demands recount',
      },
      {
        day: 9,
        after: {
          kept: 'Every man home! The hedge has made me a wreath.',
          broken: 'Somebody was late. The hedge noticed. We’ve lost a shed.',
          refused: 'I drilled alone. I beat my own record. I was the only entrant.',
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
        says: 'When my hat lands, I copy your position. You pay my wins. I pay my losses.',
        yes: 'Do feel free to switch afterwards.',
        no: 'Sensible. Dull, but sensible.',
        kept: 'Vane ‘misled by own research’',
        broken: 'Vane declares independent fortune',
      },
      {
        day: 5,
        after: {
          kept: 'You sold me a dud. I’ve had the day taken off the calendar.',
          broken: 'I made a killing. I’ve told everyone. I’ve told the *lift*.',
          refused: 'I copied myself. It was very quiet.',
        },
        life: 'My windows have gone. The view’s better, if anything.',
        says: 'I shall copy you again. I’ve bought a better hat.',
        yes: 'You’ll see me coming.',
        no: 'You’re no fun.',
        kept: 'Hat blamed for poor returns',
        broken: 'Vane wins, tells lift',
      },
      {
        day: 8,
        after: {
          kept: 'I’ve sold the hat. I’m renting it back.',
          broken: 'I bought the hat shop. It’s gone under.',
          refused: 'I paid a man to copy me. He resigned.',
        },
        life: 'I’ve let the staff go. I make my own coffee. It’s *brown*.',
        says: 'It’s all I’ve got left, this. The hat and me. Let us copy you.',
        yes: 'I’m not going to thank you.',
        no: 'I’d have said no, too.',
        kept: 'Vane beaten properly',
        broken: 'Vane wins. Keeps hat',
      },
      {
        day: 10,
        after: {
          kept: 'You sold me a dud. I walked home smiling. It’s a long walk.',
          broken: 'I made a killing. There was nobody there. I told a pigeon.',
          refused: 'I lost the building. A boy bought it. He’s put in a slide.',
        },
        life: 'I came up in the lift with Oswin. He asked how I *was*.',
        says: 'One last copy. I rather like seeing our names together.',
        yes: 'I’m rather nervous. How awful for you, every day.',
        no: 'Then I’ll just save you a seat.',
        kept: 'Vane loses. Vane claps',
        broken: 'Vane wins. Vane sorry',
      },
    ],
  },
];
/** The day Arthur Pip turns up in one. */
export const PIPS_HAT = 8;
export const client = (id: ClientId): Client => CLIENTS.find((c) => c.id === id)!;
/** Who comes on which day is decided by the visits themselves, so the two can never disagree. */
export const visitOn = (id: ClientId, day: number): Visit | undefined => client(id).visits.find((v) => v.day === day);
/** The order they sit in. Every contract you've already signed makes the next one pay more. */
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

export const ACKNOWLEDGE: Record<ClientId, string> = {
  crumb: 'God forgive me.',
  hoshino: 'I won’t move.',
  thrupp: 'Yes, sir.',
  vane: 'Delighted.',
  pellow: 'Here, Gerald.',
  pip: 'You’re the boss.',
};
