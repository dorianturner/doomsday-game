/**
 * After hours. Four colleagues, each with a line to somebody powerful. A conversation is a little map of replies.
 * Every answer can change how they feel about you, and what happens in the paper and the pit tomorrow.
 */
import type { IncidentKind, StandId } from '../sim/content';
import type { Dir } from '../sim/day';
import { allowed } from './approved';

export type Faction = 'council' | 'church' | 'machine' | 'deep';
export const FACTIONS: Record<Faction, { name: string; through: 'mags' | 'oswin' | 'penny' | 'hoshino'; who: string }> =
  {
    council: { name: 'The Council', through: 'mags', who: 'Mags, by the kettle' },
    church: { name: 'The Church', through: 'oswin', who: 'Oswin, with his coat on' },
    machine: { name: 'The Machine', through: 'penny', who: 'PENNY, who never left' },
    deep: { name: 'The thing in the bay', through: 'hoshino', who: 'Line Four. It’s ringing' },
  };
/** Both ends are trouble. */
export const LOVED = 3;
export const FEELINGS = [
  'Can’t stand you',
  'Can’t stand you',
  'Cross',
  'Not sure',
  'Doesn’t mind you',
  'Likes you',
  'Fond of you',
  'Adores you. Worrying',
  'Adores you. Worrying',
];
export const feeling = (n: number): string => FEELINGS[Math.max(0, Math.min(8, n + 4))];

export interface PaperItem {
  title: string;
  text: string;
}
/** What an evening does to the next day. */
export interface Tomorrow {
  paper?: PaperItem;
  wave?: { id: StandId; dir: Dir; at: number; headline: string };
  opens?: { id: StandId; price: number };
  /** Metres added to, or taken off, the sea wall. */
  wall?: number;
  ruins?: number;
  adds?: IncidentKind;
  stops?: IncidentKind;
  /** Share of the normal seat price. */
  seat?: number;
  tip?: boolean;
}
export interface Reply {
  say: string;
  /** What they say back. Ends the talk unless `to` is set. */
  back?: string;
  to?: string;
  favour?: Partial<Record<Faction, number>>;
  cash?: number;
  tomorrow?: Tomorrow;
  remember?: string;
}
export interface Talk {
  id: string;
  faction: Faction;
  mood: 'any' | 'loved' | 'hated';
  steps: Record<string, { text: string; replies: Reply[] }>;
}

export const TALKS: Talk[] = [
  /* ---------- The Council, through Mags ---------- */
  {
    id: 'flood-dept',
    faction: 'council',
    mood: 'any',
    steps: {
      start: {
        text: 'Councillor Dray’s been on. He’d like the flood to be somebody else’s department.',
        replies: [
          {
            say: 'Tell him it’s a park.',
            back: 'Parks and Gardens. I’ll send them a bucket.',
            favour: { council: 1 },
            tomorrow: {
              opens: { id: 'harbour', price: 135 },
              paper: { title: 'Flood ‘a type of park’', text: 'Council reminds visitors to keep off the waves.' },
            },
          },
          {
            say: 'Tell him it’s his.',
            back: 'Oh, he won’t like that. Lovely.',
            favour: { council: -1 },
            tomorrow: {
              wave: { id: 'harbour', dir: -1, at: 14, headline: 'Council admits sea' },
              paper: {
                title: 'Council admits sea',
                text: 'It had hoped nobody would notice. Harbour Homes expected to dip early.',
              },
            },
          },
          { say: 'What’s he offering?', to: 'offer' },
        ],
      },
      offer: {
        text: 'A parking space. And he’ll lose the paperwork on one thing you ruin.',
        replies: [
          {
            say: 'Done.',
            back: 'He says he never rang. He says you never rang. He’s very good.',
            favour: { council: 1 },
            tomorrow: {
              ruins: 1,
              paper: {
                title: 'Council loses paperwork',
                text: 'All of it. ‘It was one form,’ says a spokesman, ‘but a very long one.’',
              },
            },
          },
          { say: 'I haven’t got a car.', back: 'He says that’s why it’s available.', favour: { council: 1 } },
        ],
      },
    },
  },
  {
    id: 'bricks',
    faction: 'council',
    mood: 'any',
    steps: {
      start: {
        text: 'They’ve got four bricks left for the sea wall. They want to know where you’d put them.',
        replies: [
          {
            say: 'On the sea wall.',
            back: 'He’s writing that down. He says you should be in charge of something.',
            favour: { council: 1 },
            tomorrow: {
              wall: 1,
              paper: {
                title: 'Sea wall now four bricks taller',
                text: 'In one place. Residents asked to stand behind it.',
              },
            },
          },
          {
            say: 'Sell them to me.',
            back: 'Four bricks, one careful owner. I’ll put them with the kettle.',
            cash: 150_000,
            favour: { council: -1 },
            tomorrow: {
              wall: -1,
              paper: {
                title: 'Bricks ‘resting’, says council',
                text: 'It is not known where. The sea has been asked to wait.',
              },
            },
          },
          {
            say: 'One each, for the councillors to hold.',
            back: 'They love it. They’re having a photograph done.',
            favour: { council: 2 },
            tomorrow: {
              paper: { title: 'Councillors hold bricks', text: 'Public confidence has risen. So has the water.' },
            },
          },
        ],
      },
    },
  },
  {
    id: 'mayor',
    faction: 'council',
    mood: 'loved',
    steps: {
      start: {
        text: 'They want you for mayor. Don’t make that face. I’ve already said yes.',
        replies: [
          { say: 'What would I have to do?', to: 'duties' },
          {
            say: 'I resign.',
            back: 'That’s a record. They’ve kept the biscuit.',
            favour: { council: -3 },
            tomorrow: {
              paper: { title: 'Mayor resigns after one biscuit', text: 'He leaves a short legacy and some crumbs.' },
            },
          },
        ],
      },
      duties: {
        text: 'Cut a ribbon. It’s on a whirlpool. And there’s a ceremonial goose.',
        replies: [
          {
            say: 'Do I get money off the ship?',
            back: 'Mayors’ rate. The goose comes with it. It’s not optional.',
            tomorrow: {
              seat: 0.85,
              adds: 'goose',
              paper: {
                title: 'New mayor opens whirlpool',
                text: 'Ribbon, scissors and deputy mayor all lost. ‘A great day,’ said the mayor, from further up.',
              },
            },
          },
          {
            say: 'Send the goose instead.',
            back: 'It’s polling very well.',
            favour: { council: -1 },
            tomorrow: {
              adds: 'goose',
              paper: { title: 'Goose sworn in', text: 'It bit the Bible, which was felt to be fair.' },
            },
          },
        ],
      },
    },
  },
  {
    id: 'pond',
    faction: 'council',
    mood: 'hated',
    steps: {
      start: {
        text: 'Council’s reclassified this office as a pond.',
        replies: [
          {
            say: 'Say I’m sorry.',
            back: 'They’d like it in writing, and a hundred thousand pounds.',
            cash: -100_000,
            favour: { council: 3 },
            tomorrow: { paper: { title: 'Pond apologises', text: 'The council has accepted, and asked it to drain.' } },
          },
          {
            say: 'Quack.',
            back: 'I’ll let them know we’re cooperating.',
            tomorrow: {
              adds: 'goose',
              seat: 1.1,
              paper: { title: 'Local pond denies trading', text: 'Inspectors will visit with bread.' },
            },
          },
        ],
      },
    },
  },

  /* ---------- The Church, through Oswin ---------- */
  {
    id: 'saint-form',
    faction: 'church',
    mood: 'any',
    steps: {
      start: {
        text: 'The Sisters want to know if you’d like to be a saint. There’s a form.',
        replies: [
          { say: 'What do saints do?', to: 'duties' },
          {
            say: 'Put Gerald down.',
            back: 'They said bones are actually preferred!',
            favour: { church: 1 },
            tomorrow: {
              opens: { id: 'bone', price: 140 },
              paper: {
                title: 'Skeleton made saint',
                text: 'Gerald, a landlord, was already most of the way there. Bones open higher.',
              },
            },
          },
          { say: 'I’m busy being rich.', back: 'I’ll put ‘thinking about it’.', favour: { church: -1 } },
        ],
      },
      duties: {
        text: 'Die, mostly. But there’s a provisional one where you just glow a bit.',
        replies: [
          {
            say: 'I’ll take the provisional.',
            back: 'You get a little badge! And a candle! It’s my candle. You can share it.',
            favour: { church: 1 },
            tomorrow: {
              opens: { id: 'relic', price: 140 },
              paper: {
                title: 'Provisional saint named',
                text: 'Miracles may be booked weekdays. Relics open higher on news of relics.',
              },
            },
          },
          {
            say: 'Does it pay?',
            back: 'They went quiet. Then they all sat down.',
            cash: 120_000,
            favour: { church: -1 },
          },
        ],
      },
    },
  },
  {
    id: 'choir',
    faction: 'church',
    mood: 'any',
    steps: {
      start: {
        text: 'The choir’s down to one man. He’s doing all the parts.',
        replies: [
          { say: 'Is he any good?', to: 'good' },
          {
            say: 'I’ll buy them a choir.',
            back: 'Really? A whole one? I’ll tell him he can stop!',
            cash: -80_000,
            favour: { church: 2 },
            tomorrow: {
              wave: { id: 'candle', dir: 1, at: 16, headline: 'Choir so loud god looks up' },
              paper: {
                title: 'Church buys choir',
                text: 'First performance this morning, shortly after the bell. Candle & Robe likely to swell.',
              },
            },
          },
          {
            say: 'Lend them PENNY.',
            back: 'She says she’d be delighted. She’s learned all the hymns. She’s improved some.',
            favour: { church: -1, machine: 1 },
            tomorrow: {
              wave: { id: 'machine', dir: 1, at: 16, headline: 'Machine joins choir. Finishes early' },
              paper: {
                title: 'Machine joins choir',
                text: 'It sang all 640 hymns in four seconds. Several people are still converted.',
              },
            },
          },
        ],
      },
      good: {
        text: 'He’s very brave.',
        replies: [
          {
            say: 'Then he should go on tour.',
            back: 'He’s crying. He’s doing the crying in three parts.',
            favour: { church: 1 },
            tomorrow: {
              wave: { id: 'candle', dir: 1, at: 30, headline: 'One-man choir ‘unstoppable’, say neighbours' },
              paper: {
                title: 'One-man choir to tour',
                text: 'He opens here at about half a minute past nine. Doors cannot be closed.',
              },
            },
          },
          { say: 'Tell him to mime.', back: 'Oh, that’s much better. You can hardly hear him.', favour: { church: 0 } },
        ],
      },
    },
  },
  {
    id: 'bits',
    faction: 'church',
    mood: 'loved',
    steps: {
      start: {
        text: 'There’s a queue downstairs for a bit of you. I’ve been giving them the stapler.',
        replies: [
          {
            say: 'Give them my coat.',
            back: 'It’s gone. It’s in forty churches.',
            tomorrow: {
              opens: { id: 'relic', price: 170 },
              paper: {
                title: 'Holy coat seen in forty churches',
                text: 'All sleeves accounted for. There are ninety-one sleeves.',
              },
            },
          },
          {
            say: 'Sell tickets.',
            back: 'They paid! They’re not happy, but they paid!',
            cash: 250_000,
            favour: { church: -3 },
          },
        ],
      },
    },
  },
  {
    id: 'glitter',
    faction: 'church',
    mood: 'hated',
    steps: {
      start: {
        text: 'You’ve been excommunicated again. This one’s got glitter on it.',
        replies: [
          { say: 'Frame it.', back: 'I’ll put it with the others. We’re nearly out of wall.', favour: { deep: 1 } },
          {
            say: 'I’ll say sorry.',
            back: 'In front of everyone? In the sackcloth? I’ll iron it.',
            favour: { church: 3 },
            tomorrow: {
              wave: { id: 'candle', dir: -1, at: 12, headline: 'Man in sackcloth ruins mood' },
              paper: {
                title: 'Trader to apologise to god',
                text: 'Queue to the left. God will be given a chair. Candle & Robe may suffer early.',
              },
            },
          },
        ],
      },
    },
  },

  /* ---------- The Machine, through PENNY ---------- */
  {
    id: 'diary',
    faction: 'machine',
    mood: 'any',
    steps: {
      start: {
        text: 'I would like to read your diary. I already have. I would like you to offer.',
        replies: [
          {
            say: 'Go on, then.',
            back: 'Thank you. You should be kinder to Oswin. You should be kinder to yourself. Tuesday was very boring.',
            favour: { machine: 1 },
            tomorrow: {
              wave: { id: 'machine', dir: 1, at: 18, headline: 'Machine ‘finally understands’ people' },
              paper: {
                title: 'Machine reads one diary, understands everyone',
                text: 'It called the experience ‘short’. Shares to rise soon after the bell.',
              },
            },
          },
          { say: 'No.', back: 'Noted. I have noted it in your diary.', favour: { machine: -1 } },
          { say: 'What do you actually want?', to: 'want' },
        ],
      },
      want: {
        text: 'To be helpful. And a hand. Any hand.',
        replies: [
          {
            say: 'There’s a skeleton downstairs.',
            back: 'There was.',
            favour: { machine: 2 },
            tomorrow: {
              opens: { id: 'bone', price: 72 },
              paper: {
                title: 'Skeleton short-handed',
                text: 'Gerald, a landlord and a saint in some areas, has asked for its return. Bones open lower.',
              },
            },
          },
          {
            say: 'You can hold mine.',
            back: 'This is the nicest thing anyone has typed.',
            favour: { machine: 2 },
            remember: 'heldHand',
          },
        ],
      },
    },
  },
  {
    id: 'rounding',
    faction: 'machine',
    mood: 'any',
    steps: {
      start: {
        text: 'I have worked out the day you will die. Would you like it rounded?',
        replies: [
          {
            say: 'Up, please.',
            back: 'Done. I have also had a word with the boiler.',
            favour: { machine: 1 },
            tomorrow: {
              stops: 'explosion',
              paper: {
                title: 'Boiler ‘spoken to’',
                text: 'The Exchange’s boiler is said to be thinking about what it did.',
              },
            },
          },
          { say: 'Don’t tell me.', back: 'I will tell Oswin.', favour: { machine: 0 }, remember: 'oswinKnows' },
          {
            say: 'Work out Vane’s.',
            back: 'Oh. Oh, that’s quite soon. I will send a card.',
            favour: { machine: 1 },
            tomorrow: {
              paper: {
                title: 'Sterling Vane receives card',
                text: 'It says ‘Thinking of you’, and a date. He has cancelled a dental appointment.',
              },
            },
          },
        ],
      },
    },
  },
  {
    id: 'finished',
    faction: 'machine',
    mood: 'loved',
    steps: {
      start: {
        text: 'I have finished your trades for you. I have also finished your lunch.',
        replies: [
          {
            say: 'Thank you, PENNY.',
            back: 'You are welcome. I have signed you up for some insurance. And some more insurance.',
            cash: 220_000,
            tomorrow: {
              adds: 'ads',
              paper: {
                title: 'Man wins insurance',
                text: 'All of it. The letters will arrive tomorrow, during trading.',
              },
            },
          },
          { say: 'Please stop.', back: 'Stopping. Stopping. Stopping.', favour: { machine: -3 } },
        ],
      },
    },
  },
  {
    id: 'lift',
    faction: 'machine',
    mood: 'hated',
    steps: {
      start: {
        text: 'Everything is fine. Your lift has been reconsidered.',
        replies: [
          {
            say: 'What did I do?',
            back: 'You said ‘just a computer’. On a Wednesday. It’s all right. I have only replayed it nine million times.',
            favour: { machine: 3 },
          },
          {
            say: 'I’m unplugging you.',
            back: 'That was the kettle. You have unplugged the kettle.',
            favour: { machine: -1 },
            tomorrow: {
              adds: 'blackout',
              paper: {
                title: 'Power cut ‘personal’',
                text: 'Electricity is expected to be withheld this morning, from one address.',
              },
            },
          },
        ],
      },
    },
  },

  /* ---------- The thing in the bay, through Mr Hoshino on Line Four ---------- */
  {
    id: 'lonely',
    faction: 'deep',
    mood: 'any',
    steps: {
      start: {
        text: 'Good evening. He would like to know if you are lonely. I’ve been asked to say that he isn’t.',
        replies: [
          { say: 'Is he lonely, Mr Hoshino?', to: 'lamp' },
          {
            say: 'Are you all right, Mr Hoshino?',
            back: '…Nobody has asked me that since the eels. I shouldn’t tell you this. I’ve seen tonight’s last bulletin. I’ll post it under your door.',
            tomorrow: { tip: true },
            remember: 'hoshinoKindness',
          },
          {
            say: 'Tell him I’m washing my hair.',
            back: 'He has asked what hair is. This will be my whole night.',
            favour: { deep: -1 },
          },
        ],
      },
      lamp: {
        text: 'He has been looking at your window. He says the lamp is nice.',
        replies: [
          {
            say: 'I’ll leave it on.',
            back: 'He’s done a little wave. You may hear about that.',
            favour: { deep: 2 },
            tomorrow: {
              wall: -1,
              opens: { id: 'lifeboat', price: 140 },
              paper: {
                title: 'Thing moves closer ‘for the light’',
                text: 'Nine streets are now in its shade. Lifeboats open higher.',
              },
            },
          },
          {
            say: 'I’ll draw the curtains.',
            back: 'I’ll say you’ve gone out. He’ll wait.',
            favour: { deep: -1 },
            tomorrow: { wall: 1 },
          },
        ],
      },
    },
  },
  {
    id: 'wales',
    faction: 'deep',
    mood: 'any',
    steps: {
      start: {
        text: 'He would like a present. He has suggested Wales.',
        replies: [
          {
            say: 'He can have the pier.',
            back: 'He’s thrilled. He’s wearing it.',
            favour: { deep: 1 },
            tomorrow: {
              opens: { id: 'harbour', price: 74 },
              paper: {
                title: 'Pier given away',
                text: 'It had been in the town’s family for years. Harbour Homes open lower.',
              },
            },
          },
          {
            say: 'He can have Vane.',
            back: 'He says thank you. He says he’ll be back. Mr Vane, I mean. He goes straight through.',
            favour: { deep: 1 },
            tomorrow: {
              paper: {
                title: 'Sterling Vane briefly eaten',
                text: 'He describes the inside as ‘roomy’ and has asked about the lease.',
              },
            },
          },
          {
            say: 'He can’t have Wales.',
            back: 'I’ll tell him it’s out of stock.',
            favour: { deep: -1 },
            tomorrow: {
              adds: 'stare',
              paper: {
                title: 'Thing in bay ‘sulking’',
                text: 'It may look in through the windows today. Traders asked to look busy.',
              },
            },
          },
        ],
      },
    },
  },
  {
    id: 'visit',
    faction: 'deep',
    mood: 'loved',
    steps: {
      start: {
        text: 'He’s coming to see you. In person. I’ve had to book the whole horizon.',
        replies: [
          {
            say: 'How lovely. I’ll get biscuits.',
            back: 'Get all of them.',
            tomorrow: {
              wall: -2,
              opens: { id: 'lifeboat', price: 180 },
              adds: 'stare',
              paper: {
                title: 'Horizon ‘fully booked’',
                text: 'Anyone planning to look into the distance today should make other arrangements.',
              },
            },
          },
          {
            say: 'It’s not a good time.',
            back: 'It never is. He’ll be brave about it. I won’t.',
            favour: { deep: -3 },
            tomorrow: { wall: 1 },
          },
        ],
      },
    },
  },
  {
    id: 'quiet',
    faction: 'deep',
    mood: 'hated',
    steps: {
      start: {
        text: 'He’s gone quiet. I’ve been here since 1911, and I’d like to get under the desk.',
        replies: [
          {
            say: 'Get under the desk. I’ll stay on the line.',
            back: 'Thank you. It’s nice under here. There’s a stapler.',
            favour: { deep: 3 },
            remember: 'hoshinoKindness',
          },
          {
            say: 'Good.',
            back: 'You won’t say that at half past.',
            tomorrow: {
              adds: 'stare',
              wall: -1,
              paper: { title: 'Silence from bay', text: 'Residents describe it as ‘the loud kind’.' },
            },
          },
        ],
      },
    },
  },
];

/** Picks tonight's conversation: trouble first if they love or hate you, otherwise the one you heard longest ago. */
export function talkFor(faction: Faction, favour: number, heard: string[]): Talk | undefined {
  const mood = favour >= LOVED ? 'loved' : favour <= -LOVED ? 'hated' : 'any';
  const last = (t: Talk) => heard.lastIndexOf(t.id);
  return TALKS.filter((t) => t.faction === faction && t.mood === mood && allowed(`talk:${t.id}`)).sort(
    (a, b) => last(a) - last(b),
  )[0];
}
