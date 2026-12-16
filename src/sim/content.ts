/**
 * Everything you would tune or write by hand lives in this file: numbers, the stands in the pit, their headlines, bulletins.
 * Adding a stand or a headline should never need a change to the rules in day.ts.
 */
export const TUNING = {
  pennySurcharge: 250_000,
  /** The three sizes of bet, as a share of what you are worth. */
  bets: [0.1, 0.25, 0.5] as const,
  /** A 10% price move pays this many times 10% of your bet. */
  leverage: 2,
  /** Seconds of people running to a stand before its price really goes. This is the player's warning. */
  gather: 2.8,
  /** How fast a run moves, as a share of the price each second, and how that grows. */
  pace: 0.045,
  quicken: 0.005,
  /** Chance each second that a run ends, and how that grows. The player is shown this number. */
  risk: 0.02,
  nerves: 0.013,
  /** Where a burst bubble lands, compared with where it started. */
  burstTo: [0.62, 0.74] as const,
  /** Where a panic lands when somebody rich steps in. */
  rescueTo: [1.02, 1.12] as const,
  /** How often a crowd that has just been burned runs straight to another stand. */
  chain: 0.55,
  cashOutShare: 0.95,
};

export type StandId = 'harbour' | 'candle' | 'machine' | 'bone' | 'barrel' | 'lifeboat' | 'relic' | 'fog' | 'lemon';

export interface StandDef {
  id: StandId;
  name: string;
  short: string;
  /** Who is shouting. */
  seller: string;
  /** One line. Every stand must play differently, not just look different. */
  trait: string;
  /** Speed of its runs. 1 is normal. */
  swing: number;
  /** How nervous its runs are. 1 is normal. */
  risk: number;
  canShort: boolean;
  /** It never has a panic. */
  neverFalls?: boolean;
  /** Price is hidden until you own some. */
  hidden?: boolean;
  /** A crowd rushes here whenever you ruin something. */
  rushOnRuin?: boolean;
  up: string[];
  down: string[];
  ruin: string;
}

export const STANDS: StandDef[] = [
  {
    id: 'harbour',
    name: 'Harbour Homes',
    short: 'Harbour',
    seller: 'Desmond',
    trait: 'Steady, for a place that’s sinking',
    swing: 1,
    risk: 1,
    canShort: true,
    up: [
      'Sea wall ‘probably fine’, says council',
      'Seafront now closer to sea. Buyers thrilled',
      'Every room now has a pool',
    ],
    down: ['Sea found in kitchens', 'Local pier missing. So are witnesses', 'Estate agent starts praying on air'],
    ruin: 'Someone rang the sea wall bell',
  },
  {
    id: 'candle',
    name: 'Candle & Robe',
    short: 'Candles',
    seller: 'Brother Wick',
    trait: 'Big, slow, holy bubbles',
    swing: 1.1,
    risk: 0.9,
    canShort: true,
    up: ['God names favourite candle', 'Robes are back, says everyone in a robe', 'Power cut in six counties'],
    down: ['Wrong god, church admits', 'Cult goes electric', 'Choir asks for money back'],
    ruin: 'Church shut. ‘Too many candles’',
  },
  {
    id: 'machine',
    name: 'The Machine',
    short: 'Machine',
    seller: 'Unit 4',
    trait: 'Goes up fast. Goes off early',
    swing: 1.55,
    risk: 1.7,
    canShort: true,
    up: ['Computer apologises in advance', 'Machine promoted. By Machine', 'Machine passes exam it wrote'],
    down: [
      'Machine asks what death is. Markets wait',
      'Data centre underwater, literally',
      'Machine takes up painting. Refuses to stop',
    ],
    ruin: 'Machine unplugged by hand. Whose hand?',
  },
  {
    id: 'bone',
    name: 'Bone Futures',
    short: 'Bones',
    seller: 'Gerald',
    trait: 'Wild, both ways',
    swing: 1.35,
    risk: 1.2,
    canShort: true,
    up: [
      'Graveyard reports record footfall',
      'Skeleton found. Skeleton asks for lawyer',
      'Nation’s dead ‘surprisingly organised’',
    ],
    down: ['Too many bones, say experts', 'Femur bubble bursts', 'Bones were wood, buyers learn'],
    ruin: 'Crypt left open overnight. Stock walks out',
  },
  {
    id: 'barrel',
    name: 'Salt & Barrel',
    short: 'Barrels',
    seller: 'Big Norman',
    trait: 'Slow. Hardly ever bursts',
    swing: 0.6,
    risk: 0.45,
    canShort: true,
    up: ['Family of four moves into barrel', 'Salt is the new gold, says salt man', 'Nation discovers pickling'],
    down: ['Fresh fish walks into town', 'Barrel found to contain previous owner', 'Man eats last turnip, feels fine'],
    ruin: 'Salt found to be sand',
  },
  {
    id: 'lifeboat',
    name: 'Lifeboats Ltd',
    short: 'Lifeboats',
    seller: 'Cap’n Sue',
    trait: 'Everyone runs here when you ruin something',
    swing: 1.1,
    risk: 1,
    canShort: true,
    rushOnRuin: true,
    up: ['Lifeboat drill ends with no one coming back', 'Mayor seen buying oars', 'Boat with roof called ‘a house’'],
    down: ['Lifeboats ‘mostly for show’', 'Oars sold separately', 'Holes were a feature, says maker'],
    ruin: 'Lifeboats painted on wall, police say',
  },
  {
    id: 'relic',
    name: 'Saintly Relics',
    short: 'Relics',
    seller: 'Sister Pru',
    trait: 'Nobody dares short it',
    swing: 0.95,
    risk: 0.9,
    canShort: false,
    up: ['Finger points at buyer. Price doubles', 'Saint confirmed dead, still working', 'Relic blinks'],
    down: ['Saint had eleven toes, all for sale', 'Holy tooth was a mint', 'Relic asks to go home'],
    ruin: 'Saint’s hand caught in till',
  },
  {
    id: 'fog',
    name: 'Fog',
    short: 'Fog',
    seller: 'Nobody',
    trait: 'No price till you own some',
    swing: 1.25,
    risk: 1,
    canShort: true,
    hidden: true,
    up: [
      'Fog rolls in. Fog stays for dinner',
      'Can’t see a thing, says delighted fog trader',
      'Something in fog pays well',
    ],
    down: ['Brief sunshine. Panic', 'Fog was smoke all along', 'Fog lifts. Wish it hadn’t'],
    ruin: 'Lighthouse switched on. Fog embarrassed',
  },
  {
    id: 'lemon',
    name: 'Pip’s Lemonade',
    short: 'Lemonade',
    seller: 'A smaller child',
    trait: 'Never falls. He won’t allow it',
    swing: 0.85,
    risk: 1.25,
    canShort: true,
    neverFalls: true,
    up: ['Boy, nine, buys Portugal', 'Lemonade now accepted as tax', 'All other drinks withdrawn. No reason given'],
    down: ['Lemon found to be a small melon', 'Bedtime moved to seven', 'Boy’s mother asks for a word'],
    ruin: 'Lemonade is ‘mostly sink’, says sink',
  },
];

export const stand = (id: StandId): StandDef => STANDS.find((t) => t.id === id)!;

/** Things that go wrong in the building. Each one warns you first, then changes what you should do. */
export const INCIDENTS = {
  /** The boiler goes. Nobody can trade while you are put through to somewhere else. Prices carry on. */
  explosion: { warn: 4, lasts: 10 },
  /** Lights out. You can still trade, if you can remember where everything was. */
  blackout: { warn: 3, lasts: 6 },
  /** It sits on a stand until shooed. */
  goose: { warn: 1.5, lasts: 9 },
  /** The thing in the bay looks in. Everything holds its breath, then every run turns round. */
  stare: { warn: 3, lasts: 3.5 },
  /** Insurance pop-ups. One of them is real. */
  ads: { warn: 1, lasts: 0 },
} as const;
export type IncidentKind = keyof typeof INCIDENTS;
export const GOOSE_SHOOS = 3;
/** The most adverts on screen at once. */
export const MAX_ADS = 2;

export const COVER = { cost: 60_000, pays: 500_000, seconds: 45 };

/** The nine bulletins the lever draws three from. The player sees these numbers, and the odds shown are worked out from them. */
export const BULLETINS: readonly (readonly [number, string])[] = [
  [0, 'It has gone back to sleep, says man'],
  [0, 'Tide goes out. Crowd weeps'],
  [1, 'Light drizzle'],
  [1, 'Something exhales'],
  [2, 'Second moon sighted'],
  [3, 'It has rolled over'],
  [3, 'It has stood up'],
  [4, 'It has seen us'],
  [5, 'It is running'],
];
