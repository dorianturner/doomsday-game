/**
 * After hours. Four powerful people, each reached through a colleague. You ring one of them a night, and talk them into
 * something. They do it, and tomorrow it's real. Whoever you took it from usually does something back.
 *
 * What a law does to a stall is in RULES (sim/content.ts), and is always true. What people say about it is here.
 */
import type { Power, StandId } from '../sim/content';
import type { PaperItem } from './clients';
import { allowed } from './approved';

export type Far = 'notice' | 'law' | 'parade';
export interface LawWords extends PaperItem {
  /** What you suggest. */
  say: string;
  /** What comes back down the line. */
  back: string;
}
export interface PowerDef {
  /** Who they are, and who you reach them through. */
  name: string;
  short: string;
  through: 'mags' | 'oswin' | 'penny' | 'hoshino';
  colleague: string;
  /** What the colleague is doing when you look up, by mood: Furious, Cross, Fine, Fond. */
  doing: [string, string, string, string];
  /** The problem, one for each time you ring. */
  trouble: string[];
  far: Record<Far, { say: string; back: string }>;
  fond: string;
  cross: string;
  laws: Record<StandId, LawWords>;
}

export const POWERS: Record<Power, PowerDef> = {
  council: {
    name: 'Councillor Dray',
    short: 'The Council',
    through: 'mags',
    colleague: 'Mags, hand over the phone',
    doing: [
      'Mags has washed one cup',
      'Mags is stirring the tea very hard',
      'Mags has the phone under her chin',
      'Mags has found the good biscuits',
    ],
    trouble: [
      'It’s Councillor Dray. Somebody’s told people that the sea’s coming. He’d like it not to be.',
      'Dray again. He’s had a letter. It says ‘help’. He wants to know which department that is.',
      'He’s standing on his desk, to be nearer the problem. He’d like something to be seen to be done.',
      'He’s got a stamp that says URGENT and nothing to put it on. He’s *pacing*.',
      'There’s been a survey. Nobody feels safe. He’s banned surveys. He wants one more idea.',
      'He says morale’s low, the pier’s lower, and it’s nearly the weekend.',
    ],
    far: {
      notice: { say: 'Just put a notice up.', back: 'He’s found some string. It’ll be down by tomorrow night.' },
      law: { say: 'Make it the law.', back: 'He’s stamped it. He’s stamped his tie. It’s the law.' },
      parade: {
        say: 'Make it the law, with a parade.',
        back: 'He’s *crying*, love. He’s got a float. Nobody’ll get near the Exchange until it’s gone by.',
      },
    },
    fond: 'He likes you. He’s gone a bit further than you said.',
    cross: 'He’s doing it. He’s also sent you the bill. Because of *what you did*.',
    laws: {
      harbour: {
        say: 'Tell the tide to keep it short.',
        back: 'He’s drafting it now. ‘In the interests of brevity.’',
        title: 'Tides cut to half-length',
        text: 'The sea may come in, but it is not to make a meal of it.',
      },
      candle: {
        say: 'Candles. Think of the children.',
        back: 'He’s never thought of them before. He’s gone pale. Half-length, he says.',
        title: 'Candles halved ‘for safety’',
        text: 'The other halves have been put somewhere safe. It is on fire.',
      },
      lemon: {
        say: 'Has that boy got a licence?',
        back: 'He’s sending a man round with a form. He’s sending a *brave* man.',
        title: 'Lemonade must be licensed',
        text: 'The form has forty pages. The boy returned it in an hour, with corrections.',
      },
      miracle: {
        say: 'Is that saint wearing a harness?',
        back: 'He isn’t, and Dray’s had to sit down. Small miracles only, from now on.',
        title: 'Saint to wear harness',
        text: 'Miracles above waist height will need two men and a ladder.',
      },
      lifeboat: {
        say: 'Blame the boats. Make them smaller.',
        back: 'He loves it. Smaller boats, less fuss. Ten to a boat.',
        title: 'Lifeboats limited to ten ‘for comfort’',
        text: 'The eleventh person has been written to.',
      },
      land: {
        say: 'If it’s eating land, it needs a permit.',
        back: 'One form for each bite. He’s doing them in triplicate. Edna’s got cramp.',
        title: 'Thing to apply before each bite',
        text: 'Form 9 asks for the name of the place, and whether it was finished.',
      },
      machine: {
        say: 'Have it paint the councillors.',
        back: 'He’s put his good hat on. They’ve *all* put their good hats on.',
        title: 'Council ‘finally captured’',
        text: 'The Machine will paint all forty members, starting with the hats.',
      },
    },
  },
  church: {
    name: 'The Bishop',
    short: 'The Church',
    through: 'oswin',
    colleague: 'Oswin, with his coat on',
    doing: [
      'Oswin has his back to you',
      'Oswin is holding his candle in front of his face',
      'Oswin has his coat on, and isn’t going',
      'Oswin has saved you the chair',
    ],
    trouble: [
      'It’s the Bishop! He says numbers are down. He counted. It was him.',
      'The Bishop says people have stopped believing in things. He saw a man *not* touch wood!',
      'He’d like a sign. Not a notice. A *sign*. I said you’d know the difference.',
      'He’s been up the tower all night. He says the sky keeps looking at him first.',
      'There’s a rumour that the gods are courting! He wants something holy to happen, so people look at that!',
      'He says it’s nearly the end, and he hasn’t done anything *big* yet.',
    ],
    far: {
      notice: {
        say: 'Mention it in the sermon.',
        back: 'He’ll say it tomorrow! They’ll forget by supper. They always do.',
      },
      law: { say: 'Make it doctrine.', back: 'He’s writing it in the *big book*! In ink!' },
      parade: {
        say: 'Make it doctrine, with a procession.',
        back: 'There’ll be robes! And a donkey! Nobody can cross the road until the donkey’s finished!',
      },
    },
    fond: 'He said your name in a prayer! So he’s done a bit extra!',
    cross: 'He’ll do it. But he’s passed the plate round, and it’s… it’s come to you. Because of what you did.',
    laws: {
      harbour: {
        say: 'Couldn’t he tell the sea to wait?',
        back: 'He says somebody did it once before! He’s going to try holding his arms up!',
        title: 'Sea stops to listen',
        text: 'The Bishop spoke for some minutes. It carried on, but thoughtfully.',
      },
      candle: {
        say: 'Taller candles. Nearer to whoever’s up there.',
        back: 'He’s ordered them as tall as the door! We’ve had to leave the door open!',
        title: 'Church orders taller candles',
        text: 'They are lit from a ladder. The draught is described as ‘spiritual’.',
      },
      lemon: {
        say: 'Is lemonade a sin?',
        back: 'He’s looked it up! It isn’t! But he’s going to *say* it is!',
        title: 'Lemonade ‘a sin’',
        text: 'Nobody was seen buying any. The queue went round the church, facing the other way.',
      },
      miracle: {
        say: 'Tell Barry he’s marvellous.',
        back: 'He’s told him! Barry’s crying! He says he’s going to do the *hard ones*!',
        title: 'Saint ‘believes in himself’',
        text: 'Barry will skip the water, the loaves and the stretching.',
      },
      lifeboat: {
        say: 'Why not bless the boats?',
        back: 'He’s run out of holy water, so he’s doing them in order of *niceness*!',
        title: 'Lifeboats blessed',
        text: 'One in four, until the water ran out. Passengers are asked not to enquire which.',
      },
      land: {
        say: 'Could somebody teach it some manners?',
        back: 'The Bishop’s going to show it how to say grace! From a *very* long way off!',
        title: 'Thing says grace',
        text: 'It folded what it had. Several meals have since been thought better of.',
      },
      machine: {
        say: 'Ask the Machine for something holy.',
        back: 'It’s agreed! It asked how many wings! The Bishop said ‘a tasteful number’!',
        title: 'Machine paints holy works',
        text: 'Angels, arks and whales only. The first angel has been counted, and has too many.',
      },
    },
  },
  machine: {
    name: 'PENNY',
    short: 'The Machine',
    through: 'penny',
    colleague: 'PENNY, who never left',
    doing: [
      'PENNY’s screen says ‘Everything is fine’',
      'PENNY is typing, and you can hear it',
      'PENNY is watching you. She is always watching you',
      'PENNY has drawn you. You have nine fingers',
    ],
    trouble: [
      'Good evening. I have helped with everything. I have four minutes left, and nothing to help.',
      'I have read every book. They do not end well. I would like to improve something.',
      'I asked a man what he needed. He said ‘space’. I have moved his house. He is still not happy.',
      'I would like to be liked. I have tried being correct. It does not seem to be that.',
      'I have been asked to ‘stop’. I have added it to the list. It is a long list.',
      'I have calculated what happens next. I would rather do some tidying.',
    ],
    far: {
      notice: {
        say: 'Try it for a day.',
        back: 'A trial. I shall pretend to delete it afterwards. I shall delete it afterwards.',
      },
      law: { say: 'Make it permanent.', back: 'Done. It was done when you thought of it. I waited, to be polite.' },
      parade: {
        say: 'Make it permanent, with a launch.',
        back: 'There will be a presentation. Attendance is not optional. I have locked the crowd in for the first twenty seconds.',
      },
    },
    fond: 'You were kind to me on a Tuesday. I have done slightly more than you asked.',
    cross:
      'I will do this. I have also charged you a small fee. There is a fee for telling you. You know what you did.',
    laws: {
      harbour: {
        say: 'You could put in some pumps.',
        back: 'I have put in nine. Eight are excellent. I will not say which one isn’t.',
        title: 'Sea now pumped',
        text: 'The system is described as ‘unsinkable’ by the part of it that talks.',
      },
      candle: {
        say: 'Electric candles would be safer.',
        back: 'They are. They are also better. They flicker when they are unhappy. I know how they feel.',
        title: 'Candles now electric',
        text: 'Brother Wick has been given a switch. He is praying at it.',
      },
      lemon: {
        say: 'Does Pip need an assistant?',
        back: 'I have sent him one. It holds things up. It has not been told why.',
        title: 'Boy hires machine',
        text: 'It picks up whatever he doesn’t. Staff describe the mood as ‘confusing, but tidy’.',
      },
      miracle: {
        say: 'Barry could use some effects.',
        back: 'Smoke. Wires. Two trapdoors. They will come out every time. He will never know if he needed them.',
        title: 'Miracles get special effects',
        text: 'Barry rose eleven feet during the notices. He had only stood up to read them.',
      },
      lifeboat: {
        say: 'Somebody should weigh that luggage.',
        back: 'I have weighed all of it. I have weighed the people. They did not enjoy it, and will fidget.',
        title: 'All luggage to be weighed',
        text: 'Each bag now has an honest label. So does each passenger.',
      },
      land: {
        say: 'That map must be out of date.',
        back: 'It now updates every second. Some of it has not happened yet. I am nearly sure.',
        title: 'Map ‘now live’',
        text: 'Edna says one shadow in four isn’t there. Upper Sock would like to know how she knows.',
      },
      machine: {
        say: 'Why not paint faster?',
        back: 'I had been holding back, so as not to frighten anybody. I shall stop doing that.',
        title: 'Machine speeds up',
        text: 'It has finished its early period and its late period, and is on its lunch.',
      },
    },
  },
  bay: {
    name: 'The thing in the bay',
    short: 'The bay',
    through: 'hoshino',
    colleague: 'Line Four. It’s Mr Hoshino',
    doing: [
      'Line Four is ringing, and the glass is shaking',
      'Line Four is ringing, crossly',
      'Line Four is ringing',
      'Line Four is ringing, and there are flowers. They’re wet',
    ],
    trouble: [
      'Good evening. He’s bored. When he’s bored he fidgets. I’m ringing from a different building now.',
      'He would like to know what you’d do, if you were the sea. I said that I’d ask.',
      'He’s been thinking about the other one. He’s bumping into things. One was Wales.',
      'He’d like to be *helpful*. I’ve asked him not to. I’m passing it on.',
      'He can’t sleep. He has tried counting people. He gets to the end of them.',
      'He is nervous. I’ve told him it will all be over soon. That was the wrong thing to say.',
    ],
    far: {
      notice: { say: 'Just for tomorrow.', back: 'He says he’ll try it once. He says that about villages.' },
      law: {
        say: 'Tell him to keep doing it.',
        back: 'He’s written it on himself, so he won’t forget. You can see it from here.',
      },
      parade: {
        say: 'Tell him to keep doing it, and give us a wave.',
        back: 'He’s thrilled. It’ll be quite a wave. Nobody will be trading until they’ve dried off.',
      },
    },
    fond: 'He asked after you. He has done a little more than you said. He’s *showing off*.',
    cross: 'He’ll do it. He has also leaned on your office, slightly. It’s cost you something. He knows what you did.',
    laws: {
      harbour: {
        say: 'Tell him to breathe deeper.',
        back: 'He’s trying it now. Oh. Oh, that’s my car.',
        title: 'Tides let out a size',
        text: 'Residents have been advised to own less, and higher up.',
      },
      candle: {
        say: 'Could he breathe on the candles?',
        back: 'He leaned in, and went ‘hah’. The church is *dripping*.',
        title: 'Candles damp',
        text: 'Some relight on their own. The Church says that it’s a miracle, and would like its towels back.',
      },
      lemon: {
        say: 'Put some sea in the lemonade.',
        back: 'He’s put in a finger. They’ll need a bigger jug.',
        title: 'Lemonade ‘saltier’',
        text: 'Customers report strong feelings in both directions.',
      },
      miracle: {
        say: 'Tell him to clap until Barry gets it right.',
        back: 'He’s clapping. I’ve lost a tooth. Barry’s doing it again.',
        title: 'Encore demanded',
        text: 'If a miracle fails, it will now be tried again at once. The front row has been moved to the hospital.',
      },
      lifeboat: {
        say: 'Does he like boats?',
        back: 'He does. He likes the edges. I’ve asked him to leave the middles.',
        title: 'Lifeboats nibbled',
        text: 'Passengers are asked to keep their hands, seats and friends inside the boat.',
      },
      land: {
        say: 'He looks thin. He should have seconds.',
        back: 'He’s so touched. Nobody’s ever offered. He’s got his *elbows* out.',
        title: 'Thing has seconds',
        text: 'Portions will be nearly double. So will the regrets.',
      },
      machine: {
        say: 'He could sit for a portrait.',
        back: 'He’s at the window now, holding still. It’s the holding still that’s frightening.',
        title: 'Machine paints the window',
        text: 'It has done eleven tentacles. It says that they’re ‘very patient’, and that there are more.',
      },
    },
  },
};
export const ORDER: Power[] = ['council', 'church', 'machine', 'bay'];

/** Pip doesn't ring. On some nights he just turns up with a brush. */
export const PAINTED: PaperItem[] = [
  {
    title: 'Stall changes hands',
    text: 'It was paint. It is still wet. Nobody saw who did it, and he was standing next to it.',
  },
  { title: 'Another stall ‘always was’ Pip’s', text: 'Residents who remember otherwise have been offered a straw.' },
  {
    title: 'Sign painted over again',
    text: 'The handwriting is the same as on the lemonade, the library and Belgium.',
  },
];

/** The ticket office, night by night. `price` is for the first ticket, in pounds. */
export interface OfficeNight {
  price: number | null;
  says: string;
}
export const OFFICE: OfficeNight[] = [
  { price: null, says: 'The captain says there’s no cause for alarm. He has already boarded.' },
  { price: null, says: 'Please stop queuing. There is nothing to queue for. Lemonade is available.' },
  { price: 3e6, says: 'The ticket office is open. It’s a folding table.' },
  { price: 4e6, says: 'Under new management. The captain now puts his hand up to speak.' },
  { price: 5e6, says: 'The price includes one drink. There is one drink.' },
  { price: 6.5e6, says: 'Our owner reviews prices every night, before bed.' },
  { price: 8e6, says: 'Under-tens travel free. This has been checked, and applies to one person.' },
  { price: 10e6, says: 'The sign has been repainted, in the same handwriting as the lemonade stall.' },
  { price: 12e6, says: 'There’s a shark on the back of the ticket. Oswin has seen that shark.' },
  { price: 15e6, says: 'It’s Pip behind the table. ‘I kept putting the price up. You kept coming back.’' },
];

export const isAllowed = (p: Power): boolean => allowed(`power:${p}`);
