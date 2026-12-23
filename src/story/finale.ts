/** After the last bell: what you save from the office, what the thing in the bay has to say, and what everybody you left says about you. */
import type { ClientId } from '../sim/types';
import { hasTicket, whoRunsGrimble, type Campaign } from './campaign';
import { client } from './clients';
import { fateOf } from './endings';
import { TICKETS } from './money';

export type Keepsake = 'kettle' | 'biscuits' | 'harold' | 'pillow' | 'ledger' | 'cat' | 'typewriter' | 'candle';
/** How many you can carry. */
export const ARMFUL = 3;
/** What there is to save, what somebody says when you pick it up, and what the paper says became of it. */
export const KEEPSAKES: {
  id: Keepsake;
  name: string;
  who: 'mags' | 'oswin' | 'penny';
  line: string;
  after: string;
  ashore?: string;
}[] = [
  {
    id: 'kettle',
    name: 'Kettle',
    who: 'mags',
    line: 'Good. The ship’s only got the one.',
    after: 'Has been made an officer.',
    ashore: 'Has been made harbourmaster.',
  },
  { id: 'pillow', name: 'Pillow', who: 'oswin', line: 'It came with the desk!', after: 'Still not being mentioned.' },
  {
    id: 'ledger',
    name: 'Ledger',
    who: 'penny',
    line: 'Page nine. That is my favourite.',
    after: 'Balances, apart from you.',
  },
  {
    id: 'biscuits',
    name: 'Biscuits',
    who: 'oswin',
    line: 'I’ll guard them with my *life*!',
    after: 'Did not survive the night.',
  },
  {
    id: 'harold',
    name: 'Harold',
    who: 'mags',
    line: 'He never did like boats.',
    after: 'Has the best view in the bay.',
  },
  {
    id: 'cat',
    name: 'A cat',
    who: 'penny',
    line: 'It was not on the list. It is now.',
    after: 'Has a cabin. You have half of one.',
    ashore: 'Has your chair. You have the wall.',
  },
  {
    id: 'typewriter',
    name: 'Typewriter',
    who: 'oswin',
    line: 'It’s *heavier* than it looks!',
    after: 'Is the anchor now.',
    ashore: 'Is holding the door shut.',
  },
  { id: 'candle', name: 'Candle', who: 'mags', line: 'We’ve been here before.', after: 'Worth forty pence again.' },
];
export const keepsake = (id: Keepsake) => KEEPSAKES.find((k) => k.id === id)!;

/** It stays wherever you do. */
export const became = (c: Campaign, k: (typeof KEEPSAKES)[number]): string =>
  (!hasTicket(c, 'You') && k.ashore) || k.after;
/** The biggest type they've got. */
export function splash(c: Campaign): string {
  const you = hasTicket(c, 'You');
  const first = c.took[0] && keepsake(c.took[0]);
  const what = first ? (first.id === 'harold' ? first.name : first.name.toLowerCase()) : 'nothing';
  if (you) return c.tickets.length > 1 ? `Local trader saves ${what}` : `Local trader leaves alone, with ${what}`;
  return c.tickets.length ? 'Local trader sends staff to sea' : 'Local trader stays in. Sea comes round';
}

/** Mr Hoshino does the talking. It does the noise. */
export function translated(c: Campaign): string[] {
  return [
    'He says hello.',
    'He says he’s watched you all week, through the window. He thought you’d *wave*.',
    fateOf(c, 'hoshino') === 'bad'
      ? 'He says he remembers you. He’s *asked* me not to say how.'
      : 'He says you’re the only one who ever kept still for him.',
    'He’d like to know if it was something he did.',
  ];
}
/** And then one thing it says for itself, very quietly. */
export const ITSELF = { leaving: 'Safe trip.', staying: 'Neighbours, then.' };

type Left = Exclude<ClientId, 'hoshino'>;
/** On the harbour wall, looking at the bay. `empty` is for when nobody was on the ship, and `under` for when Pip didn't get the town. */
export const WALL: Record<Left, { good: string; bad: string; empty?: string; under?: string }> = {
  pellow: { good: 'I’ve kept your room. It’s a boat now.', bad: 'I’ve let your room. To the sea.' },
  pip: {
    good: 'I’m in charge of the town now. Bedtime’s at seven.',
    under: 'I’ve made an offer for the town. In *crayon*.',
    bad: 'I’m telling *everyone*.',
  },
  crumb: {
    good: 'I said a prayer. I kept the change.',
    bad: 'I’d pray for them. But there’s a queue.',
    empty: 'I blessed the ship. It’s the only one that got away.',
  },
  thrupp: {
    good: 'Finest retreat I ever saw.',
    bad: 'Deserters. *Well* organised, mind.',
    empty: 'Nobody aboard. Best-kept ship I ever saw.',
  },
  vane: {
    good: 'I had money on them. Don’t tell anybody.',
    bad: 'I’d have sunk it by now.',
    empty: 'I had money on nobody going. It’s my first win.',
  },
};
export const STAYED = {
  mags: 'Somebody had to do the washing up.',
  oswin: 'They’re waving! Are they waving? I’m *waving*!',
  /** There's nobody on it. */
  oswinAlone: 'There’s nobody on it! I’m waving *anyway*!',
};
export const COUNTED = 'I have counted who is left. It is a good number. I will count again tomorrow.';
/** Some time later, under the sea, the phone rings. */
export const OPEN = 'Grimble and Co. We are open.';

export interface Watcher {
  face: string;
  name: string;
  /** You don't say anything. You never have. */
  text: string | null;
}
/** Everybody on the wall, left to right. PENNY is always on the end. */
export function watching(c: Campaign): Watcher[] {
  const empty = !c.tickets.length;
  const row: Watcher[] = (Object.keys(WALL) as Left[]).map((id) => {
    const says = WALL[id];
    const fine = (whoRunsGrimble(c) !== 'pip' && says.under) || says.good;
    const text = (empty && says.empty) || (fateOf(c, id) === 'bad' ? says.bad : fine);
    return { face: id, name: client(id).name, text };
  });
  if (!hasTicket(c, 'You')) row.push({ face: 'you', name: 'You', text: null });
  if (!hasTicket(c, 'Mags')) row.push({ face: 'mags', name: 'Mags', text: STAYED.mags });
  if (!hasTicket(c, 'Oswin'))
    row.push({ face: 'oswin', name: 'Oswin', text: empty ? STAYED.oswinAlone : STAYED.oswin });
  row.push({ face: 'machine', name: 'PENNY', text: COUNTED });
  return row;
}
/** Everything you made in the week, seats included, in pounds. Big numbers lose the small change. */
export function madeInAll(c: Campaign): number {
  const n = c.bank + TICKETS.slice(0, c.tickets.length).reduce((sum, t) => sum + t, 0);
  return n < 1e6 ? n : Math.floor(n / 1e5) * 1e5;
}
