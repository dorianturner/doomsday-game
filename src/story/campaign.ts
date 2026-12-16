/**
 * What carries over from one day to the next: money, favours, clients, and whatever you did last night.
 * Pure rules, plain JSON, no screens. The pit's rules (sim/) know nothing about this. This knows about them.
 */
import { STANDS } from '../sim/content';
import type { Day, DaySetup, Job, Wave } from '../sim/day';
import { client, type Answer, type ClientId, type Pitch } from './clients';
import { DAYS, type DayScript } from './days';
import { TALKS, type Faction, type PaperItem, type Reply, type Tomorrow } from './factions';

export const SAVE_VERSION = 2;
/** You never come back to an empty desk: Mags pawns something. Keeps a bad day from ending the story. */
export const PAWN = 300_000;
/** Taken from a client you are lying to, as a share of the desk. */
export const ADVANCE = 0.15;
/** Losing a job you promised costs this share of the fee. */
export const FORFEIT = 0.25;
const COLLUDE_SHARE = 0.6;

export interface DayResult {
  day: number;
  ending: string;
  profit: number;
  ruins: number;
  flooded: boolean;
  kept: number;
  broken: number;
  inconvenienced: number;
}
export interface ClientRecord {
  visits: number;
  last: 'kept' | 'broken' | null;
}

export interface Campaign {
  version: number;
  seed: number;
  /** 1 to 10. */
  day: number;
  /** The day is done and you are still in the office. */
  evening: boolean;
  bank: number;
  favour: Record<Faction, number>;
  clients: Partial<Record<ClientId, ClientRecord>>;
  /** What last night's talks do to today. */
  tonight: Tomorrow[];
  /** Conversations already had, oldest first. */
  heard: string[];
  /** Things you caused, waiting to be printed. */
  news: PaperItem[];
  memory: Record<string, number>;
  history: DayResult[];
}

export const newCampaign = (seed: number): Campaign => ({
  version: SAVE_VERSION,
  seed,
  day: 1,
  evening: false,
  bank: 1_000_000,
  favour: { council: 0, church: 0, machine: 0, deep: 0 },
  clients: {},
  tonight: [],
  heard: [],
  news: [],
  memory: {},
  history: [],
});

/** Brings an old save up to date. Returns null only if it isn't a save at all. */
export function upgrade(saved: unknown): Campaign | null {
  const c = saved as Campaign | null;
  if (!c || typeof c.day !== 'number' || typeof c.bank !== 'number') return null;
  if (c.version === SAVE_VERSION) return c;
  return { ...newCampaign(c.seed ?? 1), day: c.day, bank: c.bank, memory: c.memory ?? {} };
}

export const script = (c: Campaign): DayScript => DAYS[c.day - 1];
export const isLastDay = (c: Campaign): boolean => c.day >= DAYS.length;
export const daySeed = (c: Campaign): number => (c.seed + c.day * 7919) | 0;
export const remember = (c: Campaign, key: string, by = 1): void => void (c.memory[key] = (c.memory[key] ?? 0) + by);

/** The exchange limits what you may put on the desk each day. The rest stays in the bank, so one bad lever pull costs a day and not the story. */
export const deskCash = (c: Campaign): number => Math.min(Math.max(c.bank, PAWN), script(c).setup.cash);

/* ---------- the waiting room ---------- */

export interface Promise_ {
  client: ClientId;
  answer: Answer;
  pitch: Pitch;
  fee: number;
}

export function pitchFor(c: Campaign | null, id: ClientId): Pitch {
  const r = c?.clients[id];
  return client(id).visits[!r?.last ? 'first' : r.last];
}

/** Turns what you said in the waiting room into jobs, moves and money for the pit. */
export function agree(promises: Promise_[], cash: number): { jobs: Job[]; waves: Wave[]; advance: number } {
  const jobs: Job[] = [];
  const waves: Wave[] = [];
  let advance = 0;
  for (const p of promises) {
    if (p.answer === 'no') continue;
    const { job, collude } = p.pitch;
    const full = Math.round((cash * job.reward * p.fee) / 1000) * 1000;
    const money = job.kind === 'cashIn' || job.kind === 'lose';
    const lying = p.answer === 'lie';
    jobs.push({
      client: p.client,
      kind: job.kind,
      target: job.target,
      title: job.title,
      goal: money ? Math.round((job.goal * cash) / 1000) * 1000 : job.goal,
      reward: lying ? 0 : p.answer === 'collude' ? Math.round((full * COLLUDE_SHARE) / 1000) * 1000 : full,
      forfeit: lying ? 0 : Math.round((full * FORFEIT) / 1000) * 1000,
      status: 'open',
    });
    if (lying) advance += Math.round((cash * ADVANCE) / 1000) * 1000;
    if (p.answer === 'collude' && collude) waves.push({ ...collude.wave, tag: p.client });
  }
  return { jobs, waves, advance };
}

/** The day's setup, with last night and this morning added. */
export function setupFor(c: Campaign, promises: Promise_[] = []): DaySetup {
  const base = script(c).setup;
  const cash = deskCash(c);
  const { jobs, waves, advance } = agree(promises, cash);
  const incidents = new Set(base.incidents);
  for (const t of c.tonight) {
    if (t.adds) incidents.add(t.adds);
    if (t.stops) incidents.delete(t.stops);
  }
  const targets = new Set(['harbour', ...jobs.flatMap((j) => j.target ?? [])]);
  const extra = c.tonight.flatMap((t) => t.wave ?? []);
  // Last night's plans get a stand on the board if there is room for one.
  for (const w of extra) if (targets.size < 4) targets.add(w.id);
  const opens: DaySetup['opens'] = { ...base.opens };
  for (const t of c.tonight)
    if (t.opens && (targets.has(t.opens.id) || targets.size < 4)) {
      targets.add(t.opens.id);
      opens[t.opens.id] = t.opens.price;
    }
  const wall = c.tonight.reduce((s, t) => s + (t.wall ?? 0), 0);
  return {
    ...base,
    cash: cash + advance,
    jobs,
    opens,
    incidents: [...incidents],
    seatPrice: Math.round((base.seatPrice * c.tonight.reduce((s, t) => s * (t.seat ?? 1), 1)) / 10_000) * 10_000,
    waves: [...base.waves, ...waves, ...extra.filter((w) => targets.has(w.id))],
    invited: STANDS.filter((s) => targets.has(s.id)).map((s) => s.id),
    ruins: base.ruins + c.tonight.reduce((s, t) => s + (t.ruins ?? 0), 0),
    need: base.need.map((n) => Math.max(3, Math.min(10, n + wall))),
    tip: c.tonight.some((t) => t.tip),
  };
}

/* ---------- the end of the day ---------- */

/** Banks the day and settles up with clients. Call once, when the day is done. */
export function bankDay(c: Campaign, d: Day): void {
  const start = deskCash(c);
  const profit = d.cash - start;
  c.bank = Math.max(0, Math.max(c.bank, PAWN) + profit);
  c.news = [];
  for (const j of d.jobs) {
    const id = j.client as ClientId;
    const pitch = pitchFor(c, id);
    const kept = j.status === 'kept';
    c.news.push(kept ? pitch.kept : pitch.broken);
    c.clients[id] = { visits: (c.clients[id]?.visits ?? 0) + 1, last: kept ? 'kept' : 'broken' };
  }
  if (d.flooded)
    c.news.push(
      d.side === 'flood'
        ? {
            title: 'Sea gets over wall. One man cheers',
            text: 'Grimble is under four metres of water. Residents have described it as ‘wet’ and ‘still our address’.',
          }
        : { title: 'Sea gets over wall', text: 'The council has thanked it for coming.' },
    );
  c.history.push({
    day: c.day,
    ending: d.ending ?? 'home',
    profit,
    ruins: d.ruins,
    flooded: d.flooded,
    inconvenienced: d.inconvenienced,
    kept: d.jobs.filter((j) => j.status === 'kept').length,
    broken: d.jobs.filter((j) => j.status === 'broken').length,
  });
  remember(c, 'ruins', d.ruins);
  remember(c, 'inconvenienced', d.inconvenienced);
  remember(c, 'shortedHarbour', d.shorted.harbour ?? 0);
  if (d.flooded) remember(c, 'floods');
  c.tonight = [];
  c.evening = true;
}

/** One answer in an evening conversation. */
export function say(c: Campaign, talk: string, r: Reply): void {
  for (const [f, by] of Object.entries(r.favour ?? {}) as [Faction, number][])
    c.favour[f] = Math.max(-4, Math.min(4, c.favour[f] + by));
  if (r.cash) c.bank = Math.max(0, c.bank + r.cash);
  if (r.tomorrow) {
    c.tonight.push(r.tomorrow);
    if (r.tomorrow.paper) c.news.push(r.tomorrow.paper);
  }
  if (r.remember) remember(c, r.remember);
  if (!r.to) c.heard.push(talk);
}
export const isTalk = (id: string): boolean => TALKS.some((t) => t.id === id);

export const seatsAffordable = (c: Campaign, seatPrice: number): number =>
  Math.min(3, Math.floor(c.bank / seatPrice + 1e-6));

/** Moves on to tomorrow. Returns false if there isn't one. */
export function nextDay(c: Campaign): boolean {
  if (isLastDay(c)) return false;
  c.day++;
  c.evening = false;
  return true;
}
