/**
 * What carries over from one day to the next: money, moods, laws, tickets, and whatever you agreed to last night.
 * Pure rules, plain JSON, no screens. The pit's rules (sim/) know nothing about this. This knows about them.
 */
import { RULES, STANDS, TUNING, type Owner, type Power, type StandId } from '../sim/content';
import { pick, rnd, type HasRng } from '../sim/rng';
import type { Day, DaySetup, Job, Plan } from '../sim/types';
import { CLIENTS, client, visitOn, type ClientId, type Outcome, type Visit } from './clients';
import { DAYS, type DayScript } from './days';
import { ON_SALE, TICKETS, buyIn, chipWorth } from './money';
import { CROSS, FINE, FOND, FURIOUS, shift, type Mood } from './mood';
import { ORDER, PAINTED, POWERS, type Far } from './powers';

export const SAVE_VERSION = 5;
export const NAMES = ['You', 'Mags', 'Oswin'] as const;
export type Name = (typeof NAMES)[number];

export interface Law {
  by: Owner;
  /** How many goes it takes to overturn. */
  hold: number;
  /** Comes down again after this day. */
  until: number | null;
}
/** Something that happened, for the overnight news. */
export interface Story {
  title: string;
  /** You did this. */
  mine: boolean;
  /** Whose picture goes with it: a face, or one of the five who can own a stall. */
  face?: string;
  /** Which stall it changed, and for whom. */
  law?: { id: StandId; by: Owner; rule: string };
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
  /** Who you're spending tonight with. Once it's settled there's no going back. */
  with: Power | null;
  /** How many evenings you've spent with each of them. */
  evenings: Record<Power, number>;
  /** Pounds. */
  bank: number;
  clients: Record<ClientId, { mood: Mood; last: Outcome | null }>;
  powers: Record<Power, Mood>;
  laws: Partial<Record<StandId, Law>>;
  tickets: Name[];
  parade: boolean;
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
  bank: buyIn(1),
  clients: everyone(
    CLIENTS.map((c) => c.id),
    () => ({ mood: FINE as Mood, last: null }),
  ),
  powers: everyone(ORDER, () => FINE as Mood),
  laws: {},
  with: null,
  evenings: everyone(ORDER, () => 0),
  tickets: [],
  parade: false,
  last: null,
  news: [],
  history: [],
});

/** Brings an old save up to date. Returns null only if it isn't a save at all. Older games had other rules, so only the day and the money survive. */
export function upgrade(saved: unknown): Campaign | null {
  const c = saved as Campaign | null;
  if (!c || typeof c.day !== 'number' || typeof c.bank !== 'number') return null;
  if (c.version === SAVE_VERSION) return c;
  // Version 4 only lacked the evenings.
  if (c.version === 4) return { ...newCampaign(c.seed), ...c, version: SAVE_VERSION, news: [] };
  return { ...newCampaign(c.seed ?? 1), day: c.day, bank: c.bank };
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
/** People who are Cross with you still want the job done. They just won't tell you anything. */
export const helps = (c: Campaign, id: ClientId): boolean => c.clients[id].mood >= FINE;
/** In chips. People who are Fond of you pay one more. */
export const pays = (c: Campaign, id: ClientId, v: Visit): number => v.job.pays + (c.clients[id].mood === FOND ? 1 : 0);
export const COSTS = 1;
/**
 * Do these two get in each other's way? 'never' means only one can be kept. 'careful' means both can, but not at once.
 * Only ever used to warn you, never to stop you.
 */
export function clash(a: Visit, b: Visit): 'never' | 'careful' | null {
  type J = Visit['job'];
  const against = (j: J, k: J) =>
    j.kind === 'avoid' &&
    k.kind !== 'avoid' &&
    k.kind !== 'finish' &&
    (!j.target || j.target === k.target) &&
    (!j.dir || k.dir === j.dir);
  if (against(a.job, b.job) || against(b.job, a.job)) return 'never';
  const same = a.job.target && a.job.target === b.job.target;
  return same && (a.job.kind !== b.job.kind || (a.job.dir && b.job.dir && a.job.dir !== b.job.dir)) ? 'careful' : null;
}

/** Turns what you signed into jobs and plans for the pit. */
export function agree(c: Campaign, promises: Promise_[]): { jobs: Job[]; plans: Plan[] } {
  const taken = promises.filter((p) => p.taken);
  return {
    jobs: taken.map((p) => ({
      ...p.visit.job,
      client: p.client,
      pays: pays(c, p.client, p.visit),
      costs: COSTS,
      status: 'open',
      have: 0,
    })),
    plans: taken.filter((p) => helps(c, p.client)).map((p) => ({ ...p.visit.info.plan, tag: p.client })),
  };
}

/** Who is coming for you today: anybody Furious, and anybody who was already Cross and has just been refused. */
export function grudges(c: Campaign, promises: Promise_[]): { who: ClientId; furious: boolean }[] {
  if (c.day < 3) return [];
  const list = CLIENTS.filter(({ id }) => c.clients[id].mood === FURIOUS).map(({ id }) => ({ who: id, furious: true }));
  for (const p of promises)
    if (!p.taken && c.clients[p.client].mood === CROSS) list.push({ who: p.client, furious: false });
  return list.slice(0, 2);
}

/** The day's setup, with last night and this morning added. `most` is how many stalls the screen has room for. */
export function setupFor(c: Campaign, promises: Promise_[] = [], most = 99): DaySetup {
  const s = script(c);
  const board = s.board.slice(0, most);
  const { jobs, plans } = agree(c, promises);
  const laws: DaySetup['laws'] = {};
  for (const id of board) if (c.laws[id]) laws[id] = c.laws[id]!.by;
  return {
    ...s.setup,
    board,
    chips: TUNING.chips,
    laws,
    jobs,
    plans: [...s.setup.plans, ...plans],
    sabotage: grudges(c, promises),
    parade: c.parade ? 12 : 0,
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

/** Pays for the chips, sells back whatever is left, and settles up with everybody. Call once, when the day is done. */
export function bankDay(c: Campaign, d: Day, promises: Promise_[]): void {
  const before = c.bank;
  c.bank = Math.max(0, c.bank - buyIn(c.day)) + d.hand * chipWorth(c.day);
  // Anybody who came for you today has got it out of their system.
  for (const g of d.setup.sabotage) if (g.furious) c.clients[g.who].mood = CROSS;
  c.news = [{ title: takings(c.bank - before), mine: true, face: 'mags' }];
  for (const p of promises) {
    const j = d.jobs.find((x) => x.client === p.client);
    const what: Outcome = !p.taken ? 'refused' : j?.status === 'kept' ? 'kept' : 'broken';
    const r = c.clients[p.client];
    r.last = what;
    r.mood = shift(r.mood, what === 'kept' ? 1 : what === 'refused' ? -1 : -2);
    const title = what === 'refused' ? client(p.client).snubbed[c.day % 2] : p.visit[what];
    c.news.push({ title, mine: true, face: p.client });
  }
  c.history.push({
    day: c.day,
    chips: d.hand,
    kept: d.jobs.filter((j) => j.status === 'kept').length,
    broken: d.jobs.filter((j) => j.status === 'broken').length,
  });
  c.parade = false;
  for (const s of STANDS) if (c.laws[s.id]?.until === c.day) delete c.laws[s.id];
  c.evening = true;
  c.rung = false;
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

export const ownerOf = (c: Campaign, id: StandId): Owner => c.laws[id]?.by ?? STANDS.find((s) => s.id === id)!.home;
/** The stalls you have already stood in front of. Nobody talks to you about one you haven't. */
export const known = (c: Campaign): StandId[] =>
  STANDS.map((s) => s.id).filter((id) => DAYS.some((d, i) => i < c.day && d.board.includes(id)));
/** The two stalls each power has its eye on tonight. No two of them want the same pair. */
export function proposals(c: Campaign): Record<Power, StandId[]> {
  // The first three tomorrow are the ones you're sure to see.
  const tomorrow = DAYS[Math.min(DAYS.length, c.day + 1) - 1].board;
  const seen = known(c);
  const out = everyone(ORDER, () => [] as StandId[]);
  const taken = new Map<StandId, number>();
  for (let i = 0; i < ORDER.length; i++) {
    const p = ORDER[(i + c.day) % ORDER.length];
    const dice: HasRng = { rng: (c.seed * 13 + c.day * 101 + ORDER.indexOf(p) * 7) | 0 };
    const rank = (id: StandId) => {
      const at = tomorrow.indexOf(id);
      return (at < 0 ? 10 : at < 3 ? 0 : 2) + (taken.get(id) ?? 0) * 8 + rnd(dice) * 3;
    };
    const best = seen
      .filter((id) => c.laws[id]?.by !== p)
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
/** How far they'll go for you. It depends on how you've treated them. */
export const farFor = (c: Campaign, p: Power): Far =>
  c.powers[p] === FOND ? 'parade' : c.powers[p] === FINE ? 'law' : 'notice';
/** Exactly what will be in tomorrow's paper if you say yes. Always true. */
export const frontPage = (p: Power, id: StandId): Story => ({
  title: POWERS[p].laws[id],
  mine: true,
  face: p,
  law: { id, by: p, rule: RULES[id][p] },
});

function nail(c: Campaign, id: StandId, by: Owner, hold: number, until: number | null): boolean {
  const old = c.laws[id];
  if (old && old.hold > 1) {
    old.hold--;
    return false;
  }
  c.laws[id] = { by, hold, until };
  return true;
}
/** Somebody else's law is nailed on too well for this to do more than loosen it. */
export const nailedOn = (c: Campaign, id: StandId): boolean => (c.laws[id]?.hold ?? 1) > 1;

/** You said yes. */
export function ring(c: Campaign, p: Power, id: StandId): Story {
  const far = farFor(c, p);
  const hurt = ownerOf(c, id);
  const done = nail(c, id, p, far === 'parade' ? 2 : 1, far === 'notice' ? c.day + 1 : null);
  c.powers[p] = shift(c.powers[p], 1);
  if (hurt !== p && hurt !== 'pip') c.powers[hurt] = shift(c.powers[hurt], -1);
  c.parade = far === 'parade';
  c.rung = true;
  c.last = { set: id, by: p, hurt: hurt === p || hurt === 'pip' ? null : hurt };
  const story: Story = done ? frontPage(p, id) : { title: 'Law loosened. Once more will do it', mine: true, face: p };
  c.news.push(story);
  return story;
}

/** While you sleep, whoever lost out does something about it. Then Pip goes for a walk with a brush. */
function overnight(c: Campaign): void {
  const dice: HasRng = { rng: (c.seed * 17 + c.day * 613) | 0 };
  const tomorrow = DAYS[c.day].board;
  const { set, by, hurt } = c.last ?? { set: undefined, by: undefined, hurt: null };
  const rival = hurt ?? pick(dice, by ? ORDER.filter((p) => p !== by) : ORDER);
  if (rnd(dice) < (c.parade ? 1 : 0.78)) {
    const could = known(c).filter((id) => id !== set && c.laws[id]?.by !== rival);
    const seen = could.filter((id) => tomorrow.includes(id));
    const yours = seen.filter((id) => by && c.laws[id]?.by === by);
    const id = pick(dice, yours.length && rnd(dice) < 0.5 ? yours : seen.length ? seen : could);
    if (id && nail(c, id, rival, 1, null)) c.news.push({ ...frontPage(rival, id), mine: false });
  }
  const nth = [4, 7, 9].indexOf(c.day);
  if (nth >= 0) {
    const could = tomorrow.filter((id) => id !== 'lemon' && id !== set && c.laws[id]?.by !== 'pip' && !nailedOn(c, id));
    const id = could.length ? pick(dice, could) : undefined;
    if (id) {
      nail(c, id, 'pip', 1, null);
      c.news.push({ title: PAINTED[nth], mine: false, face: 'pip', law: { id, by: 'pip', rule: RULES[id].pip } });
    }
  }
}

/** Moves on to tomorrow. Returns false if there isn't one. */
export function nextDay(c: Campaign): boolean {
  if (isLastDay(c)) return false;
  overnight(c);
  c.day++;
  c.evening = false;
  c.rung = false;
  c.with = null;
  return true;
}

/** Who holds the most stalls. Nobody, if it's a tie. */
export function whoRunsGrimble(c: Campaign): Owner | null {
  const count = new Map<Owner, number>();
  for (const s of STANDS) count.set(ownerOf(c, s.id), (count.get(ownerOf(c, s.id)) ?? 0) + 1);
  const sorted = [...count].sort((a, b) => b[1] - a[1]);
  return sorted[1] && sorted[0][1] === sorted[1][1] ? null : sorted[0][0];
}
export const visitsToday = (c: Campaign): [ClientId, Visit][] =>
  script(c).clients.map((id) => [id, visitOn(id, c.day)!] as [ClientId, Visit]);
export { client };
