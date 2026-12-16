/**
 * What carries over from one day to the next: money, moods, laws, tickets, and whatever you did last night.
 * Pure rules, plain JSON, no screens. The pit's rules (sim/) know nothing about this. This knows about them.
 */
import { RULES, STANDS, TUNING, type Owner, type Power, type StandId } from '../sim/content';
import { pick, rnd, type HasRng } from '../sim/rng';
import type { Day, DaySetup, Job, Plan } from '../sim/types';
import { CLIENTS, client, visitOn, type ClientId, type PaperItem, type Visit } from './clients';
import { DAYS, type DayScript } from './days';
import { CROSS, FINE, FOND, FURIOUS, shift, type Mood } from './mood';
import { OFFICE, ORDER, PAINTED, POWERS, type Far } from './powers';

export const SAVE_VERSION = 3;
/** You never come back to an empty desk: Mags pawns something. In chips. */
export const PAWN = 3;
/** Share of the pay that arrives when you sign. You can trade with it. */
const ADVANCE = 0.3;
const FORFEIT = 0.35;
export const NAMES = ['You', 'Mags', 'Oswin'] as const;
export type Name = (typeof NAMES)[number];

export type Outcome = 'kept' | 'broken' | 'refused';
export interface Law {
  by: Owner;
  /** How many goes it takes to overturn. */
  hold: number;
  /** A notice comes down again after this day. */
  until: number | null;
}
export interface Story extends PaperItem {
  /** Your thumbprint goes on this one. */
  mine: boolean;
  rule?: string;
}
export interface DayResult {
  day: number;
  profit: number;
  kept: number;
  broken: number;
  inconvenienced: number;
}
export interface Campaign {
  version: number;
  seed: number;
  /** 1 to 10. */
  day: number;
  /** The day is done and you are still in the office. */
  evening: boolean;
  /** You have rung somebody tonight. */
  rung: boolean;
  bank: number;
  clients: Record<ClientId, { mood: Mood; last: Outcome | null }>;
  powers: Record<Power, Mood>;
  laws: Partial<Record<StandId, Law>>;
  /** How many times you have rung each of them. */
  calls: Record<Power, number>;
  tickets: { name: Name; paid: number }[];
  /** Arthur's jobs you have finished. Each one puts the price of a ticket up. */
  forPip: number;
  /** Chips taken off tomorrow's desk by somebody who is cross. */
  bill: number;
  parade: boolean;
  /** The sea is this much bigger tomorrow, because of what you ruined. */
  swell: number;
  news: Story[];
  memory: Record<string, number>;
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
  bank: 1_000_000,
  clients: everyone(
    CLIENTS.map((c) => c.id),
    () => ({ mood: FINE as Mood, last: null }),
  ),
  powers: everyone(ORDER, () => FINE as Mood),
  laws: {},
  calls: everyone(ORDER, () => 0),
  tickets: [],
  forPip: 0,
  bill: 0,
  parade: false,
  swell: 0,
  news: [],
  memory: {},
  history: [],
});

/** Brings an old save up to date. Returns null only if it isn't a save at all. Older games had other rules, so only the day and the money survive. */
export function upgrade(saved: unknown): Campaign | null {
  const c = saved as Campaign | null;
  if (!c || typeof c.day !== 'number' || typeof c.bank !== 'number') return null;
  if (c.version === SAVE_VERSION) return c;
  return { ...newCampaign(c.seed ?? 1), day: c.day, bank: c.bank };
}

export const script = (c: Campaign): DayScript => DAYS[c.day - 1];
export const isLastDay = (c: Campaign): boolean => c.day >= DAYS.length;
export const daySeed = (c: Campaign): number => (c.seed + c.day * 7919) | 0;
export const remember = (c: Campaign, key: string, by = 1): void => void (c.memory[key] = (c.memory[key] ?? 0) + by);
export const chipOn = (day: number): number => DAYS[day - 1].desk / TUNING.chips;

/** The Exchange limits what you may put on the desk each day. The rest stays in the bank. */
export const deskCash = (c: Campaign): number => {
  const chip = chipOn(c.day);
  return Math.max(PAWN * chip, Math.min(c.bank, script(c).desk) - c.bill * chip);
};

/* ---------- the waiting room ---------- */

export interface Promise_ {
  client: ClientId;
  visit: Visit;
  /** They're making something happen for you. */
  helped: boolean;
  taken: boolean;
}
/** The line they open with. It depends on what you did, not on how polite you were. */
export function opener(c: Campaign | null, v: Visit, id: ClientId): string {
  const last = c?.clients[id].last;
  return last && v.after ? v.after[last] : '';
}
/** Something they've heard about somebody else. Only said when there is something to say. */
export function gossip(c: Campaign | null, id: ClientId): string {
  const g = client(id).gossip;
  const last = c?.clients[g.about].last;
  return last === 'kept' ? g.kept : last === 'broken' ? g.broken : '';
}
export interface Terms {
  reward: number;
  advance: number;
  forfeit: number;
}
/** People who are Cross with you still want the job done. They just won't lift a finger. */
export const helps = (c: Campaign | null, id: ClientId): boolean => !c || c.clients[id].mood >= FINE;
/** The money, in pounds. People who like you pay better. */
export function terms(c: Campaign | null, id: ClientId, v: Visit): Terms {
  const chip = c ? chipOn(c.day) : 1e5;
  const fond = c?.clients[id].mood === FOND ? 1.2 : 1;
  const full = v.job.pays * chip * fond;
  const round = (n: number) => Math.round(n / (chip / 10)) * (chip / 10);
  return {
    reward: round(full),
    advance: round(full * ADVANCE),
    forfeit: round(full * FORFEIT),
  };
}
/**
 * Do these two get in each other's way? 'never' means only one can be kept. 'careful' means both can, but not at once.
 * Only ever used to warn you, never to stop you.
 */
export function clash(a: Visit, b: Visit): 'never' | 'careful' | null {
  type J = Visit['job'];
  const either = (f: (j: J, k: J) => boolean) => f(a.job, b.job) || f(b.job, a.job);
  const ruins = (j: J, k: J) =>
    j.kind === 'ruin' && (k.kind === 'leave' || k.kind === 'avoid') && (!k.target || k.target === j.target);
  const uses = (j: J, k: J) => k.kind === 'avoid' && j.target === k.target && j.kind !== 'leave' && j.kind !== 'avoid';
  const only = (j: J, k: J) =>
    j.kind === 'only' && k.kind !== 'only' && k.target !== j.target && k.kind !== 'leave' && k.kind !== 'ruin';
  if (either(ruins) || either(uses) || either(only)) return 'never';
  const same = a.job.target && a.job.target === b.job.target && a.job.kind !== b.job.kind;
  return same && a.job.kind !== 'leave' && b.job.kind !== 'leave' ? 'careful' : null;
}

/** Turns what you signed in the waiting room into jobs, plans and money for the pit. */
export function agree(c: Campaign | null, promises: Promise_[]): { jobs: Job[]; plans: Plan[]; advance: number } {
  const jobs: Job[] = [];
  const plans: Plan[] = [];
  let advance = 0;
  for (const p of promises) {
    if (!p.taken) continue;
    const { job, help } = p.visit;
    const t = terms(c, p.client, p.visit);
    const dir = job.dir;
    jobs.push({
      client: p.client,
      kind: job.kind,
      target: job.target,
      dir,
      goal: job.goal ?? 0,
      secs: job.secs,
      title: job.title,
      ...t,
      status: 'open',
      have: 0,
    });
    advance += t.advance;
    if (p.helped) plans.push({ ...help.plan, tag: p.client });
  }
  return { jobs, plans, advance };
}

/** Who is coming for you today: anybody Furious, and anybody who was already Cross and has just been refused. */
export function grudges(c: Campaign, promises: Promise_[]): { who: ClientId; furious: boolean }[] {
  if (c.day < 3) return [];
  const list = CLIENTS.filter(({ id }) => c.clients[id].mood === FURIOUS).map(({ id }) => ({ who: id, furious: true }));
  for (const p of promises)
    if (!p.taken && c.clients[p.client].mood === CROSS) list.push({ who: p.client, furious: false });
  return list.slice(0, 2);
}

/** The day's setup, with last night and this morning added. */
export function setupFor(c: Campaign, promises: Promise_[] = []): DaySetup {
  const s = script(c);
  const { jobs, plans, advance } = agree(c, promises);
  const laws: DaySetup['laws'] = {};
  for (const id of s.board) if (c.laws[id]) laws[id] = c.laws[id]!.by;
  return {
    ...s.setup,
    board: s.board,
    cash: deskCash(c) + advance,
    chip: chipOn(c.day),
    laws,
    jobs,
    plans: [...s.setup.plans, ...plans],
    sabotage: grudges(c, promises),
    parade: c.parade ? 20 : 0,
    tide: s.setup.tide + c.swell,
  };
}

/* ---------- the end of the day ---------- */

/** Banks the day and settles up with everybody. Call once, when the day is done. */
export function bankDay(c: Campaign, d: Day, promises: Promise_[]): void {
  const start = deskCash(c);
  const profit = d.cash - start;
  c.bank = Math.max(0, Math.max(c.bank, PAWN * chipOn(c.day)) + profit);
  // Anybody who came for you today has got it out of their system.
  for (const g of d.setup.sabotage) if (g.furious) c.clients[g.who].mood = CROSS;
  c.news = [];
  for (const p of promises) {
    const j = d.jobs.find((x) => x.client === p.client);
    const what: Outcome = !p.taken ? 'refused' : j?.status === 'kept' ? 'kept' : 'broken';
    const r = c.clients[p.client];
    r.last = what;
    r.mood = shift(r.mood, what === 'kept' ? 1 : what === 'refused' ? -1 : -2);
    c.news.push({ ...p.visit.paper[what], mine: true });
    if (p.client === 'pip' && what === 'kept') c.forPip++;
  }
  // Whoever owns the stall you ruined gets a phone call about it, and so does somebody in your office.
  for (const id of d.ruined) {
    const by = ownerOf(c, id);
    if (by !== 'pip') c.powers[by] = shift(c.powers[by], -1);
  }
  c.history.push({
    day: c.day,
    profit,
    inconvenienced: d.inconvenienced,
    kept: d.jobs.filter((j) => j.status === 'kept').length,
    broken: d.jobs.filter((j) => j.status === 'broken').length,
  });
  remember(c, 'ruins', d.ruins);
  remember(c, 'inconvenienced', d.inconvenienced);
  remember(c, 'shortedHarbour', d.shorted.harbour ?? 0);
  c.swell = Math.min(0.05, d.ruins * 0.012);
  c.parade = false;
  c.bill = 0;
  for (const s of STANDS) if (c.laws[s.id]?.until === c.day) delete c.laws[s.id];
  c.evening = true;
  c.rung = false;
}

/* ---------- tickets ---------- */

export const PIP_RISE = 0.1;
/** What the next ticket costs tonight, or null if they aren't on sale. The second costs half as much again, and the third twice. */
export function ticketPrice(c: Campaign): number | null {
  const base = OFFICE[c.day - 1].price;
  if (base === null || c.tickets.length >= 3) return null;
  return Math.round((base * [1, 1.5, 2][c.tickets.length] * (1 + PIP_RISE * c.forPip)) / 1e4) * 1e4;
}
export const hasTicket = (c: Campaign, n: Name): boolean => c.tickets.some((t) => t.name === n);
export function buyTicket(c: Campaign, name: Name): boolean {
  const price = ticketPrice(c);
  if (price === null || price > c.bank || hasTicket(c, name)) return false;
  c.bank -= price;
  c.tickets.push({ name, paid: price });
  return true;
}
/** Arthur buys them back, at half what you paid. He doesn't say anything. He just looks at the name. */
export function sellTicket(c: Campaign, name: Name): boolean {
  const t = c.tickets.find((x) => x.name === name);
  if (!t) return false;
  c.tickets = c.tickets.filter((x) => x !== t);
  c.bank += t.paid / 2;
  return true;
}
/** On the last night a name can be crossed out, and another written in. */
export function rename(c: Campaign, from: Name, to: Name): boolean {
  const t = c.tickets.find((x) => x.name === from);
  if (!t || !isLastDay(c) || hasTicket(c, to)) return false;
  t.name = to;
  return true;
}
/** How many chips you would start tomorrow with, if you stopped now. */
export function chipsTomorrow(c: Campaign): number {
  if (isLastDay(c)) return 0;
  return Math.max(PAWN, Math.min(TUNING.chips, Math.floor(c.bank / chipOn(c.day + 1) + 1e-6)) - c.bill);
}

/* ---------- after hours ---------- */

export const ownerOf = (c: Campaign, id: StandId): Owner => c.laws[id]?.by ?? STANDS.find((s) => s.id === id)!.home;
/** The stalls you have already stood in front of. Nobody talks to you about one you haven't. */
export const known = (c: Campaign): StandId[] =>
  STANDS.map((s) => s.id).filter((id) => DAYS.some((d, i) => i < c.day && d.board.includes(id)));
/** What each power wants to change tonight. One stall each, and never the same one twice. Tomorrow's stalls come first. */
export function proposals(c: Campaign): Partial<Record<Power, StandId>> {
  const tomorrow = DAYS[Math.min(DAYS.length, c.day + 1) - 1].board;
  const seen = known(c);
  const out: Partial<Record<Power, StandId>> = {};
  // Whoever speaks first changes from night to night, so nobody always gets the pick.
  for (let i = 0; i < ORDER.length; i++) {
    const p = ORDER[(i + c.day) % ORDER.length];
    const dice: HasRng = { rng: (c.seed * 13 + c.day * 101 + ORDER.indexOf(p) * 7) | 0 };
    const rank = (id: StandId) =>
      (tomorrow.includes(id) ? 0 : 10) + (Object.values(out).includes(id) ? 100 : 0) + rnd(dice);
    const best = seen
      .filter((id) => c.laws[id]?.by !== p)
      .map((id) => [id, rank(id)] as const)
      .sort((a, b) => a[1] - b[1])[0];
    if (best) out[p] = best[0];
  }
  return out;
}
/** How far they'll go for you. It depends on how you've treated them, and not on how nicely you ask. */
export const farFor = (c: Campaign, p: Power): Far =>
  c.powers[p] === FOND ? 'parade' : c.powers[p] === FINE ? 'law' : 'notice';
/** What will be on the front page if you stop talking now. Always true. */
export function frontPage(p: Power, id: StandId, far: Far): Story {
  const l = POWERS[p].laws[id];
  const after = {
    notice: ' Tomorrow only.',
    law: '',
    parade: ' Nothing starts for the first twenty seconds tomorrow.',
  }[far];
  return { title: l.title, text: l.text, rule: RULES[id][p] + after, mine: true };
}
function nail(c: Campaign, id: StandId, by: Owner, hold: number, until: number | null): boolean {
  const old = c.laws[id];
  if (old && old.hold > 1) {
    old.hold--;
    return false;
  }
  c.laws[id] = { by, hold, until };
  return true;
}

/** You rang somebody, and said yes. Returns the story that will run, so the screen can show exactly that. */
export function ring(c: Campaign, p: Power, id: StandId): Story {
  const far = farFor(c, p);
  const hurt = ownerOf(c, id);
  const done = nail(c, id, p, far === 'parade' ? 2 : 1, far === 'notice' ? c.day + 1 : null);
  if (c.powers[p] <= CROSS) c.bill++;
  c.powers[p] = shift(c.powers[p], 1);
  if (hurt !== p && hurt !== 'pip') c.powers[hurt] = shift(c.powers[hurt], -1);
  c.parade = far === 'parade';
  c.calls[p]++;
  c.rung = true;
  c.memory.hurt = hurt === p ? -1 : hurt === 'pip' ? 4 : ORDER.indexOf(hurt);
  c.memory.set = STANDS.findIndex((s) => s.id === id);
  c.memory.byYou = ORDER.indexOf(p);
  const story = frontPage(p, id, far);
  if (!done) {
    story.title = `${story.title}. Nearly`;
    story.rule = 'Somebody else’s law is nailed on too well. It’s loose now. Once more will do it.';
  }
  c.news.unshift(story);
  return story;
}

/** While you sleep, whoever lost out does something about it. Then Pip goes for a walk with a brush. */
function overnight(c: Campaign): void {
  const dice: HasRng = { rng: (c.seed * 17 + c.day * 613) | 0 };
  const tomorrow = DAYS[c.day].board;
  const mine = c.rung ? STANDS[c.memory.set]?.id : undefined;
  const you = c.rung ? ORDER[c.memory.byYou] : undefined;
  const rivals = ORDER.filter((p) => p !== you);
  const rival = c.rung && c.memory.hurt >= 0 && c.memory.hurt < 4 ? ORDER[c.memory.hurt] : pick(dice, rivals);
  if (rnd(dice) < (c.parade ? 1 : 0.78)) {
    const could = known(c).filter((id) => id !== mine && c.laws[id]?.by !== rival);
    const seen = could.filter((id) => tomorrow.includes(id));
    const yours = seen.filter((id) => you && c.laws[id]?.by === you);
    const id = pick(dice, yours.length && rnd(dice) < 0.5 ? yours : seen.length ? seen : could);
    if (id && nail(c, id, rival, 1, null))
      c.news.splice(c.rung ? 1 : 0, 0, { ...POWERS[rival].laws[id], rule: RULES[id][rival], mine: false });
  }
  const nth = [4, 7, 9].indexOf(c.day);
  if (nth >= 0) {
    const could = tomorrow.filter(
      (id) => id !== 'lemon' && id !== mine && c.laws[id]?.by !== 'pip' && (c.laws[id]?.hold ?? 1) < 2,
    );
    const id = could.length ? pick(dice, could) : undefined;
    if (id) {
      nail(c, id, 'pip', 1, null);
      const def = STANDS.find((s) => s.id === id)!;
      c.news.splice(1, 0, { ...PAINTED[nth], rule: `${def.short}: ${RULES[id].pip}`, mine: false });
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
