/**
 * Everybody who can turn up in the waiting room, and everything they say.
 *
 *   the first time: they introduce themselves, a bubble at a time
 *   after that: what came of last time, and how they are
 *   then always: what they want → you accept or refuse → they say one more thing
 *
 * Each of them only ever wants one sort of thing, and it's theirs alone. It gets harder each time they come. The numbers are in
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
    foe: 'The cat is cross with you',
    visits: [
      {
        day: 1,
        says: 'Would you mind Gerald for me? He’s a cat. Keep a chip wherever he’s sitting.',
        yes: 'Lovely. He likes a warm chip.',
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
        says: 'He’s found a friend. There’s two of them now, and they *won’t* sit together.',
        yes: 'One each side. They’ll not thank you.',
        no: 'I’ll use the other oven.',
        kept: 'Two cats, one trader, no scratches',
        broken: 'Cats form committee',
      },
      {
        day: 7,
        after: {
          kept: 'They both came home fat. I blame you, dear.',
          broken: 'One came home. The other came home later, with a solicitor.',
          refused: 'They minded each other. Nobody enjoyed it.',
        },
        life: 'Room six came down for breakfast. He had everything.',
        says: 'They’re restless today. They know something. Keep a chip by each of them.',
        yes: 'They asked for you by name. It was more of a yowl.',
        no: 'I’ll sit with them. I’ve a book.',
        kept: 'Cats calm. Nobody knows why',
        broken: 'Cats leave town. Cats return',
      },
      {
        day: 10,
        after: {
          kept: 'They slept right through. I didn’t. I was watching them breathe.',
          broken: 'They’ve been at the window, waiting for you. Not kindly.',
          refused: 'I’ve put them in the boat already. They’re steering.',
        },
        life: 'The water’s at the second floor. I’ve put the eggs on the third.',
        says: 'I’m turning the guesthouse into a boat. Mind the crew, would you?',
        yes: 'Bless you. Wipe your feet.',
        no: 'I hope you can swim, dear.',
        kept: 'Guesthouse floats, crewed by cats',
        broken: 'Guesthouse sinks, cats unimpressed',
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
    foe: 'Touch nothing. It’s looking for you',
    visits: [
      {
        day: 1,
        says: 'He’ll look in today. When the eye opens, please don’t press anything.',
        yes: 'I’ll put it in the minutes. I *am* the minutes.',
        no: 'Then I’ll stand in front of it.',
        kept: 'Thing in bay sees nothing wrong',
        broken: 'Thing in bay ‘saw that’',
      },
      {
        day: 3,
        after: {
          kept: 'He said the office looked dead. It’s his highest praise.',
          broken: 'He saw you press something. He’s been asking what it did.',
          refused: 'I stood in front of the eye. I’ve gone a bit see-through.',
        },
        life: 'My wife’s sent me a photograph of my house. I’ve pinned it up.',
        says: 'He’s coming twice today. Hands off when he opens.',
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
        says: 'He looks for longer now. He’s curious. Please be *boring*.',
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
        says: 'He’s bringing her to see the office. Three looks, and they’re long ones.',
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
    perk: 'Shutters open 2 chips sooner',
    foe: 'Free lemonade! Everybody’s leaving',
    visits: [
      {
        day: 2,
        says: 'When I point at a stall, do what I say. I’m usually busy, so be *quick*.',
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
        says: 'I’ve had more ideas. Three of them. Keep up.',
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
        says: 'I’m going to point faster. It’s called *growth*.',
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
        says: 'New rule. Only do it if I’ve got my *hat* on.',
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
        says: 'Last day of business. Four times, and *watch the hat*.',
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
    about: 'A vicar. Has promised Sunday to two gods.',
    meet: [
      'Father Crumb. I’ve the little church on the hill.',
      'I prayed for a sign. Two of them turned up.',
      'They’re both very tall. They each think they’re the only one.',
      'I can’t say no to anybody. I’ve four dogs.',
    ],
    perk: 'Your first lost chip each day comes back',
    foe: 'The gods are cross. Lightning',
    visits: [
      {
        day: 3,
        says: 'I’d like to bless one of your piles. Leave it be till I say amen.',
        yes: 'Bless you. *Somebody* will.',
        no: 'I’ll bless the stapler.',
        kept: 'Chips blessed, vicar ‘overcome’',
        broken: 'Vicar interrupted mid-prayer',
      },
      {
        day: 4,
        after: {
          kept: 'You left it alone till the amen. I cried on the bus.',
          broken: 'You took it mid-prayer. I’d got to the good bit.',
          refused: 'I blessed the stapler. It hasn’t jammed since.',
        },
        life: 'I’ve been to the bottom of the garden to shout. It helps.',
        says: 'I’d like to do two today. I’ve been practising on a goose.',
        yes: 'I’ll keep it short. I won’t, but I’ll try.',
        no: 'The goose will be relieved.',
        kept: 'Vicar finishes sentence',
        broken: 'Vicar loses place',
      },
      {
        day: 6,
        after: {
          kept: 'Both amens! One of the gods clapped. We’ve no windows now.',
          broken: 'You moved it. I lost my place and had to bless everything.',
          refused: 'I did the goose again. It’s started giving sermons.',
        },
        life: 'One of the gods is staying with me. He’s under the stairs. And over them.',
        says: 'They’ve asked for longer prayers. They each want a mention.',
        yes: 'I’ll mention you as well.',
        no: 'I’ll do it in the shower.',
        kept: 'Prayer reaches end',
        broken: 'Prayer cut short, gods notice',
      },
      {
        day: 7,
        after: {
          kept: 'They both heard it. They both thought it was for them.',
          broken: 'They both noticed. They *looked* at each other.',
          refused: 'I said it in the shower. It’s holy now. It’s very hot.',
        },
        life: 'They’ve met, you know. Properly. They were *polite*.',
        says: 'It’s their first dinner. I’d like to say a really long one.',
        yes: 'You’re very patient.',
        no: 'Then I’ll hum.',
        kept: 'Long grace, cold soup, all well',
        broken: 'Gods distracted by clinking',
      },
      {
        day: 9,
        after: {
          kept: 'It went well. The moon’s moved, slightly.',
          broken: 'You took your chips, and they stopped eating. We don’t have a Thursday now.',
          refused: 'I hummed for three hours. They’ve asked me to do it again.',
        },
        life: 'They’ve asked me to marry them. To *each other*. I was relieved.',
        says: 'I’m doing the service. Two piles at once, and not a peep till amen.',
        yes: 'I’ll cry now, and get it over with.',
        no: 'I’ll draw faces on the hymn books.',
        kept: 'Two gods married. Chips unmoved',
        broken: 'Service halted by clinking',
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
    perk: 'His men rescue one pile a day',
    foe: 'Incoming shell',
    visits: [
      {
        day: 2,
        says: 'I want to see a drill. When I blow the whistle, get every chip home.',
        yes: 'Good man. Stand easy. Not that easy.',
        no: 'I’ll drill the band.',
        kept: 'Colonel’s retreat ‘best ever seen’',
        broken: 'Retreat fails to retreat',
      },
      {
        day: 3,
        after: {
          kept: 'Splendid retreat. Nothing to retreat *from*, but splendid.',
          broken: 'Somebody left a chip out there. We held a service.',
          refused: 'I drilled the band. They retreated. They’ve not come back.',
        },
        life: 'There’s a hedge on the east road. It won’t say what it wants.',
        says: 'Twice today, and sharper. The hedge may be watching.',
        yes: 'I’ll warm the whistle.',
        no: 'I’ll whistle to myself.',
        kept: 'Troops home in record time',
        broken: 'Chip left behind. Flags lowered',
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
        says: 'New orders from the hedge. Whistle, everybody home. Then *charge*!',
        yes: 'That’s the spirit. Mind the roots.',
        no: 'I’ll tell it you’re evergreen.',
        kept: 'Colonel charges, stops, apologises',
        broken: 'Charge postponed',
      },
      {
        day: 9,
        after: {
          kept: 'What a charge! The hedge has made me a wreath.',
          broken: 'You didn’t charge. The hedge did. We’ve lost a shed.',
          refused: 'I charged alone. I met the hedge coming back.',
        },
        life: 'The men have taken up gardening. I’ve never seen them so frightened.',
        says: 'I’ve found an enemy at last. It’s a *wedding*. Drill, then charge.',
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
    perk: 'Matches your best win each day',
    foe: 'Vane’s copied you. Now he’ll dump it',
    visits: [
      {
        day: 4,
        says: 'I’m trading today. Finish with more than me. You won’t.',
        yes: 'I’ll bring a chair.',
        no: 'Sensible. Dull, but sensible.',
        kept: 'Vane loses to small desk',
        broken: 'Vane beats small desk, orders cake',
      },
      {
        day: 5,
        after: {
          kept: 'You beat me. I’ve had the day taken off the calendar.',
          broken: 'I won. I’ve told everyone. I’ve told the *lift*.',
          refused: 'You didn’t play. I won anyway. It was very quiet.',
        },
        life: 'My windows have gone. The view’s better, if anything.',
        says: 'Again. I’ve done some reading.',
        yes: 'I’ll bring opera glasses.',
        no: 'You’re no fun.',
        kept: 'Vane loses, blames lift',
        broken: 'Vane wins, tells lift',
      },
      {
        day: 8,
        after: {
          kept: 'You beat me. I had to sell the hat.',
          broken: 'I beat you. It didn’t help. I’ve still sold the hat.',
          refused: 'I played myself. I lost.',
        },
        life: 'I’ve let the staff go. I make my own coffee. It’s *brown*.',
        says: 'It’s all I’ve got left, this. Beat me properly.',
        yes: 'I’m not going to thank you.',
        no: 'I’d have said no, too.',
        kept: 'Vane beaten properly',
        broken: 'Vane wins. Keeps shoes',
      },
      {
        day: 10,
        after: {
          kept: 'You won. I walked home smiling. It’s a long walk.',
          broken: 'I won. There was nobody to tell. I told a pigeon.',
          refused: 'I lost the building. A boy bought it. He’s put in a slide.',
        },
        life: 'I came up in the lift with Oswin. He asked how I *was*.',
        says: 'One last game. I’d rather like you to win.',
        yes: 'I’m rather nervous. How awful for you, every day.',
        no: 'Then I’ll just hope for you.',
        kept: 'Vane loses. Vane claps',
        broken: 'Vane wins. Vane sorry',
      },
    ],
  },
];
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
/** Which time this is, counting from 1. It decides how hard it is. */
export const levelOn = (id: ClientId, day: number): number => client(id).visits.findIndex((v) => v.day === day) + 1;
