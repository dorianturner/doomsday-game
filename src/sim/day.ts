/**
 * The rules of one trading day. No drawing, no sound, no clock, no Math.random.
 *
 *   createDay(seed, setup)  makes a day
 *   apply(day, command)     everything a player can do
 *   step(day)               moves the pit on by one TICK
 *
 * Both push to day.events, which the screen reads and empties. The state is plain JSON.
 *
 * How the pit works: three mobs of people run between the stalls. Where they go, a round begins. Each stall gives itself
 * away in its own manner (stalls.ts). When a round ends, everybody at that stall is paid out at the price it ended on.
 */
import { SABOTAGE, STANDS, TUNING, type StandId } from './content';
import { pick, rnd, shuffle } from './rng';
import { TICK, begin, dark, gatherFor, live, nextTide, stepHarbour, tell, type Hands } from './stalls';
import type { Command, Day, DaySetup, Dir, Job, Plan, Sabotage, Stand, Why } from './types';

export { TICK, ruleFor, tell, water } from './stalls';
export type * from './types';

/** A full day with everything switched on. */
export const STANDARD_DAY: DaySetup = {
  seconds: 110,
  cash: 1_000_000,
  chip: 100_000,
  board: ['harbour', 'candle', 'lemon', 'lifeboat'],
  laws: {},
  plans: [],
  wild: true,
  parade: 0,
  ruins: 2,
  jobs: [],
  sabotage: [],
  keith: true,
  tide: 0.12,
  sink: 0,
  props: ['sign', 'sums', 'bucket', 'watch', 'suit', 'brush'],
  safe: 0,
};

/* ---------- setting up ---------- */

export function createDay(seed: number, setup: DaySetup = STANDARD_DAY): Day {
  const d: Day = {
    setup,
    rng: seed | 0,
    kr: { rng: (seed * 31 + 7) | 0 },
    phase: 'morning',
    t: 0,
    cash: setup.cash,
    board: STANDS.filter((s) => setup.board.includes(s.id)).map((s) => s.id),
    stands: {},
    pos: {},
    shove: {},
    plans: setup.plans.map((p) => ({ ...p })),
    quietUntil: 0,
    rests: [],
    resting: false,
    lastRun: null,
    sabotage: [],
    darkUntil: 0,
    stareUntil: 0,
    keith: null,
    jobs: setup.jobs.map((j) => ({ ...j })),
    ruins: 0,
    ruined: [],
    bursts: 0,
    shorted: {},
    bought: {},
    net: {},
    best: null,
    tin: false,
    inconvenienced: 0,
    wealth: [setup.cash],
    events: [],
  };
  for (const id of d.board) {
    const price = 97 + rnd(d) * 6;
    d.stands[id] = {
      id,
      phase: id === 'harbour' ? 'live' : 'calm',
      since: 0,
      price,
      from: price,
      chart: [price],
      mobs: 0,
      doom: null,
      shut: 0,
      shutBy: null,
      glide: null,
      n: {},
      s: {},
      rounds: 0,
    };
  }
  const h = d.stands.harbour;
  if (h) {
    h.n = { dir: rnd(d) < 0.5 ? 1 : -1, fails: 32 + rnd(d) * 50 };
    if (!setup.wild) h.n.dir = -1; // the first tide of the tutorial goes out
  }
  d.quietUntil = Math.max(setup.parade, 3 + rnd(d) * 6);
  // Two stretches when nothing new can begin. Nobody is told when they are.
  if (setup.wild && setup.seconds >= 80)
    for (const at of [0.33, 0.64]) {
      const a = setup.seconds * (at + rnd(d) * 0.06);
      d.rests.push([a, a + 9 + rnd(d) * 3]);
    }
  planSabotage(d);
  return d;
}

const inRest = (d: Day, t: number): boolean => d.rests.some(([a, b]) => t >= a && t < b);

function planSabotage(d: Day): void {
  const { seconds } = d.setup;
  shuffle(d, d.setup.sabotage)
    .slice(0, 2)
    .forEach(({ who, furious }, i) => {
      const warn = furious ? SABOTAGE.warnFurious : SABOTAGE.warn;
      let at = 0;
      for (let n = 0; n < 200; n++) {
        at = furious ? seconds - 14 - rnd(d) * 12 : seconds * (0.28 + i * 0.22 + rnd(d) * 0.16);
        if (
          !inRest(d, at) &&
          !inRest(d, at + 1) &&
          !inRest(d, at - warn) &&
          d.sabotage.every((s) => Math.abs(s.at - at) > 18)
        )
          break;
      }
      d.sabotage.push({ who, furious, at, warn, stage: 'waiting', until: 0, target: null });
    });
}

/* ---------- questions the screen and the bots can ask ---------- */

export const value = (d: Day, id: StandId): number => {
  const p = d.pos[id];
  return p ? Math.max(0, p.stake + p.dir * p.units * (d.stands[id].price - p.entry)) : 0;
};
/**
 * What you'd really pay, or get, for this many chips right now. Plus is buying, minus is selling. The more at once, the
 * worse the price, so ones are cheap, fives are quick, and everything you own is a mistake.
 */
export function priceFor(d: Day, id: StandId, n: number): number {
  const by = TUNING.shove * ((d.shove[id] ?? 0) + n / 2);
  return d.stands[id].price * (1 + Math.max(-0.4, Math.min(0.4, by)));
}
const shove = (d: Day, id: StandId, n: number): void => void (d.shove[id] = (d.shove[id] ?? 0) + n);
/** How many chips go back over the counter. Never fewer than you put down, or buying and selling on the spot would pay. */
const bulk = (d: Day, id: StandId): number => Math.max(d.pos[id].stake, value(d, id)) / d.setup.chip;
/** What cashing out would put on your desk this instant, after shoving. `value` is what it's worth if you don't have to. */
export function takeHome(d: Day, id: StandId, share = 1): number {
  const p = d.pos[id];
  if (!p) return 0;
  const at = priceFor(d, id, -p.dir * bulk(d, id) * share);
  // A hair off for the trouble, so going in and straight out is never free.
  return Math.max(0, p.stake + p.dir * p.units * (at * (1 - p.dir * 0.001) - p.entry)) * share;
}
export const gain = (d: Day, id: StandId): number => (d.pos[id] ? value(d, id) - d.pos[id].stake : 0);
export const worth = (d: Day): number => d.cash + d.board.reduce((s, id) => s + value(d, id), 0);
export const chipsOf = (d: Day, pounds: number): number => pounds / d.setup.chip;
export const isDark = (d: Day): boolean => d.t < d.darkUntil;
export const staring = (d: Day): boolean => d.t < d.stareUntil;
/** Can you trade here right now? */
export const open = (d: Day, id: StandId): boolean => d.phase === 'market' && d.stands[id].shut <= d.t;
/** Can you see this price? */
export const hidden = (d: Day, id: StandId): boolean =>
  isDark(d) || (id === 'lemon' && d.setup.laws.lemon === 'church' && !d.pos.lemon);
/** What you would be left holding, in pounds, if this stall went against you this instant. */
export function ifItGoes(d: Day, id: StandId): number {
  const p = d.pos[id];
  if (!p) return 0;
  const at = tell(d, id).bad[p.dir > 0 ? 'buy' : 'short'];
  return Math.min(0, Math.max(0, p.stake + p.dir * p.units * (at - p.entry)) - value(d, id));
}
/** Is this one of Pip's? Lemonade is. So is anything with his name painted on it. */
export const pips = (d: Day, id: StandId): boolean => id === 'lemon' || d.setup.laws[id] === 'pip';

/* ---------- what the player can do ---------- */

/** Returns false and changes nothing if the move isn't allowed right now. */
export function apply(d: Day, c: Command): boolean {
  switch (c.type) {
    case 'ring':
      if (d.phase !== 'morning') return false;
      d.phase = 'market';
      return true;
    case 'chips':
      return chips(d, c.id, c.n);
    case 'close':
      if (!d.board.includes(c.id) || !open(d, c.id) || !d.pos[c.id]) return false;
      cashOut(d, c.id, 1, 'you');
      return true;
    case 'ruin':
      return ruin(d, c.id);
    case 'feed': {
      const s = d.stands[c.id];
      if (d.phase !== 'market' || !s || s.shutBy !== 'man' || s.shut <= d.t || d.cash < d.setup.chip) return false;
      d.cash -= d.setup.chip;
      s.shut = d.t;
      s.shutBy = null;
      return true;
    }
  }
}

function chips(d: Day, id: StandId, n: number): boolean {
  if (!n || !d.board.includes(id) || !open(d, id)) return false;
  const p = d.pos[id];
  const dir = (n > 0 ? 1 : -1) as Dir;
  if (p && p.dir !== dir) {
    // Taking chips back. It stops at nothing, so going past it takes a second, deliberate press.
    cashOut(d, id, Math.min(1, (Math.abs(n) * d.setup.chip) / Math.max(1, value(d, id))), 'you');
    return true;
  }
  const stake = Math.min(d.cash, Math.abs(n) * d.setup.chip);
  if (stake < d.setup.chip * 0.2) return false;
  const many = (dir * stake) / d.setup.chip;
  const price = priceFor(d, id, many);
  const units = (stake * TUNING.leverage) / price;
  shove(d, id, many);
  d.cash -= stake;
  d.pos[id] = p
    ? {
        stake: p.stake + stake,
        units: p.units + units,
        entry: (p.entry * p.units + price * units) / (p.units + units),
        dir,
      }
    : { stake, units, entry: price, dir };
  const tally = dir < 0 ? d.shorted : d.bought;
  tally[id] = (tally[id] ?? 0) + 1;
  d.events.push({ type: 'opened', id, dir, chips: stake / d.setup.chip, added: Boolean(p) });
  for (const j of openJobs(d)) {
    if (j.kind === 'avoid' && j.target === id && (!j.dir || j.dir === dir)) breakJob(d, j);
    if (j.kind === 'only' && !pips(d, id)) breakJob(d, j);
  }
  return true;
}

/** Takes back some or all of a pile. Everything that closes a trade comes through here. */
function cashOut(d: Day, id: StandId, share: number, why: Why): void {
  const p = d.pos[id];
  const whole = share > 0.995;
  const f = whole ? 1 : share;
  // Only you shove. When a round ends, everybody is paid at the same price.
  const v = why === 'you' ? takeHome(d, id, f) : value(d, id) * f;
  if (why === 'you') shove(d, id, -p.dir * bulk(d, id) * f);
  const stake = p.stake * f;
  let g = v - stake;
  // Pip's cut, from stalls with his name painted on.
  if (g > 0 && d.setup.laws[id] === 'pip' && id !== 'lemon') g *= 0.9;
  d.cash += stake + g;
  if (whole) delete d.pos[id];
  else Object.assign(p, { stake: p.stake - stake, units: p.units * (1 - f) });
  d.net[id] = (d.net[id] ?? 0) + g;
  if (g > 0 && g > (d.best?.gain ?? 0)) d.best = { id, gain: g, dir: p.dir };
  d.events.push({ type: 'closed', id, dir: p.dir, gain: g, chips: (stake + g) / d.setup.chip, why, part: !whole });
  const s = d.stands[id];
  const chip = d.setup.chip;
  for (const j of openJobs(d)) {
    if ((j.target && j.target !== id) || (j.dir && j.dir !== p.dir)) continue;
    const yes =
      (j.kind === 'profit' && g >= j.goal * chip) ||
      (j.kind === 'lose' && -g >= j.goal * chip) ||
      (j.kind === 'sellAt' && why === 'you' && p.dir > 0 && s.price >= j.goal && stake >= chip * 0.9) ||
      (j.kind === 'room' &&
        why === 'you' &&
        p.dir > 0 &&
        s.phase === 'live' &&
        s.n.cap - s.n.aboard <= j.goal &&
        stake >= chip * 0.9) ||
      (j.kind === 'hold' && why === 'burst' && p.dir > 0 && stake >= j.goal * chip * 0.95);
    if (yes) keep(d, j);
  }
}

function ruin(d: Day, id: StandId): boolean {
  const s = d.stands[id];
  if (d.phase !== 'market' || d.ruins >= d.setup.ruins || !s || d.t > d.setup.seconds - 4 || s.doom !== null)
    return false;
  d.ruins++;
  d.ruined.push(id);
  d.inconvenienced += 300 + Math.floor(rnd(d) * 200);
  d.events.push({ type: 'ruin', id });
  s.doom = d.t + 1.6;
  for (const j of openJobs(d)) {
    if (j.kind === 'ruin' && j.target === id) keep(d, j);
    if (j.kind === 'leave' && (!j.target || j.target === id) && d.t < (j.secs || Infinity)) breakJob(d, j);
    if (j.kind === 'avoid' && !j.dir && j.target === id) breakJob(d, j);
  }
  // Whenever something is ruined, people think of boats.
  const b = d.stands.lifeboat;
  if (b && id !== 'lifeboat' && b.phase === 'calm' && b.shut <= d.t) start(d, b, { n: { heavy: 1 } });
  return true;
}

/* ---------- jobs ---------- */

const openJobs = (d: Day): Job[] => d.jobs.filter((j) => j.status === 'open');
function keep(d: Day, j: Job): void {
  j.status = 'kept';
  d.cash += j.reward - j.advance;
  d.events.push({ type: 'job', job: j });
}
function breakJob(d: Day, j: Job): void {
  j.status = 'broken';
  d.cash = Math.max(0, d.cash - j.advance - j.forfeit);
  d.events.push({ type: 'job', job: j });
}

function closingBell(d: Day): void {
  for (const id of d.board) if (d.pos[id]) cashOut(d, id, 1, 'bell');
  const traded = Object.keys(d.net).length > 0;
  for (const j of openJobs(d)) {
    const ok =
      j.kind === 'avoid' ||
      j.kind === 'leave' ||
      (j.kind === 'only' && traded) ||
      (j.kind === 'richer' && d.cash > d.setup.cash) ||
      (j.kind === 'bursts' && d.bursts >= j.goal);
    if (ok) keep(d, j);
    else breakJob(d, j);
  }
  d.phase = 'done';
  d.wealth.push(d.cash);
  d.events.push({ type: 'bell' });
}

/* ---------- the pit ---------- */

const quiet = (s: Stand): boolean => s.phase === 'calm';
const freeMobs = (d: Day): number => 3 - d.board.reduce((n, id) => n + d.stands[id].mobs, 0);

const hands: Hands = {
  settle(d, s, why) {
    d.events.push({ type: 'settle', id: s.id, why, change: s.price / s.from - 1 });
    if (why === 'burst') {
      d.bursts++;
      d.inconvenienced += 80 + Math.floor(rnd(d) * 140);
    }
    if (d.pos[s.id]) cashOut(d, s.id, 1, why);
    Object.assign(s, { phase: 'dazed', since: d.t, mobs: 0, doom: null, glide: null });
    s.n.again = 0;
    const part = d.t / d.setup.seconds;
    const wait = part < 0.35 ? 3 + rnd(d) * 3 : part < 0.75 ? 1.6 + rnd(d) * 2.4 : 0.6 + rnd(d);
    d.quietUntil = Math.max(d.quietUntil, d.t + wait);
    // Burned people don't go home. They run to the next stall.
    if (d.setup.wild && why === 'burst' && rnd(d) < TUNING.chain) d.quietUntil = Math.min(d.quietUntil, d.t + 0.7);
  },
  carry(d, from, to) {
    if (d.pos[from]) {
      const v = value(d, from);
      const { price } = d.stands[to];
      cashOut(d, from, 1, 'painted');
      const stake = Math.min(v, d.cash);
      const p = d.pos[to];
      if (stake > 0 && (!p || p.dir > 0)) {
        d.cash -= stake;
        const units = (stake * TUNING.leverage) / price;
        d.pos[to] = p
          ? {
              stake: p.stake + stake,
              units: p.units + units,
              entry: (p.entry * p.units + price * units) / (p.units + units),
              dir: 1,
            }
          : { stake, units, entry: price, dir: 1 };
      }
    }
    const s = d.stands[from];
    if (s.id !== 'harbour' && s.phase !== 'calm')
      Object.assign(s, { phase: 'dazed', since: d.t, mobs: 0, doom: null, glide: null });
  },
};

/** People start running. What happens is already decided, and the clue is already out. */
function start(d: Day, s: Stand, plan: Partial<Plan> = {}): void {
  const again = s.n.again;
  s.n = { ...(again ? { hard: again - 1 } : {}), ...plan.n };
  s.s = { ...plan.s };
  const free = Math.max(1, freeMobs(d));
  s.mobs = Math.min(plan.mobs ?? 1 + Math.floor(rnd(d) * free), Math.max(1, free));
  Object.assign(s, { phase: 'gather', since: d.t, from: s.price, glide: null, doom: null });
  s.chart = s.chart.slice(-6);
  s.rounds++;
  begin(d, s);
  d.lastRun = s.id;
  d.events.push({ type: 'start', id: s.id, mobs: s.mobs, tag: plan.tag });
  if (d.setup.keith) keith(d, s);
}

/** Quiet, build, frenzy, quiet again. Later in the day more can happen at once, but never more than three things. */
function direct(d: Day): void {
  for (const p of d.plans) {
    const s = d.stands[p.id];
    if (d.t < p.at) continue;
    if (p.id !== 'harbour' && (!s || !(quiet(s) || (s.phase === 'dark' && p.tag)) || s.shut > d.t)) continue;
    d.plans = d.plans.filter((x) => x !== p);
    if (!s) continue;
    if (p.id === 'harbour') {
      if (p.n?.dir) {
        s.n.dir = -p.n.dir;
        nextTide(d, s);
        if (!d.setup.wild) Object.assign(s.n, { turn: 0, stop: 0 });
        if (p.n.len) s.n.len = p.n.len;
      }
      d.events.push({ type: 'start', id: 'harbour', mobs: 0, tag: p.tag });
    } else start(d, s, p);
  }
  if (!d.setup.wild) return;
  const rest = inRest(d, d.t);
  if (rest && !d.resting) d.events.push({ type: 'lull' });
  d.resting = rest;
  if (rest || d.t < d.quietUntil || d.t > d.setup.seconds - 8) return;
  const part = d.t / d.setup.seconds;
  const stalls = d.board.filter((id) => id !== 'harbour');
  const busy = stalls.filter((id) => d.stands[id].phase === 'gather' || d.stands[id].phase === 'live').length;
  if (busy >= (part < 0.35 ? 1 : part < 0.75 ? 2 : 3) || freeMobs(d) < 1) return;
  const soon = d.plans.map((p) => (p.at < d.t + 6 ? p.id : null));
  const ready = stalls.filter((id) => quiet(d.stands[id]) && d.stands[id].shut <= d.t && !soon.includes(id));
  const fresh = ready.filter((id) => id !== d.lastRun);
  const id = fresh.length ? pick(d, fresh) : ready[0];
  if (!id) return;
  start(d, d.stands[id]);
  d.quietUntil = d.t + (part < 0.75 ? 3.4 + rnd(d) * 3.2 : 1.6 + rnd(d) * 1.8);
}

/**
 * Keith hurries over just before a stall moves, and bets. He is wrong seven times in ten. To know which way is wrong,
 * the rules play a copy of the day forward a few seconds. Nothing the copy does is seen by anybody else.
 */
function keith(d: Day, s: Stand): void {
  if (rnd(d.kr) > 0.62 || (d.keith && d.keith.until > d.t)) return;
  const dir = foresee(d, s.id);
  if (!dir) return;
  const bet = (rnd(d.kr) < TUNING.keithWrong ? -dir : dir) as Dir;
  d.keith = { id: s.id, dir: bet, until: d.t + 9 };
  d.events.push({ type: 'keith', id: s.id, dir: bet });
}
export function foresee(d: Day, id: StandId): Dir | 0 {
  const c: Day = structuredClone({ ...d, events: [], wealth: [], pos: {}, jobs: [], sabotage: [] });
  c.setup = { ...c.setup, keith: false, sabotage: [], jobs: [] };
  c.phase = 'market';
  const a = c.stands[id].price;
  let wait = 0;
  for (let i = 0; i < 160; i++) {
    c.t = Math.round((c.t + TICK) * 10) / 10;
    moveAll(c);
    const s = c.stands[id];
    if (s.phase === 'dazed' || s.phase === 'dark' || s.phase === 'calm') break;
    if (s.phase === 'live' && ++wait > 60) break;
  }
  const change = c.stands[id].price / a - 1;
  return Math.abs(change) < 0.02 ? 0 : change > 0 ? 1 : -1;
}

/** The stall goes, whatever it was doing. */
function bang(d: Day, s: Stand): void {
  if (s.id === 'harbour') {
    s.doom = null;
    s.n.wave = 0.36;
    s.price *= 0.64;
    d.bursts++;
    d.events.push({ type: 'settle', id: s.id, why: 'burst', change: -0.36 });
    if (d.pos.harbour) cashOut(d, 'harbour', 1, 'burst');
    return;
  }
  s.price = Math.min(s.price, s.from) * 0.66;
  hands.settle(d, s, 'burst');
}

function moveAll(d: Day): void {
  for (const id of d.board) {
    const s = d.stands[id];
    if (s.doom !== null && d.t >= s.doom) {
      bang(d, s);
      continue;
    }
    if (s.shutBy && s.shut <= d.t) s.shutBy = null;
    if (id === 'harbour') stepHarbour(d, s);
    else if (s.phase === 'gather') {
      s.price *= 1 + (rnd(d) - 0.5) * 0.006;
      if (d.t - s.since >= gatherFor(s)) {
        s.phase = 'live';
        s.since = d.t;
        s.from = s.price;
        d.events.push({ type: 'go', id });
      }
    } else if (s.phase === 'live') live(d, s, hands);
    else if (s.phase === 'dark') dark(d, s, hands);
    else if (s.phase === 'dazed') {
      if (d.t - s.since >= TUNING.dazed) {
        // Something new goes on the counter: a fresh candle, another boat, a blank page. Nobody is holding any of it.
        const again = s.n.again;
        s.phase = 'calm';
        s.since = d.t;
        s.price = s.from = 97 + rnd(d) * 6;
        s.chart = [s.price];
        if (again) start(d, s);
      }
    } else s.price = clampPrice(s.price * (1 + (rnd(d) - 0.5) * 0.004) + (100 - s.price) * 0.002);
    s.price = clampPrice(s.price);
    s.chart.push(s.price);
    if (s.chart.length > 130) s.chart.shift();
    if (d.pos[id] && value(d, id) <= 0) cashOut(d, id, 1, 'wiped');
  }
}
const clampPrice = (p: number): number => Math.max(3, Math.min(5000, p));

/* ---------- somebody you let down ---------- */

const biggest = (d: Day): StandId | null =>
  d.board.filter((id) => d.pos[id]).sort((a, b) => value(d, b) - value(d, a))[0] ?? null;

function sabotage(d: Day): void {
  for (const s of d.sabotage) {
    if (s.stage === 'waiting' && d.t >= s.at - s.warn) {
      s.stage = 'warning';
      const others = d.board.filter((id) => id !== 'harbour');
      if (s.who === 'thrupp') s.target = biggest(d) ?? pick(d, others);
      d.events.push({ type: 'warning', s });
    } else if (s.stage === 'warning' && d.t >= s.at) {
      s.stage = 'on';
      s.until = d.t;
      strike(d, s);
      d.events.push({ type: 'sabotage', s });
    } else if (s.stage === 'on' && d.t >= s.until) {
      s.stage = 'over';
      if (s.who === 'hoshino') turnRound(d);
      d.events.push({ type: 'sabotageOver', s });
    }
  }
}
function strike(d: Day, s: Sabotage): void {
  switch (s.who) {
    case 'thrupp':
      if (s.target) bang(d, d.stands[s.target]);
      break;
    case 'pip':
      for (const id of d.board) {
        const o = d.stands[id];
        if (id === 'lemon' || id === 'harbour' || (o.phase !== 'live' && o.phase !== 'gather')) continue;
        o.price *= 0.86;
        hands.settle(d, o, 'left');
      }
      if (d.stands.lemon && quiet(d.stands.lemon)) start(d, d.stands.lemon, { s: { prop: 'sign' }, mobs: 3 });
      break;
    case 'vane': {
      s.target = biggest(d);
      if (!s.target) {
        d.cash += 2 * d.setup.chip;
        d.events.push({ type: 'vaneFooled' });
        break;
      }
      const o = d.stands[s.target];
      const by = d.pos[s.target].dir > 0 ? 0.82 : 1.2;
      o.price *= by;
      if (o.id === 'harbour') o.n.wave = by < 1 ? 0.18 : -0.2;
      else if (o.glide) o.glide = { ...o.glide, a: o.glide.a * by, b: o.glide.b * by };
      o.from *= o.id === 'machine' ? by : 1;
      break;
    }
    case 'pellow': {
      s.target = biggest(d) ?? pick(d, d.board);
      const o = d.stands[s.target];
      o.shut = s.until = d.t + SABOTAGE.man;
      o.shutBy = 'man';
      break;
    }
    case 'crumb':
      d.darkUntil = s.until = d.t + SABOTAGE.dark;
      break;
    case 'hoshino':
      d.stareUntil = s.until = d.t + SABOTAGE.stare;
      break;
  }
}
/** It looks away, and everybody changes their mind. */
function turnRound(d: Day): void {
  for (const id of d.board) {
    const s = d.stands[id];
    if (id === 'harbour') {
      nextTide(d, s);
      continue;
    }
    if (s.phase !== 'live') continue;
    s.price = s.from * (s.from / s.price) ** 0.6;
    hands.settle(d, s, s.price < s.from ? 'burst' : 'turned');
  }
}

export function step(d: Day): void {
  if (d.phase !== 'market') return;
  d.t = Math.round((d.t + TICK) * 10) / 10;
  for (const id of d.board) if (d.shove[id]) d.shove[id] *= 1 - TICK / TUNING.settle;
  sabotage(d);
  if (!staring(d)) {
    direct(d);
    moveAll(d);
  } else for (const id of d.board) d.stands[id].chart.push(d.stands[id].price);
  for (const j of openJobs(d))
    if (j.kind === 'park' && j.target && d.pos[j.target]?.dir === 1 && value(d, j.target) >= j.goal * d.setup.chip) {
      j.have += TICK;
      if (j.have >= (j.secs ?? 0)) keep(d, j);
    }
  if (!d.tin && d.t < d.setup.seconds - 6 && worth(d) < d.setup.chip * 0.5 && !Object.keys(d.pos).length) {
    d.tin = true;
    d.cash += TUNING.tin * d.setup.chip;
    d.events.push({ type: 'tin' });
  }
  d.wealth.push(worth(d));
  if (d.t >= d.setup.seconds) closingBell(d);
}
