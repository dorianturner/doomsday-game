/**
 * The rules of one trading day. No drawing, no sound, no clock, no Math.random.
 *
 *   createDay(seed, setup)  makes a day
 *   apply(day, command)     everything a player can do
 *   step(day)               moves the pit on by one TICK
 *
 * Both push to day.events, which the screen reads and empties. The state is plain JSON.
 *
 * Money in here is chips, and chips are always whole. What one is worth in pounds is none of this file's business.
 *
 * How the pit works: mobs of people run between the stalls. Where they go, a round begins. Each stall gives itself away in
 * its own manner (stalls.ts). When a round ends, everybody at that stall is paid out at the price it ended on.
 */
import { SABOTAGE, TUNING, type StandId } from './content';
import { pick, rnd, shuffle } from './rng';
import { TICK, asks, begin, crowded, dark, full, gatherFor, live, nextTide, stepHarbour, type Hands } from './stalls';
import type { Command, Day, DaySetup, Dir, Job, Plan, Sabotage, Stand, Why } from './types';

export { TICK, asks, risk, ruleFor, tell, water } from './stalls';
export type * from './types';

/** A full day with everything switched on. */
export const STANDARD_DAY: DaySetup = {
  seconds: 110,
  chips: TUNING.chips,
  board: ['harbour', 'candle', 'lemon', 'miracle', 'lifeboat', 'land', 'machine'],
  laws: {},
  plans: [],
  wild: true,
  parade: 0,
  jobs: [],
  sabotage: [],
  keith: true,
  tide: 0.12,
  sink: 0,
  props: ['sign', 'sums', 'bucket', 'watch', 'suit', 'brush'],
  safe: 0,
  asks: 99,
};

/* ---------- setting up ---------- */

export function createDay(seed: number, setup: DaySetup = STANDARD_DAY): Day {
  const d: Day = {
    setup,
    rng: seed | 0,
    kr: { rng: (seed * 31 + 7) | 0 },
    phase: 'morning',
    t: 0,
    hand: setup.chips,
    board: setup.board.slice(),
    opened: Math.min(TUNING.open, setup.board.length),
    stands: {},
    pos: {},
    plans: setup.plans.map((p) => ({ ...p })),
    quietUntil: 0,
    breather: 0,
    rests: [],
    resting: false,
    lastRun: null,
    sabotage: [],
    darkUntil: 0,
    stareUntil: 0,
    keith: null,
    jobs: setup.jobs.map((j) => ({ ...j })),
    bursts: 0,
    shorted: {},
    bought: {},
    net: {},
    calls: { n: 0, won: 0, best: null },
    bailed: false,
    wealth: [setup.chips],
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
  d.quietUntil = Math.max(setup.parade, 2 + rnd(d) * 3);
  // Two stretches when nothing new can begin. Nobody is told when they are.
  if (setup.wild && setup.seconds >= 80)
    for (const at of [0.33, 0.64]) {
      const a = setup.seconds * (at + rnd(d) * 0.06);
      d.rests.push([a, a + 6 + rnd(d) * 2]);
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

/** Every stall whose shutter is up. */
export const openStalls = (d: Day): StandId[] => d.board.slice(0, d.opened);
/** How many chips you put on this one. */
export const placed = (d: Day, id: StandId): number => d.pos[id]?.at.length ?? 0;
/** What your pile has come to, to the last crumb. The picture shows the part of a chip that isn't one yet. */
export function exactly(d: Day, id: StandId): number {
  const p = d.pos[id];
  if (!p) return 0;
  const { price } = d.stands[id];
  return p.at.reduce((sum, at) => sum + Math.max(0, 1 + p.dir * (price / at - 1) * TUNING.swing), 0);
}
/**
 * What you'd get back if you cashed out this instant. A chip is won only once it has filled, and lost only once it has
 * drained, so going in and straight out again costs you nothing.
 */
export function worth(d: Day, id: StandId): number {
  const n = placed(d, id);
  return n + Math.trunc(exactly(d, id) - n + (exactly(d, id) > n ? 1e-9 : -1e-9));
}
/** Everything you have, in your hand and on the stalls. */
export const total = (d: Day): number => d.hand + d.board.reduce((s, id) => s + worth(d, id), 0);
/** How many chips it takes to open the next stall, or null if there isn't one. */
export const nextOpens = (d: Day): number | null =>
  d.opened < d.board.length ? (TUNING.opensAt[d.opened - TUNING.open] ?? null) : null;
export const isDark = (d: Day): boolean => d.t < d.darkUntil;
export const staring = (d: Day): boolean => d.t < d.stareUntil;
/** Can you trade here right now? */
export const open = (d: Day, id: StandId): boolean =>
  d.phase === 'market' && openStalls(d).includes(id) && d.stands[id].shut <= d.t;
/* ---------- what the player can do ---------- */

/** Returns false and changes nothing if the move isn't allowed right now. */
export function apply(d: Day, c: Command): boolean {
  switch (c.type) {
    case 'ring':
      if (d.phase !== 'morning') return false;
      d.phase = 'market';
      return true;
    case 'buy':
      return put(d, c.id, 1);
    case 'short':
      return put(d, c.id, -1);
    case 'cash':
      if (!open(d, c.id) || !d.pos[c.id]) return false;
      take(d, c.id, 'you');
      return true;
    case 'feed': {
      const s = d.stands[c.id];
      if (d.phase !== 'market' || !s || s.shutBy !== 'man' || s.shut <= d.t || d.hand < 1) return false;
      d.hand--;
      s.shut = d.t;
      s.shutBy = null;
      return true;
    }
  }
}

function put(d: Day, id: StandId, dir: Dir): boolean {
  const p = d.pos[id];
  if (!open(d, id) || d.hand < 1 || placed(d, id) >= TUNING.cap || (p && p.dir !== dir)) return false;
  d.hand--;
  lay(d, id, dir, 1);
  const tally = dir < 0 ? d.shorted : d.bought;
  tally[id] = (tally[id] ?? 0) + 1;
  for (const j of openJobs(d))
    if (j.kind === 'avoid' && (!j.target || j.target === id) && (!j.dir || j.dir === dir)) breakJob(d, j);
  return true;
}
function lay(d: Day, id: StandId, dir: Dir, n: number): void {
  const p = (d.pos[id] ??= { at: [], dir });
  for (let i = 0; i < n; i++) p.at.push(d.stands[id].price);
  d.events.push({ type: 'put', id, dir, n: p.at.length });
}

/** Brings a pile back to your hand. Everything that closes a bet comes through here. */
function take(d: Day, id: StandId, why: Why): number {
  const p = d.pos[id];
  const had = p.at.length;
  let got = worth(d, id);
  // Pip's cut, from stalls with his name painted on.
  if (got - had >= 2 && d.setup.laws[id] === 'pip' && id !== 'lemon') got--;
  delete d.pos[id];
  d.hand += got;
  const gain = got - had;
  d.calls.n++;
  if (gain > 0) d.calls.won++;
  if (gain > (d.calls.best?.gain ?? 0)) d.calls.best = { id, gain };
  d.net[id] = (d.net[id] ?? 0) + gain;
  d.events.push({ type: 'took', id, dir: p.dir, put: had, got, why });
  const s = d.stands[id];
  for (const j of openJobs(d)) {
    if ((j.target && j.target !== id) || (j.dir && j.dir !== p.dir)) continue;
    const yes =
      (j.kind === 'win' && gain >= j.goal) ||
      (j.kind === 'lose' && -gain >= j.goal) ||
      (j.kind === 'room' && why === 'you' && p.dir > 0 && s.phase === 'live' && s.n.cap - s.n.aboard <= j.goal) ||
      (j.kind === 'hold' && why === 'burst' && had >= j.goal);
    if (yes) keep(d, j);
  }
  return got;
}

/* ---------- jobs ---------- */

const openJobs = (d: Day): Job[] => d.jobs.filter((j) => j.status === 'open');
function keep(d: Day, j: Job): void {
  j.status = 'kept';
  d.hand += j.pays;
  d.events.push({ type: 'job', job: j });
}
function breakJob(d: Day, j: Job): void {
  j.status = 'broken';
  // Nobody can take what you haven't got.
  j.costs = Math.min(j.costs, d.hand);
  d.hand -= j.costs;
  d.events.push({ type: 'job', job: j });
}

function closingBell(d: Day): void {
  for (const id of d.board) if (d.pos[id]) take(d, id, 'bell');
  const had = d.hand;
  for (const j of openJobs(d))
    if (j.kind === 'avoid' || (j.kind === 'finish' && had >= j.goal)) keep(d, j);
    else breakJob(d, j);
  d.phase = 'done';
  d.wealth.push(d.hand);
  d.events.push({ type: 'bell' });
}

/* ---------- the pit ---------- */

const quiet = (s: Stand): boolean => s.phase === 'calm';
const freeMobs = (d: Day): number => TUNING.mobs - d.board.reduce((n, id) => n + d.stands[id].mobs, 0);

const hands: Hands = {
  settle(d, s, why) {
    d.events.push({ type: 'settle', id: s.id, why, change: s.price / s.from - 1 });
    if (why === 'burst') d.bursts++;
    if (d.pos[s.id]) take(d, s.id, why);
    Object.assign(s, { phase: 'dazed', since: d.t, mobs: 0, doom: null, glide: null });
    s.n.again = 0;
    const part = d.t / d.setup.seconds;
    const wait = part < 0.35 ? 3 + rnd(d) * 3 : part < 0.75 ? 1.6 + rnd(d) * 2.4 : 0.6 + rnd(d);
    d.quietUntil = Math.max(d.quietUntil, d.t + wait * TUNING.gap * TUNING.gap);
    // Burned people don't go home. They run to the next stall.
    if (d.setup.wild && why === 'burst' && rnd(d) < TUNING.chain) d.quietUntil = Math.min(d.quietUntil, d.t + 0.7);
  },
  carry(d, from, to) {
    if (d.pos[from]) {
      const got = take(d, from, 'painted');
      const p = d.pos[to];
      const n = Math.min(got, d.hand, TUNING.cap - placed(d, to));
      if (n > 0 && (!p || p.dir > 0)) {
        d.hand -= n;
        lay(d, to, 1, n);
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
  const free = Math.max(1, Math.min(3, freeMobs(d)));
  s.mobs = Math.min(plan.mobs ?? 1 + Math.floor(rnd(d) * free), free);
  Object.assign(s, { phase: 'gather', since: d.t, from: s.price, glide: null, doom: null });
  s.chart = s.chart.slice(-6);
  s.rounds++;
  begin(d, s);
  d.lastRun = s.id;
  d.events.push({ type: 'start', id: s.id, mobs: s.mobs, tag: plan.tag });
  if (d.setup.keith) keith(d, s);
}

/** Quiet, build, frenzy, quiet again. Later in the day more can happen at once. Only ever at stalls that are open. */
function direct(d: Day): void {
  const up = openStalls(d);
  for (const p of d.plans) {
    const s = d.stands[p.id];
    if (d.t < p.at || !up.includes(p.id)) continue;
    if (d.setup.wild && d.t < p.at + 3 && full(d, p.id)) continue;
    if (p.id !== 'harbour' && (!(quiet(s) || (s.phase === 'dark' && p.tag)) || s.shut > d.t)) continue;
    d.plans = d.plans.filter((x) => x !== p);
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
  // Somebody new shouting counts as something to decide, so it waits its turn.
  if (crowded(d)) return;
  if (rest || d.t < d.quietUntil || d.t > d.setup.seconds - 8) return;
  const part = d.t / d.setup.seconds;
  const stalls = up.filter((id) => id !== 'harbour');
  const busy = stalls.filter((id) => d.stands[id].phase === 'gather' || d.stands[id].phase === 'live').length;
  const most = TUNING.busy[part < 0.35 ? 0 : part < 0.75 ? 1 : 2];
  if (busy >= Math.min(stalls.length, most) || freeMobs(d) < 1) return;
  // If somebody's been told a time, that stall is kept clear for it.
  const soon = d.plans.map((p) => (p.at < d.t + 22 ? p.id : null));
  const ready = stalls.filter((id) => quiet(d.stands[id]) && d.stands[id].shut <= d.t && !soon.includes(id));
  const fresh = ready.filter((id) => id !== d.lastRun);
  const id = fresh.length ? pick(d, fresh) : ready[0];
  if (!id) return;
  start(d, d.stands[id]);
  d.quietUntil = d.t + TUNING.gap * (part < 0.75 ? 3.4 + rnd(d) * 3.2 : 1.6 + rnd(d) * 1.8);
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
    if (d.pos.harbour) take(d, 'harbour', 'burst');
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
    } else if (!d.pos[id]) s.price = clampPrice(s.price * (1 + (rnd(d) - 0.5) * 0.004) + (100 - s.price) * 0.002);
    s.price = clampPrice(s.price);
    s.chart.push(s.price);
    if (s.chart.length > 130) s.chart.shift();
  }
}
const clampPrice = (p: number): number => Math.max(3, Math.min(5000, p));

/* ---------- somebody you let down ---------- */

const biggest = (d: Day): StandId | null =>
  d.board.filter((id) => d.pos[id]).sort((a, b) => worth(d, b) - worth(d, a))[0] ?? null;

function sabotage(d: Day): void {
  for (const s of d.sabotage) {
    if (s.stage === 'waiting' && d.t >= s.at - s.warn) {
      s.stage = 'warning';
      const others = openStalls(d).filter((id) => id !== 'harbour');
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
      for (const id of openStalls(d)) {
        const o = d.stands[id];
        if (id === 'lemon' || id === 'harbour' || (o.phase !== 'live' && o.phase !== 'gather')) continue;
        o.price *= 0.86;
        hands.settle(d, o, 'left');
      }
      if (openStalls(d).includes('lemon') && quiet(d.stands.lemon))
        start(d, d.stands.lemon, { s: { prop: 'sign' }, mobs: 3 });
      break;
    case 'vane': {
      s.target = biggest(d);
      if (!s.target) {
        d.hand += 2;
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
      s.target = biggest(d) ?? pick(d, openStalls(d));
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
  sabotage(d);
  if (!staring(d)) {
    direct(d);
    moveAll(d);
  } else for (const id of d.board) d.stands[id].chart.push(d.stands[id].price);
  if (openStalls(d).some((id) => asks(d, id))) d.breather = d.t + TUNING.breather;
  for (const j of openJobs(d))
    if (j.kind === 'park' && j.target && placed(d, j.target) >= j.goal && (!j.dir || d.pos[j.target].dir === j.dir)) {
      j.have += TICK;
      if (j.have >= (j.secs ?? 0)) keep(d, j);
    }
  // The pit only gets as busy as you can handle.
  for (let n = nextOpens(d); n !== null && total(d) >= n; n = nextOpens(d)) {
    d.events.push({ type: 'opens', id: d.board[d.opened++] });
    d.quietUntil = Math.min(d.quietUntil, d.t + 1.5);
  }
  // Nobody is out of the game. Mags finds you another five, once.
  if (!d.bailed && !d.hand && !Object.keys(d.pos).length && d.t < d.setup.seconds - 6) {
    d.bailed = true;
    d.hand = d.setup.chips;
    d.events.push({ type: 'bail' });
  }
  d.wealth.push(total(d));
  if (d.t >= d.setup.seconds) closingBell(d);
}
