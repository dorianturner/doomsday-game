/**
 * Everything you would tune or write by hand lives in this file: tradeables, headlines, contracts, bulletins, numbers.
 * Adding a tradeable or a headline should never need a change to the rules in day.ts.
 */
export const TUNING = {
  pennySurcharge: 250_000,
  loan: 1_000_000,
  loanRepay: 1_500_000,
  /** Each trade uses this share of what you are worth. */
  stakeShare: 1 / 3,
  /** A 10% price move pays this many times 10% of the stake. */
  leverage: 1.6,
  maxNerve: 3,
  newsSize: [0.105, 0.155] as const,
  sabotageSize: 0.115,
  sabotages: 2,
  /** How hard the next tradeable moves the other way, and how long that takes. */
  knockShare: 0.55,
  knockDelay: 2.4,
  cashOutShare: 0.95,
  maxCalls: 2,
  maxContracts: 2,
};

export type TradeableId = 'harbour' | 'candle' | 'machine' | 'bone' | 'barrel' | 'lifeboat' | 'relic' | 'fog';

export interface Tradeable {
  id: TradeableId;
  name: string;
  /** One line on the card. Every tradeable must play differently, not just have a different name. */
  trait: string;
  /** Seconds of warning before its news lands. */
  tell: number;
  /** Size of its moves, 1 is normal. */
  swing: number;
  /** Seconds of holding a winner for each step of nerve. */
  ripen: number;
  canShort: boolean;
  /** Price is hidden until you own it. */
  hidden?: boolean;
  /** Share of a fall that it really suffers. */
  cushion?: number;
  /** Jumps by this much whenever you sabotage anything. */
  onSabotage?: number;
  up: string[];
  down: string[];
  sabotage: string;
}

/** The order matters. On any board, when one falls the next one along rises, and the last feeds the first. */
export const TRADEABLES: Tradeable[] = [
  {
    id: 'harbour',
    name: 'Harbour Homes',
    trait: 'Oswin’s mum lives here',
    tell: 2.6,
    swing: 1,
    ripen: 4.5,
    canShort: true,
    up: [
      'Sea wall ‘probably fine’, says council',
      'Seafront now closer to sea. Buyers thrilled',
      'Waves smaller than yesterday',
    ],
    down: ['Sea found in kitchens', 'Local pier missing. So are witnesses', 'Estate agent starts praying on air'],
    sabotage: 'Someone rang the sea wall bell',
  },
  {
    id: 'candle',
    name: 'Candle & Robe',
    trait: 'Big swings when people pray',
    tell: 2.6,
    swing: 1.2,
    ripen: 4.5,
    canShort: true,
    up: ['God names favourite candle', 'Robes are back, says everyone in a robe', 'Power cut in six counties'],
    down: ['Wrong god, church admits', 'Cult goes electric', 'Choir asks for money back'],
    sabotage: 'Church shut. ‘Too many candles’',
  },
  {
    id: 'machine',
    name: 'The Machine',
    trait: 'Twitches early. It already knows',
    tell: 4.2,
    swing: 1,
    ripen: 4.5,
    canShort: true,
    up: ['Computer apologises in advance', 'Machine promoted. By Machine', 'Machine passes exam it wrote'],
    down: [
      'Machine asks what death is. Markets wait',
      'Data centre underwater, literally',
      'Machine takes up painting. Refuses to stop',
    ],
    sabotage: 'Machine unplugged by hand. Whose hand?',
  },
  {
    id: 'bone',
    name: 'Bone Futures',
    trait: 'Wild. Moves twice as far',
    tell: 2.2,
    swing: 1.8,
    ripen: 5.5,
    canShort: true,
    up: [
      'Graveyard reports record footfall',
      'Skeleton found. Skeleton asks for lawyer',
      'Nation’s dead ‘surprisingly organised’',
    ],
    down: ['Too many bones, say experts', 'Femur bubble bursts', 'Bones were wood, buyers learn'],
    sabotage: 'Crypt left open overnight. Stock walks out',
  },
  {
    id: 'barrel',
    name: 'Salt & Barrel',
    trait: 'Slow and steady. Nerve builds fast',
    tell: 2.6,
    swing: 0.6,
    ripen: 2.2,
    canShort: true,
    up: ['Family of four moves into barrel', 'Salt is the new gold, says salt man', 'Nation discovers pickling'],
    down: ['Fresh fish walks into town', 'Barrel found to contain previous owner', 'Man eats last turnip, feels fine'],
    sabotage: 'Salt found to be sand',
  },
  {
    id: 'lifeboat',
    name: 'Lifeboats Ltd',
    trait: 'Jumps when anyone commits sabotage',
    tell: 2.6,
    swing: 1,
    ripen: 4.5,
    canShort: true,
    onSabotage: 0.09,
    up: ['Lifeboat drill ends with no one coming back', 'Mayor seen buying oars', 'Boat with roof called ‘a house’'],
    down: ['Lifeboats ‘mostly for show’', 'Oars sold separately', 'Holes were a feature, says maker'],
    sabotage: 'Lifeboats painted on wall, police say',
  },
  {
    id: 'relic',
    name: 'Saintly Relics',
    trait: 'Nobody dares short it. Falls half as far',
    tell: 2.6,
    swing: 1,
    ripen: 5.5,
    canShort: false,
    cushion: 0.5,
    up: ['Finger points at buyer. Price doubles', 'Saint confirmed dead, still working', 'Relic blinks'],
    down: ['Saint had eleven toes, all for sale', 'Holy tooth was a mint', 'Relic asks to go home'],
    sabotage: 'Saint’s hand caught in till',
  },
  {
    id: 'fog',
    name: 'Fog',
    trait: 'You can’t see the price until you own it',
    tell: 3,
    swing: 1.4,
    ripen: 3.5,
    canShort: true,
    hidden: true,
    up: [
      'Fog rolls in. Fog stays for dinner',
      'Can’t see a thing, says delighted fog trader',
      'Something in fog pays well',
    ],
    down: ['Brief sunshine. Panic', 'Fog was smoke all along', 'Fog lifts. Wish it hadn’t'],
    sabotage: 'Lighthouse switched on. Fog embarrassed',
  },
];

export const tradeable = (id: TradeableId): Tradeable => TRADEABLES.find((t) => t.id === id)!;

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

export type ContractKind = 'crash' | 'save' | 'nerve' | 'clean' | 'throw' | 'both' | 'vigil' | 'streak';

export interface ContractDef {
  kind: ContractKind;
  from: string;
  /** {x} is replaced by the tradeable's name. */
  title: string;
  pitch: string;
  reward: number;
  /** Lost at the bell if you took it and did not do it. */
  forfeit: number;
  goal: number;
  needsTarget: boolean;
  needsShort?: boolean;
}

/** A good contract makes you play the same market in a way you otherwise would not. */
export const CONTRACTS: ContractDef[] = [
  {
    kind: 'crash',
    from: 'The Undertakers’ Guild',
    title: 'Ruin {x}',
    pitch: 'Below 85p at the bell. They won’t ask how.',
    reward: 550_000,
    forfeit: 150_000,
    goal: 85,
    needsTarget: true,
  },
  {
    kind: 'save',
    from: 'A worried widow',
    title: 'Keep {x} afloat',
    pitch: 'At 105p or more at the bell. It’s all she has.',
    reward: 450_000,
    forfeit: 100_000,
    goal: 105,
    needsTarget: true,
  },
  {
    kind: 'nerve',
    from: 'Mags',
    title: 'Show some spine',
    pitch: 'Cash in one trade at times three.',
    reward: 300_000,
    forfeit: 100_000,
    goal: 1,
    needsTarget: false,
  },
  {
    kind: 'clean',
    from: 'The Regulator',
    title: 'Behave yourself',
    pitch: 'No sabotage all day. He’ll be watching.',
    reward: 250_000,
    forfeit: 250_000,
    goal: 1,
    needsTarget: false,
  },
  {
    kind: 'throw',
    from: 'Sterling Vane',
    title: 'Lose to me',
    pitch: 'Close a trade at least £60k down. He wants to enjoy it.',
    reward: 350_000,
    forfeit: 100_000,
    goal: 60_000,
    needsTarget: false,
  },
  {
    kind: 'both',
    from: 'The Twins',
    title: 'Both sides of {x}',
    pitch: 'Make money buying it and make money shorting it.',
    reward: 500_000,
    forfeit: 100_000,
    goal: 2,
    needsTarget: true,
    needsShort: true,
  },
  {
    kind: 'vigil',
    from: 'The Church',
    title: 'Keep faith with {x}',
    pitch: 'Hold it 18 seconds without letting go.',
    reward: 300_000,
    forfeit: 100_000,
    goal: 18,
    needsTarget: true,
  },
  {
    kind: 'streak',
    from: 'PENNY',
    title: 'Be like me',
    pitch: 'Three winning trades in a row. No mistakes. :)',
    reward: 350_000,
    forfeit: 100_000,
    goal: 3,
    needsTarget: false,
  },
];
