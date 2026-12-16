/**
 * The rules of one trading day. No drawing, no sound, no clock, no Math.random.
 *
 *   createDay(seed, setup)  makes a day
 *   apply(day, command)     everything a player can do
 *   step(day)               moves the pit on by one TICK
 *
 * Both push to day.events, which the screen reads and empties. The state is plain JSON.
 *
 * How the pit works: people run to a stand, and its price runs with them. The longer a run lasts the faster it goes and
 * the likelier it is to end, badly. So: follow the crowd in, and get out before they do.
 */
import {
  BULLETINS,
  COVER,
  MAX_ADS,
  GOOSE_SHOOS,
  INCIDENTS,
  STANDS,
  TUNING,
  stand,
  type IncidentKind,
  type StandId,
} from './content';
import { chanceAtLeast, without } from './odds';
import { pick, rnd, shuffle } from './rng';

export const TICK = 0.1;

export type Side = 'flood' | 'hold';
export type Phase = 'morning' | 'market' | 'lastcall' | 'lever' | 'done';
export type Ending = 'won' | 'lost' | 'took' | 'home';
export type Dir = 1 | -1;
/** calm → gathering → bubble → dazed, or calm → leaving → panic → dazed. */
export type Mood = 'calm' | 'gathering' | 'bubble' | 'leaving' | 'panic' | 'dazed';

export interface Stand {
  mood: Mood;
  since: number;
  /** Price when the run began. A burst lands relative to this. */
  from: number;
  /** Seconds of a run that cannot end. Only the tutorial uses this, and the risk shown is nought while it lasts. */
  safe: number;
  /** When a ruined stand collapses. */
  doom: number | null;
  price: number;
  chart: number[];
}
export interface Position {
  stake: number;
  units: number;
  entry: number;
  dir: Dir;
}
export interface Wave {
  id: StandId;
  dir: Dir;
  at: number;
  headline?: string;
  safe?: number;
  tag?: string;
}
export interface Incident {
  kind: IncidentKind;
  at: number;
  stage: 'waiting' | 'warning' | 'on' | 'over';
  until: number;
  stand?: StandId;
  shoos?: number;
}
export interface Ad {
  n: number;
  stand: StandId;
  cover: boolean;
  at: number;
}

export type JobKind = 'below' | 'above' | 'cashIn' | 'avoid' | 'inBurst' | 'lose';
export interface Job {
  client: string;
  kind: JobKind;
  target?: StandId;
  goal: number;
  reward: number;
  forfeit: number;
  title: string;
  status: 'open' | 'kept' | 'broken';
}

export type DayEvent =
  | { type: 'rush'; id: StandId; dir: Dir; headline: string; from?: StandId; tag?: string }
  | { type: 'run'; id: StandId; dir: Dir }
  | { type: 'burst'; id: StandId; dir: Dir; change: number }
  | { type: 'opened'; id: StandId; dir: Dir; stake: number; added: boolean }
  | { type: 'closed'; id: StandId; gain: number; times: number; wiped: boolean }
  | { type: 'ruin'; id: StandId }
  | { type: 'warning' | 'incident' | 'incidentOver'; incident: Incident }
  | { type: 'ad'; ad: Ad }
  | { type: 'covered'; pays: number }
  | { type: 'job'; job: Job }
  | { type: 'bell' };

/** Everything that can differ from one day to the next. The story hands one of these in, so a new day is data and not code. */
export interface DaySetup {
  seconds: number;
  /** Money allowed on the desk this morning. */
  cash: number;
  seatPrice: number;
  /** Stands that can turn up. The harbour always does. */
  pool: StandId[];
  boardSize: number;
  /** Runs that happen at set times. Clients and factions use these, and so does the tutorial. */
  waves: Wave[];
  /** false means only the listed waves happen. */
  wild: boolean;
  incidents: IncidentKind[];
  ruins: number;
  /** Stands that must be here today, because somebody asked. */
  invited: StandId[];
  /** Prices that open somewhere other than 100. */
  opens: Partial<Record<StandId, number>>;
  /** How many metres the sea must climb to flood. Lower is more dangerous. */
  need: number[];
  jobs: Job[];
  /** Mags's cousin has seen the last bulletin. */
  tip: boolean;
}

/** A full day with everything switched on. */
export const STANDARD_DAY: DaySetup = {
  seconds: 110,
  cash: 1_000_000,
  seatPrice: 2_000_000,
  pool: STANDS.map((t) => t.id),
  boardSize: 4,
  waves: [],
  wild: true,
  invited: [],
  incidents: ['ads', 'explosion', 'goose', 'blackout', 'stare'],
  ruins: 2,
  opens: {},
  need: [6, 7],
  jobs: [],
  tip: false,
};

export interface Day {
  setup: DaySetup;
  rng: number;
  phase: Phase;
  t: number;
  cash: number;
  seatPrice: number;
  board: StandId[];
  stands: Record<string, Stand>;
  pos: Record<string, Position>;
  waves: Wave[];
  quietUntil: number;
  lastRun: StandId | null;
  incidents: Incident[];
  ads: Ad[];
  adCount: number;
  nextAd: number;
  cover: number;
  jobs: Job[];
  ruins: number;
  shorted: Record<string, number>;
  touched: StandId[];
  best: number;
  worst: number;
  /** People put out by all this, for the bill at the end. */
  inconvenienced: number;
  wealth: number[];
  /** Metres still needed to flood, the three hidden bulletins, and how many have been shown. */
  need: number;
  draw: number[];
  shown: number;
  side: Side | null;
  stake: number;
  pays: number;
  startChance: number;
  flooded: boolean;
  ending: Ending | null;
  events: DayEvent[];
}

export type Command =
  | { type: 'ring' }
  | { type: 'buy' | 'short'; id: StandId; bet?: number }
  | { type: 'close' | 'ruin' | 'shoo'; id: StandId }
  | { type: 'closeAd' | 'takeCover'; n: number }
  | { type: 'pull' }
  | { type: 'side'; side: Side }
  | { type: 'reveal' | 'cashOut' | 'goHome' };

const deckValues = BULLETINS.map((b) => b[0]);
const between = (d: Day, [a, b]: readonly [number, number]): number => a + rnd(d) * (b - a);

/* ---------- setting up ---------- */

export function createDay(seed: number, setup: DaySetup = STANDARD_DAY): Day {
  const d: Day = {
    setup,
    rng: seed | 0,
    phase: 'morning',
    t: 0,
    cash: setup.cash,
    seatPrice: setup.seatPrice,
    board: [],
    stands: {},
    pos: {},
    waves: setup.waves.map((w) => ({ ...w })),
    quietUntil: 5,
    lastRun: null,
    incidents: [],
    ads: [],
    adCount: 0,
    nextAd: Infinity,
    cover: 0,
    jobs: setup.jobs.map((j) => ({ ...j })),
    ruins: 0,
    shorted: {},
    touched: [],
    best: 0,
    worst: 0,
    inconvenienced: 0,
    wealth: [setup.cash],
    need: 0,
    draw: [],
    shown: 0,
    side: null,
    stake: 0,
    pays: 0,
    startChance: 0,
    flooded: false,
    ending: null,
    events: [],
  };
  // The harbour is always there, because the story is about it. So is anything a client has asked about.
  const wanted = new Set<StandId>([
    'harbour',
    ...setup.jobs.flatMap((j) => j.target ?? []),
    ...setup.waves.map((w) => w.id),
    ...setup.invited,
  ]);
  const rest = shuffle(
    d,
    STANDS.filter((s) => !wanted.has(s.id) && setup.pool.includes(s.id)).map((s) => s.id),
  );
  const here = new Set([...wanted, ...rest].slice(0, Math.max(setup.boardSize, wanted.size)));
  d.board = STANDS.filter((s) => here.has(s.id)).map((s) => s.id);
  for (const id of d.board) {
    let p = setup.opens[id] ?? 100;
    const chart: number[] = [];
    for (let i = 0; i < 40; i++) chart.push((p *= 1 + (rnd(d) - 0.5) * 0.008));
    d.stands[id] = { mood: 'calm', since: 0, from: p, safe: 0, doom: null, price: p, chart };
  }
  planIncidents(d);
  d.need = pick(d, setup.need);
  d.draw = shuffle(
    d,
    deckValues.map((_, i) => i),
  ).slice(0, 3);
  return d;
}

function planIncidents(d: Day): void {
  const kinds = shuffle(
    d,
    d.setup.incidents.filter((k) => k !== 'ads'),
  ).slice(0, 3);
  const room = d.setup.seconds - 30;
  kinds.forEach((kind, i) => {
    const at = 22 + ((i + 0.25 + rnd(d) * 0.5) * room) / Math.max(1, kinds.length);
    d.incidents.push({ kind, at, stage: 'waiting', until: 0 });
  });
  // The adverts turn up before the explosion, if there is one. They know something.
  if (d.setup.incidents.includes('ads')) {
    const bang = d.incidents.find((i) => i.kind === 'explosion');
    const at = bang ? Math.max(12, bang.at - 12 - rnd(d) * 12) : 18 + rnd(d) * (room - 10);
    d.incidents.push({ kind: 'ads', at, stage: 'waiting', until: 0 });
  }
  d.incidents.sort((a, b) => a.at - b.at);
}

/* ---------- questions the screen and the bots can ask ---------- */

export const running = (s: Stand): Dir | 0 => (s.mood === 'bubble' ? 1 : s.mood === 'panic' ? -1 : 0);
/** Chance that a run ends within the next second. Shown to the player, so it must be exactly what step() uses. */
export function risk(d: Day, id: StandId): number {
  const s = d.stands[id];
  if (!running(s)) return 0;
  const age = d.t - s.since;
  if (age < s.safe || on(d, 'stare')) return 0;
  return Math.min(0.75, (TUNING.risk + TUNING.nerves * (age - s.safe)) * stand(id).risk);
}
export const on = (d: Day, kind: IncidentKind): Incident | undefined =>
  d.incidents.find((i) => i.kind === kind && i.stage === 'on');
export const gooseOn = (d: Day, id: StandId): boolean => on(d, 'goose')?.stand === id;
/** Can you trade here right now? */
export const open = (d: Day, id: StandId): boolean => d.phase === 'market' && !on(d, 'explosion') && !gooseOn(d, id);

export const value = (d: Day, id: StandId): number => {
  const p = d.pos[id];
  return p ? Math.max(0, p.stake + p.dir * p.units * (d.stands[id].price - p.entry)) : 0;
};
export const gain = (d: Day, id: StandId): number => (d.pos[id] ? value(d, id) - d.pos[id].stake : 0);
export const worth = (d: Day): number => d.cash + d.board.reduce((s, id) => s + value(d, id), 0);

export const bulletin = (d: Day, i: number) => BULLETINS[d.draw[i]];
export const metresLeft = (d: Day): number =>
  d.need - d.draw.slice(0, d.shown).reduce((s, b) => s + BULLETINS[b][0], 0);

/** Chance of a flood from what everyone can see, or, if Mags told you the last bulletin, from what you know. */
export function floodChance(d: Day, withTip = false): number {
  let deck = deckValues.slice();
  for (let i = 0; i < d.shown; i++) deck = without(deck, bulletin(d, i)[0]);
  if (!withTip || !d.setup.tip || d.shown === 3) return chanceAtLeast(metresLeft(d), deck, 3 - d.shown);
  const tip = bulletin(d, 2)[0];
  return chanceAtLeast(metresLeft(d) - tip, without(deck, tip), 2 - d.shown);
}
export const winChance = (d: Day, withTip = false): number =>
  d.side === 'hold' ? 1 - floodChance(d, withTip) : floodChance(d, withTip);
export const cashOutValue = (d: Day): number => ((d.stake * winChance(d)) / d.startChance) * TUNING.cashOutShare;
export const willFlood = (d: Day): boolean => d.draw.reduce((s, b) => s + BULLETINS[b][0], 0) >= d.need;

/* ---------- what the player can do ---------- */

/** Returns false and changes nothing if the move isn't allowed right now. */
export function apply(d: Day, c: Command): boolean {
  switch (c.type) {
    case 'ring':
      if (d.phase !== 'morning') return false;
      d.phase = 'market';
      return true;
    case 'buy':
      return trade(d, c.id, 1, c.bet ?? 1);
    case 'short':
      return trade(d, c.id, -1, c.bet ?? 1);
    case 'close':
      if (!open(d, c.id) || !d.pos[c.id]) return false;
      close(d, c.id);
      return true;
    case 'ruin':
      return ruin(d, c.id);
    case 'shoo': {
      const g = on(d, 'goose');
      if (d.phase !== 'market' || !g || g.stand !== c.id) return false;
      if (--g.shoos! <= 0) g.until = d.t;
      return true;
    }
    case 'closeAd': {
      const before = d.ads.length;
      d.ads = d.ads.filter((a) => a.n !== c.n);
      return d.ads.length < before;
    }
    case 'takeCover': {
      const ad = d.ads.find((a) => a.n === c.n);
      if (!ad?.cover || d.phase !== 'market' || d.cash < COVER.cost || on(d, 'explosion')) return false;
      d.cash -= COVER.cost;
      d.cover = d.t + COVER.seconds;
      d.ads = d.ads.filter((a) => a !== ad);
      return true;
    }
    case 'pull':
      if (d.phase !== 'lastcall' || d.cash <= 0) return false;
      d.phase = 'lever';
      d.stake = d.cash;
      return true;
    case 'side':
      if (d.phase !== 'lever' || d.side) return false;
      d.side = c.side;
      d.startChance = winChance(d);
      d.pays = d.stake / d.startChance;
      return true;
    case 'reveal': {
      if (d.phase !== 'lever' || !d.side || d.shown >= 3) return false;
      d.shown++;
      const p = winChance(d);
      if (p === 0 || p === 1 || d.shown === 3) {
        d.shown = 3;
        d.cash = winChance(d) === 1 ? d.pays : 0;
        finish(d, d.cash > 0 ? 'won' : 'lost');
      }
      return true;
    }
    case 'cashOut':
      if (d.phase !== 'lever' || !d.side || d.shown < 1) return false;
      d.cash = cashOutValue(d);
      finish(d, 'took');
      return true;
    case 'goHome':
      if (d.phase !== 'lastcall') return false;
      finish(d, 'home');
      return true;
  }
}

function finish(d: Day, ending: Ending): void {
  d.ending = ending;
  d.flooded = willFlood(d);
  if (d.flooded) d.inconvenienced += 4000 + Math.floor(rnd(d) * 900);
  d.phase = 'done';
  d.wealth.push(d.cash);
}

function trade(d: Day, id: StandId, dir: Dir, bet: number): boolean {
  if (!d.board.includes(id) || !open(d, id) || (dir < 0 && !stand(id).canShort)) return false;
  const p = d.pos[id];
  if (p && p.dir !== dir) return false;
  const stake = Math.min(d.cash, worth(d) * (TUNING.bets[bet] ?? TUNING.bets[1]));
  if (stake < 1000) return false;
  const price = d.stands[id].price;
  const units = (stake * TUNING.leverage) / price;
  d.cash -= stake;
  // Piling on blends the new bet with the old one.
  d.pos[id] = p
    ? {
        stake: p.stake + stake,
        units: p.units + units,
        entry: (p.entry * p.units + price * units) / (p.units + units),
        dir,
      }
    : { stake, units, entry: price, dir };
  if (dir < 0) d.shorted[id] = (d.shorted[id] ?? 0) + 1;
  if (!d.touched.includes(id)) d.touched.push(id);
  d.events.push({ type: 'opened', id, dir, stake, added: Boolean(p) });
  return true;
}

function close(d: Day, id: StandId): void {
  const v = value(d, id);
  const { stake } = d.pos[id];
  const g = v - stake;
  d.cash += v;
  delete d.pos[id];
  d.best = Math.max(d.best, g);
  d.worst = Math.min(d.worst, g);
  d.events.push({ type: 'closed', id, gain: g, times: v / stake, wiped: v <= 0 });
  for (const j of openJobs(d)) {
    if (j.kind === 'cashIn' && j.target === id && g >= j.goal) keep(d, j);
    if (j.kind === 'lose' && -g >= j.goal) keep(d, j);
  }
}

function ruin(d: Day, id: StandId): boolean {
  if (
    d.phase !== 'market' ||
    d.ruins >= d.setup.ruins ||
    !d.board.includes(id) ||
    d.t > d.setup.seconds - 6 ||
    on(d, 'explosion')
  )
    return false;
  d.ruins++;
  d.need--; // it heard you: the sea is a metre higher tonight
  d.inconvenienced += 300 + Math.floor(rnd(d) * 200);
  d.events.push({ type: 'ruin', id });
  const s = d.stands[id];
  if (s.mood === 'bubble' || s.mood === 'gathering') s.doom = d.t + 2;
  else if (s.mood !== 'panic') rush(d, id, -1, stand(id).ruin);
  for (const b of d.board)
    if (stand(b).rushOnRuin && b !== id && calm(d.stands[b])) rush(d, b, 1, pick(d, stand(b).up), id);
  return true;
}

/* ---------- jobs ---------- */

const openJobs = (d: Day) => d.jobs.filter((j) => j.status === 'open');
function keep(d: Day, j: Job): void {
  j.status = 'kept';
  d.cash += j.reward;
  d.events.push({ type: 'job', job: j });
}
function breakJob(d: Day, j: Job): void {
  j.status = 'broken';
  d.cash = Math.max(0, d.cash - j.forfeit);
  d.events.push({ type: 'job', job: j });
}

function closingBell(d: Day): void {
  for (const id of d.board) if (d.pos[id]) close(d, id);
  for (const j of openJobs(d)) {
    const price = j.target ? d.stands[j.target].price : 0;
    const ok =
      (j.kind === 'below' && price < j.goal) ||
      (j.kind === 'above' && price >= j.goal) ||
      (j.kind === 'avoid' && !d.touched.includes(j.target!));
    if (ok) keep(d, j);
    else breakJob(d, j);
  }
  d.ads = [];
  d.phase = 'lastcall';
  d.wealth.push(d.cash);
  d.events.push({ type: 'bell' });
}

/* ---------- the pit ---------- */

const calm = (s: Stand): boolean => s.mood === 'calm' || s.mood === 'dazed';

/** People start running. The price follows them in a moment. */
function rush(d: Day, id: StandId, dir: Dir, headline?: string, from?: StandId, wave?: Wave): void {
  const s = d.stands[id];
  Object.assign(s, {
    mood: dir > 0 ? 'gathering' : 'leaving',
    since: d.t,
    from: s.price,
    safe: wave?.safe ?? 0,
    doom: null,
  });
  d.lastRun = id;
  d.events.push({
    type: 'rush',
    id,
    dir,
    headline: headline ?? pick(d, stand(id)[dir > 0 ? 'up' : 'down']),
    from,
    tag: wave?.tag,
  });
}

function endRun(d: Day, id: StandId): void {
  const s = d.stands[id];
  const dir = (running(s) || 1) as Dir;
  const before = s.price;
  s.price = s.from * between(d, dir > 0 ? TUNING.burstTo : TUNING.rescueTo);
  Object.assign(s, { mood: 'dazed', since: d.t, doom: null });
  d.inconvenienced += dir > 0 ? 80 + Math.floor(rnd(d) * 140) : 10;
  d.events.push({ type: 'burst', id, dir, change: s.price / before - 1 });
  for (const j of openJobs(d))
    if (j.kind === 'inBurst' && j.target === id && dir > 0 && d.pos[id]?.dir === 1) keep(d, j);
  if (d.pos[id] && value(d, id) <= 0) close(d, id);

  const part = d.t / d.setup.seconds;
  d.quietUntil = d.t + (part < 0.35 ? 4.5 + rnd(d) * 3 : part < 0.75 ? 2.5 + rnd(d) * 3 : 0.8 + rnd(d) * 1.2);
  // Burned people don't go home. They run to the next stand.
  const free = d.board.filter((b) => b !== id && d.stands[b].mood === 'calm');
  if (d.setup.wild && dir > 0 && free.length && d.t < d.setup.seconds - 8 && rnd(d) < TUNING.chain)
    rush(d, pick(d, free), 1, undefined, id);
}

/** Quiet, build, frenzy, quiet again. Later in the day more can happen at once. */
function direct(d: Day): void {
  for (const w of d.waves) {
    if (d.t < w.at || !calm(d.stands[w.id])) continue;
    d.waves = d.waves.filter((x) => x !== w);
    rush(d, w.id, w.dir, w.headline, undefined, w);
  }
  if (!d.setup.wild || d.t < d.quietUntil || d.t > d.setup.seconds - 7) return;
  const part = d.t / d.setup.seconds;
  const most = Math.min(d.board.length - 1, part < 0.35 ? 1 : part < 0.75 ? 2 : 3);
  if (d.board.filter((id) => !calm(d.stands[id])).length >= most) return;
  const free = d.board.filter((id) => d.stands[id].mood === 'calm' && id !== d.lastRun);
  if (!free.length) return;
  const id = pick(d, free);
  const { price } = d.stands[id];
  const up = stand(id).neverFalls || rnd(d) < (price > 150 ? 0.3 : price < 65 ? 0.8 : 0.58);
  rush(d, id, up ? 1 : -1);
  d.quietUntil = d.t + (part < 0.75 ? 4 + rnd(d) * 4 : 1.5 + rnd(d) * 2);
}

function incidents(d: Day): void {
  for (const i of d.incidents) {
    const { warn, lasts } = INCIDENTS[i.kind];
    if (i.stage === 'waiting' && d.t >= i.at) {
      if (i.kind === 'goose') i.stand = pick(d, d.board);
      i.stage = 'warning';
      d.events.push({ type: 'warning', incident: i });
    } else if (i.stage === 'warning' && d.t >= i.at + warn) {
      i.stage = 'on';
      i.until = d.t + lasts;
      if (i.kind === 'goose') i.shoos = GOOSE_SHOOS;
      if (i.kind === 'explosion') {
        d.inconvenienced += 60;
        d.ads = [];
        if (d.cover >= d.t) {
          d.cash += COVER.pays;
          d.cover = 0;
          d.events.push({ type: 'covered', pays: COVER.pays });
        }
      }
      if (i.kind === 'ads') {
        d.nextAd = d.t;
        i.stage = 'over';
      }
      d.events.push({ type: 'incident', incident: i });
    } else if (i.stage === 'on' && d.t >= i.until) {
      i.stage = 'over';
      if (i.kind === 'stare')
        for (const id of d.board) {
          // It looks away, and everybody changes their mind.
          const s = d.stands[id];
          if (running(s) && !(s.mood === 'bubble' && stand(id).neverFalls))
            Object.assign(s, { mood: s.mood === 'bubble' ? 'panic' : 'bubble', since: d.t, from: s.price });
        }
      d.events.push({ type: 'incidentOver', incident: i });
    }
  }
  // Ignored adverts breed, but never cover more than half the stands.
  if (d.t >= d.nextAd && !on(d, 'explosion')) {
    const free = d.board.filter((id) => !d.ads.some((a) => a.stand === id));
    if (free.length && d.ads.length < MAX_ADS && d.adCount < 6) {
      const ad: Ad = { n: ++d.adCount, stand: pick(d, free), cover: d.adCount === 2, at: d.t };
      d.ads.push(ad);
      d.events.push({ type: 'ad', ad });
      d.nextAd = d.t + (d.adCount < 3 ? 0.8 : 5);
    } else d.nextAd = d.adCount < 6 ? d.t + 3 : Infinity;
  }
}

function move(d: Day, id: StandId): void {
  const s = d.stands[id];
  const def = stand(id);
  const age = d.t - s.since;
  const dir = running(s);
  let drift = (rnd(d) - 0.5) * 0.007;
  if (on(d, 'stare')) drift *= 0.1;
  else if (s.mood === 'calm') drift += (100 / s.price - 1) * 0.0015;
  else if (s.mood === 'gathering') drift += 0.0022 * def.swing;
  else if (s.mood === 'leaving') drift -= 0.0022 * def.swing;
  else if (dir)
    drift += dir * (TUNING.pace + TUNING.quicken * Math.min(age, 14)) * def.swing * TICK + (rnd(d) - 0.5) * 0.012;
  s.price = Math.min(5000, Math.max(3, s.price * (1 + drift)));

  if ((s.mood === 'gathering' || s.mood === 'leaving') && age >= TUNING.gather) {
    s.mood = s.mood === 'gathering' ? 'bubble' : 'panic';
    s.since = d.t;
    d.events.push({ type: 'run', id, dir: running(s) as Dir });
  } else if (dir && rnd(d) < 1 - (1 - risk(d, id)) ** TICK) endRun(d, id);
  else if (s.mood === 'dazed' && age > 2.2) s.mood = 'calm';
  if (s.doom !== null && d.t >= s.doom && running(s)) endRun(d, id);

  s.chart.push(s.price);
  if (s.chart.length > 110) s.chart.shift();
  if (d.pos[id] && value(d, id) <= 0) close(d, id);
}

export function step(d: Day): void {
  if (d.phase !== 'market') return;
  d.t = Math.round((d.t + TICK) * 10) / 10;
  incidents(d);
  direct(d);
  for (const id of d.board) move(d, id);
  d.wealth.push(worth(d));
  if (d.t >= d.setup.seconds) closingBell(d);
}
