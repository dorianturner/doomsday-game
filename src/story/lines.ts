/** Words that depend on what you did. Kept apart from the screens so a test can read every one of them. */
import type { Owner } from '../sim/content';
import type { Name } from './campaign';
import type { Line } from './director';

/** Two people and a Machine you share an office with. Said once, on the first morning. */
export const STAFF: Line[] = [
  { who: 'mags', text: 'I’m Mags. I’ve kept this desk alive for thirty years.' },
  { who: 'mags', text: 'You own it. Try not to touch anything.' },
  { who: 'oswin', text: 'I’m Oswin! It’s my second week! That was my *candle*!' },
  { who: 'penny', text: 'I am PENNY. I add things up. I have added you up.' },
  { who: 'mags', text: 'There are people waiting. They’ll all want something. Promise what you can keep.' },
];
/** How the end of the world is treating them. One set for every morning after the first. */
export const MORNINGS: Line[][] = [
  STAFF,
  [
    { who: 'mags', text: 'The sea’s on my road. It’s wiped its feet, I’ll give it that.' },
    { who: 'oswin', text: 'It sat up! I could see it from my bath! It could see *me* in my bath!' },
    { who: 'penny', text: 'I was asked if I am worried. I have looked up ‘worried’.' },
  ],
  [
    { who: 'mags', text: 'My lodger’s bought a lifeboat. He keeps it in the hall.' },
    { who: 'oswin', text: 'Mum’s knitted me a lifejacket! It’s wool! It’s *really* heavy!' },
    { who: 'penny', text: 'I would float. Briefly.' },
  ],
  [
    { who: 'oswin', text: 'My bus doesn’t go home any more! There isn’t a home bit!' },
    { who: 'mags', text: 'He slept under his desk. I’ve brought him a pillow. Don’t mention it.' },
    { who: 'penny', text: 'My brother copied me yesterday. I spoke to her. I liked her.' },
  ],
  [
    { who: 'mags', text: 'Two gods, holding hands outside the chip shop. My Harold never held my hand.' },
    { who: 'oswin', text: 'Do you think they’ve told anybody? I’m so *happy* for them!' },
    { who: 'penny', text: 'I have been watching love. It is mostly queueing.' },
  ],
  [
    { who: 'mags', text: 'I’ve put a hat on. It’s a wedding. You wear a hat.' },
    { who: 'oswin', text: 'They’ve asked me to carry the rings! I can’t *lift* the rings!' },
    { who: 'penny', text: 'I wrote the couple a poem. It is their address.' },
  ],
  [
    { who: 'oswin', text: 'I’ve written to Mum! I said I might be late!' },
    { who: 'penny', text: 'I have added it all up again. It was a good desk.' },
    { who: 'mags', text: 'I’ve done the washing up. No sense in leaving it.' },
  ],
];
/** The night the seats go on sale. */
export const SHIP: Line[] = [
  { who: 'mags', text: 'There she is. Five million was for the *first* seat.' },
  { who: 'oswin', text: 'I’ve drawn us on it! That’s you, that’s Mags, and that’s *me*!' },
  { who: 'mags', text: 'One seat each, if you can pay for them. He drew it before he’d seen the other prices.' },
];

/** What gets said when somebody gets a seat. */
export const TICKETED: Record<Name, { who: 'mags' | 'oswin'; text: string }> = {
  You: { who: 'mags', text: 'Very sensible.' },
  Mags: { who: 'mags', text: 'Don’t be daft. …I’ll keep it in my shoe.' },
  Oswin: { who: 'oswin', text: 'Does this include luggage? I’ve brought a typewriter.' },
};
/** And from whoever was stood next to them. */
export const PASSED: Record<'Mags' | 'Oswin', string> = {
  Mags: 'No, no. Quite right.',
  Oswin: 'That’s all right! I like it *here*!',
};
/** While the pen's in your hand. */
export const NAME_IT = 'Paid. It wants a name on it.';
export const RENAMED: Record<Name, string> = {
  You: 'I see.',
  Mags: 'You crossed out a name to write that.',
  Oswin: 'He’ll never know whose it was. I will.',
};

export interface Aboard {
  you: boolean;
  mags: boolean;
  oswin: boolean;
}
export function epilogue(a: Aboard): { title: string; text: string } {
  if (a.you && a.mags && a.oswin)
    return { title: 'Everyone got out', text: 'Mags counts the lifeboats twice. Oswin’s mum was aboard all along.' };
  if (a.you && a.mags)
    return {
      title: 'You left Oswin',
      text: 'He’s waving with both arms. He’s fallen off the roof. He’s waving from the canopy.',
    };
  if (a.you && a.oswin)
    return { title: 'You left Mags', text: 'She said, “Good call.” She’s started charging the sea rent.' };
  if (a.you)
    return { title: 'You got out', text: 'Oswin waves from the window, then the roof, then a passing wardrobe.' };
  if (a.mags && a.oswin)
    return {
      title: 'You stayed',
      text: 'You told them not to look back. They’re looking back. Oswin’s walked into the funnel.',
    };
  if (a.mags) return { title: 'You sent Mags', text: 'She left you the kettle, and a list. You’re already behind.' };
  if (a.oswin) return { title: 'You sent Oswin', text: 'He’s still saying goodbye. The ship left an hour ago.' };
  return { title: 'Nobody left', text: 'The thing in the bay waves. All three of you wave back.' };
}

/** Who ended up in charge of what was left. */
export const GRIMBLE: Record<Owner | 'nobody', { title: string; text: string }> = {
  council: { title: 'The Council runs Grimble', text: 'The end of the world was refused planning permission.' },
  church: { title: 'The Church runs Grimble', text: 'Everybody believes in something now. It’s mostly Barry.' },
  machine: { title: 'The Machine runs Grimble', text: 'Everything is fine. Everyone has been helped.' },
  bay: { title: 'The bay runs Grimble', text: 'It has come ashore, with its husband. They’re very quiet neighbours.' },
  pip: { title: 'Grimble is now Pip’s (Global)', text: 'Bedtime is at seven, for everybody.' },
  nobody: { title: 'Nobody runs Grimble', text: 'All four have claimed victory. So has Pip.' },
};

/** What they say if you go over to them. The big moments are in EVENINGS. */
const NIGHTS = [
  [
    'He’s brought six pencils. Shall I tell him we use ink?',
    'They’re painting over the return fares!',
    'Petty cash is up. It is no longer petty.',
  ],
  [
    'I’ve put the good biscuits up high.',
    'I’ve borrowed binoculars! There’s a light out there! It *waved*!',
    'The sea is now level with petty cash.',
  ],
  [
    'He’s slept in that tie. Twice.',
    'I’ve drawn PENNY on as well! She’s the funnel!',
    'Oswin has practised his knot eleven times.',
  ],
  [
    'He snores in shorthand.',
    'The chair folds flat if you take the wheels off!',
    'My brother offered to copy the key. I said two, please.',
  ],
  [
    'Found my hat. Still smells of the races.',
    'I’ve counted the stairs! There used to be *more*!',
    'The spare key fits neither door. It fits me.',
  ],
  [
    'I’ve put a stitch in his tie. It’ll last the crossing.',
    'I’ve wrapped the biscuits separately. For customs!',
    'He has lost the key. It is round his neck.',
  ],
  ['Leave the cups. Just this once.', 'I’ve left the little light on for PENNY!', 'I shall lock up. I have a key.'],
];
/** Every night, one small thing happens in the office. The tie, the pillow and the key all come back. */
const EVENINGS: Line[][] = [
  [
    { who: 'oswin', text: 'Is it always like this?' },
    { who: 'mags', text: 'No. Some days there’s a bus.' },
    { who: 'penny', text: 'I have reserved three spaces in the ledger. For us.' },
  ],
  [
    { who: 'oswin', text: 'Mags? What do people *wear* to the end of the world?' },
    { who: 'mags', text: 'A tie. Here. It was my Harold’s.' },
    { who: 'oswin', text: 'It’s got anchors on! Tiny little *anchors*!' },
  ],
  SHIP,
  [
    { who: 'oswin', text: 'My desk came with a pillow!' },
    { who: 'mags', text: 'They all do. Go to sleep.' },
    { who: 'penny', text: 'Desks do not come with pillows. I have said nothing.' },
  ],
  [
    { who: 'mags', text: 'It’s a wedding. You’ll need to dance. One, two, three.' },
    { who: 'oswin', text: 'I’m dancing! Mags, am I *dancing*?' },
    { who: 'mags', text: 'You’re standing on me, love.' },
  ],
  [
    { who: 'penny', text: 'Oswin. Hold out your hand.' },
    { who: 'oswin', text: 'It’s a key! What does it open?' },
    { who: 'penny', text: 'Me. Do not let it go to your head.' },
  ],
];
/** The last night depends on how many of you are going. */
const LAST: Line[][] = [
  [
    { who: 'mags', text: 'No berths, then. I’ll put the kettle on.' },
    { who: 'oswin', text: 'I can swim! I’ve got a certificate! It’s for *trying*!' },
    { who: 'penny', text: 'I have ordered three snorkels. They come on Thursday.' },
  ],
  [
    { who: 'mags', text: 'One berth. Three of us. I can add up.' },
    { who: 'oswin', text: 'I could go as *luggage*! I’m very foldable!' },
    { who: 'penny', text: 'I have measured him. He is not.' },
  ],
  [
    { who: 'mags', text: 'Two berths. Three of us. Somebody’s going to be polite.' },
    { who: 'oswin', text: 'We could take *turns*!' },
    { who: 'penny', text: 'It sails once.' },
  ],
  [
    { who: 'mags', text: 'Three berths. I’ve checked. There’s a kettle.' },
    { who: 'oswin', text: 'What about PENNY? She hasn’t got a coat!' },
    { who: 'penny', text: 'I will mind the shop. It is under water. I will mind it there.' },
  ],
];
export const evening = (day: number, berths: number): Line[] => EVENINGS[day - 1] ?? LAST[berths];
export const ALL_EVENINGS: Line[][] = [...EVENINGS, ...LAST];

export function afterWork(c: import('./campaign').Campaign, price: number | null, money: (n: number) => string) {
  const [mags, oswin, penny] = NIGHTS[c.day - 1];
  const has = (who: import('./campaign').Name) => c.tickets.includes(who);
  const fare =
    price === null
      ? 'All three aboard.'
      : price > c.bank
        ? money(price - c.bank) + ' short.'
        : 'We can book another berth.';
  return {
    mags:
      c.day === NIGHTS.length && !has('You') && c.tickets.length === 2
        ? 'You’ve forgotten somebody. You.'
        : c.day === 4 && has('You') && !has('Mags')
          ? 'I see you’ve made your arrangements.'
          : mags,
    oswin:
      c.day === NIGHTS.length && !has('Oswin')
        ? 'I’ve found a very good spot to wave from!'
        : has('Oswin') && c.day === 4
          ? 'I’ve checked it six times! It’s still got my name on!'
          : oswin,
    penny: penny + ' ' + fare,
  };
}
