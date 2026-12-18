/**
 * What carries over from one day to the next: money, friendships, deals, tickets, and whatever you agreed to last night.
 * Pure rules, plain JSON, no screens. The pit's rules (sim/) know nothing about this. This knows about them.
 */
import {
  DEALS,
  FEES,
  instalment,
  MISSIONS,
  STANDS,
  TUNING,
  dealsOf,
  type DealId,
  type Owner,
  type Power,
  type StandId,
} from '../sim/content';
import { pick, rnd, type HasRng } from '../sim/rng';
import type { Day, DaySetup } from '../sim/types';
import { CLIENTS, client, visitOn, type ClientId, type Outcome, type Visit } from './clients';
import { DAYS, type DayScript } from './days';
import { ON_SALE, TICKETS, buyIn, chipWorth } from './money';
import { BEST, FINE, FOND, WORST, shift, type Mood } from './mood';
import { ORDER, POWERS, headline } from './powers';

export const SAVE_VERSION = 10;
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
/** Something that happened, for the overnight news. */
export interface Story {
  title: string;
  /** You did this. */
  mine: boolean;
  /** Whose picture goes with it: a face, or one of the four powers. */
  face?: string;
  /** Which stall it's about. */
  stall?: StandId;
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
  /** 1 to 10. */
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
  deals: Partial<Record<StandId, Signed>>;
  /** How many deals you've made with each of them. */
  signed: Record<Power, number>;
  /** Who you signed with last night. They'll be on the phone this morning. */
  caller: Power | null;
  /** The stalls you've been shown the card for. */
  seen: StandId[];
  tickets: Name[];
  /** What was done last night, until the paper has been printed. */
  last: { set: StandId; by: Power; hurt: Power | null } | null;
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
  signed: everyone(ORDER, () => 0),
  caller: null,
  seen: [],
  with: null,
  evenings: everyone(ORDER, () => 0),
  tickets: [],
  last: null,
  news: [],
  history: [],
});

/** Brings an old save up to date. Returns null only if it isn't a save at all. */
export function upgrade(saved: unknown): Campaign | null {
  const c = saved as Campaign | null;
  if (!c || typeof c.day !== 'number' || typeof c.bank !== 'number') return null;
  if (c.version === SAVE_VERSION) return c;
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
export const COSTS = 2;
export const pays = (client: ClientId, day: number, already: number): number => {
  const size = DAYS[day - 1].board.length;
  return FEES[client][size - 2] + instalment(size) * already;
};

/** Turns what you signed into jobs for the pit. */
export const agree = (promises: Promise_[]): DaySetup['jobs'] =>
  promises
    .filter((p) => p.taken)
    .map((p, i) => ({
      client: p.client,
      kind: MISSIONS[p.client].kind,
      pays: pays(p.client, p.visit.day, i),
      costs: COSTS,
    }));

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
    c.news.push({ title: p.visit[what], mine: true, face: p.client });
    if (was < 2 && r.bond >= 2) c.news.push({ title: befriended(p.client), mine: true, face: p.client });
    if (was > WORST && r.bond <= WORST) c.news.push({ title: crossed(p.client), mine: true, face: p.client });
  }
  c.history.push({
    day: c.day,
    chips: d.hand,
    kept: d.jobs.filter((j) => j.status === 'kept').length,
    broken: d.jobs.filter((j) => j.status === 'broken').length,
  });
  if (d.task?.status === 'kept') {
    c.powers[d.task.who] = shift(c.powers[d.task.who], 1);
    c.news.push({ title: POWERS[d.task.who].done, mine: true, face: d.task.who });
  }
  for (const s of STANDS) if ((c.deals[s.id]?.until ?? 99) <= c.day) delete c.deals[s.id];
  c.evening = true;
  c.rung = false;
  c.atOffice = false;
  c.with = null;
  c.last = null;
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
  c.news.push({ title: BOARDED[name], mine: true, face: name.toLowerCase() });
  return true;
}
/** On the last night a name can be crossed out, and another written in. */
export function rename(c: Campaign, from: Name, to: Name): boolean {
  const i = c.tickets.indexOf(from);
  if (i < 0 || !isLastDay(c) || hasTicket(c, to)) return false;
  c.tickets[i] = to;
  return true;
}

/* ---------- after hours ---------- */

const byOf = (s: Signed | null): Power | undefined => (s ? DEALS[s.deal].by : undefined);
/** Whose it is tomorrow, if nobody does anything about it. */
export const ownerOf = (c: Campaign, id: StandId): Owner =>
  byOf(dealOn(c, id, c.day + 1)) ?? STANDS.find((s) => s.id === id)!.home;
/** The stalls you have already stood in front of. Nobody talks to you about one you haven't. */
export const known = (c: Campaign): StandId[] =>
  STANDS.map((s) => s.id).filter((id) => DAYS.some((d, i) => i < c.day && d.board.includes(id)));
export interface Offer {
  id: StandId;
  deal: DealId;
}
/** What each of them would sign tonight: two different deals, at two different stalls. No two of them want the same pair. */
export function proposals(c: Campaign): Record<Power, Offer[]> {
  const where = stallsFor(c);
  return Object.fromEntries(
    ORDER.map((p) => {
      // They go round everything they've got, so you see all of it before you see any of it again.
      const all = dealsOf(p);
      const from = c.seed + c.evenings[p] * 2 - (c.with === p ? 2 : 0);
      return [p, where[p].map((id, i) => ({ id, deal: all[(from + i) % all.length] }))];
    }),
  ) as Record<Power, Offer[]>;
}
function stallsFor(c: Campaign): Record<Power, StandId[]> {
  // Every offer must be playable tomorrow.
  const tomorrow = DAYS[Math.min(DAYS.length, c.day + 1) - 1].board;
  const seen = known(c);
  const out = everyone(ORDER, () => [] as StandId[]);
  const taken = new Map<StandId, number>();
  for (let i = 0; i < ORDER.length; i++) {
    const p = ORDER[(i + c.day) % ORDER.length];
    const dice: HasRng = { rng: (c.seed * 13 + c.day * 101 + ORDER.indexOf(p) * 7) | 0 };
    const rank = (id: StandId) => {
      return (taken.get(id) ?? 0) * 8 + rnd(dice) * 3;
    };
    const best = seen
      .filter((id) => tomorrow.includes(id) && byOf(dealOn(c, id, c.day + 1)) !== p)
      .map((id) => [id, rank(id)] as const)
      .sort((a, b) => a[1] - b[1]);
    const pairs = Object.values(out).map((x) => x.slice().sort().join());
    const [first, ...rest] = best.map(([id]) => id);
    if (!first) continue;
    const second = rest.find((id) => !pairs.includes([first, id].sort().join())) ?? rest[0];
    out[p] = second ? [first, second] : [first];
    for (const id of out[p]) taken.set(id, (taken.get(id) ?? 0) + 1);
  }
  return out;
}
/** You've chosen who to see. Nobody else will be in. */
export function visitPower(c: Campaign, p: Power): void {
  c.with = p;
  c.evenings[p]++;
}
/** You heard them out, and left with nothing. */
export const leave = (c: Campaign): void => void (c.rung = true);
/** How many days they'll do it for, and whether the first comes without the catch. It depends on how they feel about you. */
export const termsFor = (c: Campaign, p: Power): { days: number; gift: boolean } => ({
  days: c.powers[p] >= FINE ? 2 : 1,
  gift: c.powers[p] === FOND,
});
/** Exactly what will be in tomorrow's paper if you say yes. Always true. */
export const frontPage = ({ id, deal }: Offer): Story => ({
  title: headline(deal, id),
  mine: true,
  face: DEALS[deal].by,
  stall: id,
});

/** You said yes. */
export function ring(c: Campaign, offer: Offer): Story {
  const { id, deal } = offer;
  const p = DEALS[deal].by;
  const { days, gift } = termsFor(c, p);
  const had = ownerOf(c, id);
  const hurt = had === p || had === 'pip' ? null : had;
  c.deals[id] = { deal, from: c.day + 1, until: c.day + days, gift };
  c.signed[p]++;
  // They'll only think better of you once you've done what they ring up about.
  if (hurt) c.powers[hurt] = shift(c.powers[hurt], -1);
  c.rung = true;
  c.last = { set: id, by: p, hurt };
  const story = frontPage(offer);
  c.news.push(story);
  return story;
}

/** While you sleep, whoever lost out does something about it, for a day. It's a deal like any other, so it isn't all bad. */
function overnight(c: Campaign): void {
  if (!c.last) return;
  const dice: HasRng = { rng: (c.seed * 17 + c.day * 613) | 0 };
  const tomorrow = DAYS[c.day].board;
  const { set, by, hurt } = c.last;
  const rival =
    hurt ??
    pick(
      dice,
      ORDER.filter((p) => p !== by),
    );
  const could = known(c).filter((id) => id !== set && tomorrow.includes(id) && !dealOn(c, id, c.day + 1));
  const id = pick(dice, could);
  if (!id || rnd(dice) > 0.8) return;
  const deal = pick(dice, dealsOf(rival));
  c.deals[id] = { deal, from: c.day + 1, until: c.day + 1, gift: false };
  c.news.push({ ...frontPage({ id, deal }), mine: false });
}

/** Moves on to tomorrow. Returns false if there isn't one. */
export function nextDay(c: Campaign): boolean {
  if (isLastDay(c)) return false;
  overnight(c);
  c.caller = c.last?.by ?? null;
  c.day++;
  c.evening = false;
  c.rung = false;
  c.atOffice = false;
  c.with = null;
  return true;
}

/** Whoever you've done the most business with. Nobody, if it's a tie, and Pip, if you never did any. */
export function whoRunsGrimble(c: Campaign): Owner | null {
  const sorted = ORDER.slice().sort((a, b) => c.signed[b] - c.signed[a]);
  if (!c.signed[sorted[0]]) return 'pip';
  return c.signed[sorted[0]] === c.signed[sorted[1]] ? null : sorted[0];
}
export const visitsToday = (c: Campaign): [ClientId, Visit][] =>
  script(c).clients.map((id) => [id, visitOn(id, c.day)!] as [ClientId, Visit]);
export { client };
