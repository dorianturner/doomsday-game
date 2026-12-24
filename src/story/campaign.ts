/**
 * What carries over from one day to the next: money, friendships, deals, tickets, and whatever you agreed to last night.
 * Pure rules, plain JSON, no screens. The pit's rules (sim/) know nothing about this. This knows about them.
 */
import type { Keepsake } from './finale';
import {
  CONTRACTS,
  CONTRACT_IDS,
  type Contract,
  type Offer,
  terms,
  MISSIONS,
  STANDS,
  TUNING,
  type DealId,
  type Owner,
  type Power,
  type StandId,
} from '../sim/content';
import { shuffle } from '../sim/rng';
import type { Day, DaySetup } from '../sim/types';
import { CLIENTS, client, visitOn, type ClientId, type Outcome, type Visit } from './clients';
import { DAYS, type DayScript } from './days';
import { ON_SALE, TICKETS, buyIn, chipWorth } from './money';
import { BEST, FINE, WORST, shift, type Mood } from './mood';
import { ORDER, POWERS, isAllowed, ringing } from './powers';

export const SAVE_VERSION = 14;
export const NAMES = ['You', 'Mags', 'Oswin'] as const;
export type Name = (typeof NAMES)[number];

/** What somebody has done to a stall, and when it's over. */
export interface Signed {
  deal: DealId;
  /** The first day it's true, and the last. */
  from: number;
  until: number;
  /** They're fond of you, so the first day comes without the catch. */
  gift: boolean;
}
/** Something that happened, for tomorrow's paper. */
export interface Story {
  title: string;
  /** You did this. */
  mine: boolean;
  /** Whose picture goes with it: a face, or one of the four powers. */
  face?: string;
  /** Which stall it's about. */
  stall?: StandId;
  /** How much of a story it is. The biggest leads tomorrow's paper. */
  size?: number;
}
export interface DayResult {
  day: number;
  chips: number;
  kept: number;
  broken: number;
}
export interface Campaign {
  version: number;
  seed: number;
  /** 1 to 7. */
  day: number;
  /** The day is done and you are still in the office. */
  evening: boolean;
  /** You have had your evening with somebody, whatever came of it. */
  rung: boolean;
  atOffice: boolean;
  /** Who you're spending tonight with. Once it's settled there's no going back. */
  with: Power | null;
  /** How many evenings you've spent with each of them. */
  evenings: Record<Power, number>;
  /** Pounds. */
  bank: number;
  /** Promises kept, less promises broken, and what you did last time. */
  clients: Record<ClientId, { bond: number; last: Outcome | null }>;
  powers: Record<Power, Mood>;
  contracts: Contract[];
  deals: Partial<Record<StandId, Signed>>;
  /** How many times you've picked up to each of them, and on older saves how often you signed. */
  signed: Record<Power, number>;
  /** Whose call you took this morning. */
  caller: Power | null;
  /** The stalls you've been shown the card for. */
  seen: StandId[];
  tickets: Name[];
  /** What you saved from the office on the last night. */
  took: Keepsake[];
  /** What was done last night, until the paper has been printed. */
  last: { by: Power } | null;
  news: Story[];
  history: DayResult[];
}

const everyone = <K extends string, V>(keys: readonly K[], v: () => V): Record<K, V> =>
  Object.fromEntries(keys.map((k) => [k, v()])) as Record<K, V>;

export const newCampaign = (seed: number): Campaign => ({
  version: SAVE_VERSION,
  seed,
  day: 1,
  evening: false,
  rung: false,
  atOffice: false,
  bank: buyIn(1),
  clients: everyone(
    CLIENTS.map((c) => c.id),
    () => ({ bond: 0, last: null }),
  ),
  powers: everyone(ORDER, () => FINE as Mood),
  deals: {},
  contracts: [],
  signed: everyone(ORDER, () => 0),
  caller: null,
  seen: [],
  with: null,
  evenings: everyone(ORDER, () => 0),
  tickets: [],
  took: [],
  last: null,
  news: [],
  history: [],
});

/** The story used to last ten days. This is the same place in it, now that it's a week. */
const WEEK = [1, 2, 3, 3, 4, 5, 5, 6, 6, 7];
const inWeek = (day: number): number => WEEK[Math.max(0, Math.min(WEEK.length, day) - 1)];
export function upgrade(saved: unknown): Campaign | null {
  const c = convert(saved);
  if (!c || (saved as Campaign).version >= 12) return c;
  const deals = Object.entries(c.deals).map(([id, s]) => [id, { ...s, from: inWeek(s.from), until: inWeek(s.until) }]);
  return { ...c, day: inWeek(c.day), deals: Object.fromEntries(deals) };
}
/** Brings an old save up to date. Returns null only if it isn't a save at all. */
function convert(saved: unknown): Campaign | null {
  const oldSave = saved as Campaign | null;
  const c = oldSave && { ...oldSave };
  if (!c || typeof c.day !== 'number' || typeof c.bank !== 'number') return null;
  if (c.version === SAVE_VERSION) return c;
  // Old fixed-term agreements run to their printed expiry.
  c.contracts ??= [];
  c.took ??= [];
  // Yesterday's news had no sizes. It still prints, takings first.
  if (c.version === 13 || c.version === 12 || c.version === 11 || c.version === 10)
    return { ...c, version: SAVE_VERSION };
  if (c.version === 9) return { ...c, version: SAVE_VERSION, atOffice: false };
  const fresh = newCampaign(c.seed ?? 1);
  if (c.version === 8 || c.version === 7) return { ...c, version: SAVE_VERSION, atOffice: false, seen: [] };
  if (c.version === 6) {
    // There was one deal for each of them then. The Machine's has gone, so it gets another of its own.
    const was: Record<Power, DealId> = { council: 'rounded', church: 'forgive', machine: 'multi', bay: 'deep' };
    const { visited, ...rest } = c as Campaign & { visited?: Power | null };
    const deals = Object.entries(c.deals).map(([id, d]) => {
      const { by, ...when } = d as unknown as Signed & { by: Power };
      return [id, { ...when, deal: was[by] }];
    });
    return {
      ...fresh,
      ...rest,
      seen: [],
      version: SAVE_VERSION,
      deals: Object.fromEntries(deals),
      caller: visited ?? null,
    };
  }
  if (c.version !== 4 && c.version !== 5) return { ...fresh, day: c.day, bank: c.bank };
  // Laws became deals and moods became friendships. The money, the seats and who you've met are still yours.
  const old = c as unknown as { clients?: Record<string, { mood: number; last: Outcome | null }> };
  return {
    ...fresh,
    day: c.day,
    bank: c.bank,
    evening: c.evening,
    rung: c.rung,
    with: c.with ?? null,
    evenings: { ...fresh.evenings, ...c.evenings },
    powers: { ...fresh.powers, ...c.powers },
    tickets: c.tickets ?? [],
    history: c.history ?? [],
    clients: Object.fromEntries(
      CLIENTS.map(({ id }) => {
        const was = old.clients?.[id];
        return [id, { bond: [WORST, -1, 0, 2][was?.mood ?? 2], last: was?.last ?? null }];
      }),
    ) as Campaign['clients'],
  };
}

export const script = (c: Campaign): DayScript => DAYS[c.day - 1];
export const isLastDay = (c: Campaign): boolean => c.day >= DAYS.length;
export const daySeed = (c: Campaign): number => (c.seed + c.day * 7919) | 0;
/** You can't cover this morning's buy-in, so Mags does. She doesn't ask for it back. */
export const bailedOut = (c: Campaign): boolean => c.bank < buyIn(c.day);

/* ---------- the waiting room ---------- */

export interface Promise_ {
  client: ClientId;
  visit: Visit;
  taken: boolean;
}
/** Legacy campaign replays and trading-only controls can still omit jobs. */
export const agree = (promises: Promise_[]): DaySetup['jobs'] =>
  promises
    .filter((p) => p.taken)
    .map((p) => ({ client: p.client, kind: MISSIONS[p.client].kind, ...terms(p.visit.day) }));

/** The people you've kept two promises to, and the ones you've broken two to. */
export const friendsOf = (c: Campaign): ClientId[] => CLIENTS.map((p) => p.id).filter((id) => c.clients[id].bond >= 2);
export const foesOf = (c: Campaign): ClientId[] => CLIENTS.map((p) => p.id).filter((id) => c.clients[id].bond <= WORST);
/** What's signed for this stall on that day. */
export const dealOn = (c: Campaign, id: StandId, day = c.day): Signed | null => {
  const s = c.deals[id];
  return s && day >= s.from && day <= s.until ? s : null;
};

/** The day's setup, with last night and this morning added. */
export function setupFor(c: Campaign, promises: Promise_[] = []): DaySetup {
  const s = script(c);
  const board = s.board.slice();
  const on = board.filter((id) => dealOn(c, id));
  return {
    ...s.setup,
    board,
    chips: TUNING.chips,
    contracts: c.contracts.slice(),
    deals: Object.fromEntries(on.map((id) => [id, c.deals[id]!.deal])),
    gifts: on.filter((id) => c.deals[id]!.gift && c.deals[id]!.from === c.day),
    jobs: agree(promises),
    friends: friendsOf(c),
    foes: foesOf(c),
    task: c.caller,
  };
}

/* ---------- the end of the day ---------- */

const takings = (made: number): string => {
  const n = `£${
    made >= 1e6 || made <= -1e6
      ? `${Math.abs(made / 1e6)
          .toFixed(1)
          .replace('.0', '')}m`
      : `${Math.abs(Math.round(made / 1e3))}k`
  }`;
  return made > 0
    ? `Small desk makes ${n} in a day`
    : made < 0
      ? `Small desk mislays ${n}`
      : 'Small desk breaks even. Nobody hurt';
};

const befriended = (id: ClientId): string => `${client(id).name} is now a friend`;
const crossed = (id: ClientId): string => `${client(id).name} is now an enemy`;

/** Pays for the chips, sells back whatever is left, and settles up with everybody. Call once, when the day is done. */
export function bankDay(c: Campaign, d: Day, promises: Promise_[]): void {
  const before = c.bank;
  c.bank = Math.max(0, c.bank - buyIn(c.day)) + d.hand * chipWorth(c.day);
  c.news = [{ title: takings(c.bank - before), mine: true, face: 'mags' }];
  for (const p of promises) {
    const j = d.jobs.find((x) => x.client === p.client);
    const what: Outcome = !p.taken ? 'refused' : j?.status === 'kept' ? 'kept' : 'broken';
    const r = c.clients[p.client];
    r.last = what;
    // Saying no is free, and it isn't news.
    if (what === 'refused') continue;
    const was = r.bond;
    r.bond = Math.max(WORST, Math.min(BEST, r.bond + (what === 'kept' ? 1 : -1)));
    c.news.push({ title: p.visit[what], mine: true, face: p.client, size: what === 'broken' ? 3 : 2 });
    if (was < 2 && r.bond >= 2) c.news.push({ title: befriended(p.client), mine: true, face: p.client, size: 4 });
    if (was > WORST && r.bond <= WORST) c.news.push({ title: crossed(p.client), mine: true, face: p.client, size: 4 });
  }
  c.history.push({
    day: c.day,
    chips: d.hand,
    kept: d.jobs.filter((j) => j.status === 'kept').length,
    broken: d.jobs.filter((j) => j.status === 'broken').length,
  });
  if (c.caller) c.signed[c.caller]++;
  if (d.task?.status === 'kept') {
    c.powers[d.task.who] = shift(c.powers[d.task.who], 1);
    c.news.push({ title: POWERS[d.task.who].done, mine: true, face: d.task.who, size: 1 });
  }
  for (const s of STANDS) if ((c.deals[s.id]?.until ?? 99) <= c.day) delete c.deals[s.id];
  c.evening = true;
  c.rung = false;
  c.atOffice = false;
  c.with = null;
  c.last = null;
  c.caller = null;
}

/* ---------- tickets ---------- */

const BOARDED: Record<Name, string> = {
  You: 'Trader books seat on last ship',
  Mags: 'Seat booked for woman who says she isn’t going',
  Oswin: 'Seat booked for young man with candle',
};

/** What the next ticket costs, whether or not they're on sale yet. Null if there are none left to buy. */
export const nextTicket = (c: Campaign): number | null => TICKETS[c.tickets.length] ?? null;
export const onSale = (c: Campaign): boolean => c.day >= ON_SALE;
export const hasTicket = (c: Campaign, n: Name): boolean => c.tickets.includes(n);
export function buyTicket(c: Campaign, name: Name): boolean {
  const price = nextTicket(c);
  if (price === null || !onSale(c) || price > c.bank || hasTicket(c, name)) return false;
  c.bank -= price;
  c.tickets.push(name);
  c.news.push({ title: BOARDED[name], mine: true, face: name.toLowerCase(), size: 5 });
  return true;
}
/** On the last night a name can be crossed out, and another written in. */
export function rename(c: Campaign, from: Name, to: Name): boolean {
  const i = c.tickets.indexOf(from);
  if (i < 0 || !isLastDay(c) || hasTicket(c, to)) return false;
  c.tickets[i] = to;
  return true;
}

/* ---------- after hours, as it was: nothing offers these now, but older saves keep what they signed ---------- */

/** The stalls you have already stood in front of. Nobody talks to you about one you haven't. */
export const known = (c: Campaign): StandId[] =>
  STANDS.map((s) => s.id).filter((id) => DAYS.some((d, i) => i < c.day && d.board.includes(id)));
// One independent, repeatable rotation per faction. Signing never consumes
// market dice. Show every contract before offering a second copy.
export function proposals(c: Campaign): Offer[] {
  if (c.rung || isLastDay(c)) return [];
  return ORDER.filter(isAllowed).map((p, i) => {
    const cards = CONTRACT_IDS.filter((k) => CONTRACTS[k][0] === p);
    const dice = { rng: (c.seed + 7919 * (i + 1)) | 0 };
    const rotation = [cards[0], ...shuffle(dice, cards.slice(1))];
    return rotation[(c.day - 1) % rotation.length];
  });
}
export const leave = (c: Campaign): void => {
  c.rung = true;
};
export function ring(c: Campaign, card: Contract): boolean {
  if (!c.evening || !proposals(c).some((k) => k === card)) return false;
  const [by, name] = CONTRACTS[card];
  c.contracts.push(card);
  c.with = by;
  c.evenings[by]++;
  c.signed[by]++;
  c.rung = true;
  c.last = { by };
  c.news.push({ title: name + ' signed for the whole desk', mine: true, face: by });
  return true;
}
export function ticketFill(c: Campaign, chips: number) {
  const price = nextTicket(c);
  const cash = Math.max(0, c.bank - buyIn(c.day)) + chips * chipWorth(c.day);
  return price === null ? 1 : Math.min(1, cash / price);
}
export function targetChips(c: Campaign) {
  const price = nextTicket(c);
  return price === null
    ? null
    : Math.max(0, Math.ceil((price - Math.max(0, c.bank - buyIn(c.day))) / chipWorth(c.day)));
}

/** Moves on to tomorrow. Returns false if there isn't one. */
export function nextDay(c: Campaign): boolean {
  if (isLastDay(c)) return false;

  c.day++;
  c.caller = null;
  c.evening = false;
  c.rung = false;
  c.atOffice = false;
  c.with = null;
  return true;
}

/** Two are ringing. Picking one up lets the other ring off. You can change your mind until the bell. */
export function pickUp(c: Campaign, p: Power): boolean {
  if (!ringing(c.day).includes(p)) return false;
  c.caller = p;
  return true;
}
/** Whoever you've picked up to most. Nobody, if it's a tie, and Pip, if you never did. */
export function whoRunsGrimble(c: Campaign): Owner | null {
  const sorted = ORDER.slice().sort((a, b) => c.signed[b] - c.signed[a]);
  if (!c.signed[sorted[0]]) return 'pip';
  return c.signed[sorted[0]] === c.signed[sorted[1]] ? null : sorted[0];
}
export const visitsToday = (c: Campaign): [ClientId, Visit][] =>
  script(c).clients.map((id) => [id, visitOn(id, c.day)!] as [ClientId, Visit]);
export { client };
