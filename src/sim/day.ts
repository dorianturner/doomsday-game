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
 * How a stall behaves is in stalls.ts, and what people want from you is in missions.ts.
 */
import { DEALS, HIGH_TIDE, PICTURES, TUNING, type StandId } from './content';
import { answer, arrange, friend, gift, noticed, settleJobs, stepMissions, type Till } from './missions';
import { pick, rnd } from './rng';
import {
  TICK,
  asks,
  begin,
  crowded,
  dark,
  full,
  gatherFor,
  live,
  stepHarbour,
  stopAndLook,
  tell,
  type Hands,
} from './stalls';
import type { Command, Day, DayEvent, DaySetup, Dir, Ledger, Plan, Stand, Why } from './types';

export { TICK, asks, height, tell } from './stalls';
export { friend } from './missions';
export type * from './types';

/** A full day with everything switched on. */
export const STANDARD_DAY: DaySetup = {
  seconds: 110,
  chips: TUNING.chips,
  board: ['harbour', 'candle', 'lemon', 'miracle', 'lifeboat', 'land', 'machine'],
  deals: {},
  gifts: [],
  plans: [],
  wild: 0,
  jobs: [],
  friends: [],
  foes: [],
  task: null,
  keith: true,
  tide: 0.13,
  asks: 3,
  busy: [2, 3, 4],
  ease: 1,
};

/* ---------- setting up ---------- */

export function createDay(seed: number, setup: DaySetup = STANDARD_DAY): Day {
  const d: Day = {
    setup,
    rng: seed | 0,
    side: { rng: (seed * 31 + 7) | 0 },
    phase: 'morning',
    t: 0,
    hand: setup.chips,
    board: setup.board.slice(),
    opened: Math.min(TUNING.open, setup.board.length),
    stands: {} as Day['stands'],
    pos: {},
    plans: setup.plans.map((p) => ({ ...p })),
    quietUntil: 0,
    lit: {},
    coming: null,
    breather: 0,
    rests: [],
    resting: false,
    lastRun: null,
    keith: null,
    jobs: [],
    moment: null,
    queue: [],
    cats: [],
    task: null,
    ledger: {},
    blessed: 0,
    spent: [],
    net: {},
    gifts: {},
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
      mobs: 0,
      glide: null,
      n: {},
      s: {},
      rounds: 0,
    };
  }
  const h = d.stands.harbour;
  if (h) {
    h.n = { dir: -1, len: 0, at: 0, a: h.price, b: h.price };
    if (setup.wild === 0) stopAndLook(d, h, rnd(d) < 0.5 ? 1 : -1);
  }
  d.quietUntil = 1 + rnd(d) * 2;
  // Two stretches when nothing new can begin. Nobody is told when they are.
  if (setup.wild >= 0 && setup.seconds >= 80)
    for (const at of [0.34, 0.66]) {
      const a = setup.seconds * (at + rnd(d) * 0.05);
      d.rests.push([a, a + 5 + rnd(d) * 2]);
    }
  arrange(d);
  return d;
}

const inRest = (d: Day, t: number): boolean => d.rests.some(([a, b]) => t >= a && t < b);

/* ---------- questions the screen and the robots can ask ---------- */

/** Every stall whose shutter is up. */
export const openStalls = (d: Day): StandId[] => d.board.slice(0, d.opened);
/** How many chips you put on this one. */
export const placed = (d: Day, id: StandId): number => d.pos[id]?.at.length ?? 0;
/** What's been signed for it, and whether today is the day it comes without the catch. */
export const deal = (d: Day, id: StandId) => ({ is: d.setup.deals[id] ?? null, free: d.setup.gifts.includes(id) });
/** The most it will hold. */
export const cap = (d: Day, id: StandId): number => (deal(d, id).is === 'deep' ? TUNING.deep : TUNING.cap);
const NEW: Ledger = { last: null, run: 0, extra: 0, jar: 0, saved: 0, claimed: false };
export const ledger = (d: Day, id: StandId): Ledger => d.ledger[id] ?? NEW;
/** How many other stalls you have something on. */
const others = (d: Day, id: StandId): number => Object.keys(d.pos).filter((k) => k !== id).length;
export const highTide = (d: Day): boolean => d.t >= d.setup.seconds - HIGH_TIDE;

/**
 * What your pile has come to, to the last crumb. The picture shows the part of a chip that isn't one yet. Two deals change how
 * that fills: a chip of the Council's beside yours, and whatever the Machine kept from last time.
 */
export function exactly(d: Day, id: StandId): number {
  const p = d.pos[id];
  if (!p) return 0;
  const { price } = d.stands[id];
  const n = p.at.length;
  const at = (from: number): number => Math.max(0, 1 + p.dir * (price / from - 1) * TUNING.swing);
  const mine = p.at.reduce((sum, from) => sum + at(from), 0);
  const { is } = deal(d, id);
  if (is === 'matched') {
    const all = mine + at(p.at[0]) - n - 1;
    // Theirs goes first.
    return n + (all < 0 ? Math.min(0, all + 1) : all);
  }
  return is === 'tidy' ? Math.max(0, mine + ledger(d, id).jar) : mine;
}

export interface Reckoning {
  /** What comes back to your hand. */
  got: number;
  /** Anything on top of the pile that comes out of your hand. Only a hungry one does that. */
  owed: number;
  ledger: Ledger;
  blessed: number;
}
/**
 * What happens if you cash out this instant, and everything the deals have to say about it. A chip is won only once it has filled,
 * and lost only once it has drained, so going in and straight out again costs you nothing. Every line here is a line in DEALS.
 */
export function reckon(d: Day, id: StandId): Reckoning {
  const n = placed(d, id);
  const { is, free } = deal(d, id);
  const l = { ...ledger(d, id) };
  const gain = exactly(d, id) - n;
  const half = is === 'rounded' && (gain > 0 || !free) ? 0.5 : 0;
  let whole = Math.sign(gain) * Math.floor(Math.abs(gain) + half + 1e-9);
  if (is === 'tidy') {
    l.jar = gain - whole;
    if (free && l.jar < 0) l.jar = 0;
  }
  let { blessed } = d;
  if (whole > 0) {
    let more = blessed;
    blessed = 0;
    if (is === 'forgive') more += l.last === 'lost' ? 3 : l.last === 'won' && !free ? -1 : 0;
    if (is === 'multi') more += Math.min(3, others(d, id)) || (free ? 0 : -1);
    if (is === 'tide' && highTide(d)) more += 2;
    if (is === 'penance') {
      more += l.saved;
      l.saved = 0;
    }
    if (is === 'hungry') {
      const extra = Math.min(3, l.run);
      more += extra;
      l.run++;
      l.extra += extra;
    }
    if (is === 'blessing') blessed = 1;
    l.last = 'won';
    // A catch never takes the only one you've won.
    whole = Math.max(1, whole + more);
  } else if (whole < 0) {
    l.last = 'lost';
    if (is === 'expenses') {
      if (!l.claimed) whole = 0;
      else if (!free) whole -= 1;
      l.claimed = true;
    }
    if (!free && (is === 'deep' || (is === 'tide' && !highTide(d)))) whole -= 1;
    if (is === 'hungry') {
      if (!free) whole -= l.extra + 1;
      l.run = l.extra = 0;
    }
    if (is === 'blessing' && !free) blessed = -1;
    if (is === 'penance') l.saved += Math.min(n, -whole);
  }
  return { got: Math.max(0, n + whole), owed: is === 'hungry' ? Math.max(0, -(n + whole)) : 0, ledger: l, blessed };
}
/** What you'd get back if you cashed out this instant. */
export const worth = (d: Day, id: StandId): number => (d.pos[id] ? reckon(d, id).got : 0);
/** Everything you have, in your hand and on the stalls. */
export const total = (d: Day): number => d.hand + d.board.reduce((s, id) => s + worth(d, id), 0);
/** How many chips it takes to open the next stall, or null if there isn't one. Pip's friends get them two sooner. */
export const nextOpens = (d: Day): number | null => (d.opened < d.board.length ? opensAt(d, d.opened) : null);
export const opensAt = (d: Day, i: number): number =>
  (TUNING.opensAt[i - TUNING.open] ?? 99) - (friend(d, 'pip') ? 2 : 0);
/** Can you put a chip down here right now? Taking them back needs no permission. */
export const open = (d: Day, id: StandId): boolean => d.phase === 'market' && openStalls(d).includes(id);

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
      if (d.phase !== 'market' || !d.pos[c.id]) return false;
      take(d, c.id, 'you');
      return true;
    case 'answer':
      return answer(d, c);
  }
}
/** Says what happened, to the screen and to anybody who minds. */
function tellAll(d: Day, e: DayEvent): void {
  d.events.push(e);
  noticed(d, e);
}

function put(d: Day, id: StandId, dir: Dir): boolean {
  const p = d.pos[id];
  if (!open(d, id) || d.hand < 1 || placed(d, id) >= cap(d, id) || (p && p.dir !== dir)) return false;
  d.hand--;
  const q = (d.pos[id] ??= { at: [], dir });
  q.at.push(d.stands[id].price);
  tellAll(d, { type: 'put', id, dir, n: q.at.length });
  return true;
}

/** Brings a pile back to your hand. Everything that closes a bet comes through here. */
function take(d: Day, id: StandId, why: Why): number {
  const p = d.pos[id]!;
  const had = p.at.length;
  const sum = reckon(d, id);
  let { got } = sum;
  const owed = Math.min(sum.owed, d.hand + got);
  // Two friends who won't see you lose: the Colonel's men pull one pile a day out of a wreck, and Crumb puts back your first lost chip.
  if (got < had && why === 'burst' && friend(d, 'thrupp') && !d.spent.includes('thrupp')) {
    d.spent.push('thrupp');
    gift(d, 'thrupp', had - got, id);
  } else if (got < had && friend(d, 'crumb') && !d.spent.includes('crumb')) {
    d.spent.push('crumb');
    gift(d, 'crumb', 1, id);
  }
  got = Math.max(0, got);
  delete d.pos[id];
  if (deal(d, id).is) d.ledger[id] = sum.ledger;
  d.blessed = sum.blessed;
  d.hand += got - owed;
  const gain = got - owed - had;
  d.calls.n++;
  if (gain > 0) d.calls.won++;
  if (gain > (d.calls.best?.gain ?? 0)) d.calls.best = { id, gain };
  d.net[id] = (d.net[id] ?? 0) + gain;
  tellAll(d, { type: 'took', id, dir: p.dir, put: had, got, owed, why });
  return got;
}

function closingBell(d: Day): void {
  // Anything that counts the other stalls goes while they're still there.
  const last = d.board
    .filter((id) => d.pos[id])
    .sort((a, b) => Number(deal(d, b).is === 'multi') - Number(deal(d, a).is === 'multi'));
  for (const id of last) take(d, id, 'bell');
  settleJobs(d);
  for (const id of d.board) {
    const { is, free } = deal(d, id);
    const { saved } = ledger(d, id);
    const bill = is === 'matched' && !free ? -2 : is === 'penance' && free ? saved : 0;
    // The last of the paperwork. It goes down against the stall it's about.
    const real = Math.max(bill, -d.hand);
    if (!real) continue;
    d.hand += real;
    d.net[id] = (d.net[id] ?? 0) + real;
    d.events.push({ type: 'gift', who: DEALS[is!].by, n: real, id });
  }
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
    if (d.pos[s.id]) take(d, s.id, why);
    Object.assign(s, { phase: 'dazed', since: d.t, mobs: 0, glide: null });
    d.quietUntil = Math.max(d.quietUntil, d.t + (0.6 + rnd(d) * 1.4) * d.setup.ease);
  },
};
const till: Till = {
  nick(d, id) {
    const p = d.pos[id]!;
    p.at.pop();
    d.net[id] = (d.net[id] ?? 0) - 1;
    d.events.push({ type: 'gift', who: 'pellow', n: -1, id });
    if (!p.at.length) delete d.pos[id];
  },
  bang,
  empty(d, s) {
    if (s.phase !== 'live' && s.phase !== 'gather') return;
    s.price *= 0.86;
    hands.settle(d, s, 'left');
  },
};

/** People start running. What happens is already decided, and the clue is already out. */
function start(d: Day, s: Stand, plan: Partial<Plan> = {}): void {
  s.n = { ...plan.n };
  s.s = { ...plan.s };
  const free = Math.max(1, Math.min(3, freeMobs(d)));
  s.mobs = Math.min(plan.mobs ?? 1 + Math.floor(rnd(d) * free), free);
  Object.assign(s, { phase: 'gather', since: d.t, from: s.price, glide: null });
  s.rounds++;
  begin(d, s);
  d.lastRun = s.id;
  d.events.push({ type: 'start', id: s.id, mobs: s.mobs });
  const dir = first(d, s.id);
  if (d.setup.keith && dir && rnd(d.side) < 0.55 && !(d.keith && d.keith.until > d.t)) {
    // Keith is never right. It's the only reason anybody keeps him on.
    d.keith = { id: s.id, dir: -dir as Dir, until: d.t + 9 };
    d.events.push({ type: 'keith', id: s.id, dir: -dir as Dir });
  }
}

/** Decides what starts, and when. Later days have more going on at once. Only ever at stalls that are open. */
function direct(d: Day): void {
  const up = openStalls(d);
  for (const p of d.plans) {
    const s = d.stands[p.id];
    if (!up.includes(p.id)) continue;
    if (p.id === 'harbour') {
      // It stops and looks first, like always.
      if (d.t < p.at - TUNING.warn) continue;
      d.plans = d.plans.filter((x) => x !== p);
      stopAndLook(d, s, p.n!.dir as Dir, p.n!.len, p.n!.big);
      continue;
    }
    if (d.t < p.at || !quiet(s)) continue;
    d.plans = d.plans.filter((x) => x !== p);
    start(d, s, p);
  }
  if (d.setup.wild < 0 || d.t < d.setup.wild) return;
  const rest = inRest(d, d.t);
  if (rest && !d.resting) d.events.push({ type: 'lull' });
  d.resting = rest;
  if (d.coming) {
    const s = d.stands[d.coming.id];
    if (d.t < d.coming.at || full(d)) return;
    d.coming = null;
    if (quiet(s)) start(d, s);
    return;
  }
  if (rest || d.t < d.quietUntil || d.t > d.setup.seconds - 9 || crowded(d)) return;
  const part = d.t / d.setup.seconds;
  const stalls = up.filter((id) => id !== 'harbour');
  const busy = stalls.filter((id) => d.stands[id].phase === 'gather' || d.stands[id].phase === 'live').length;
  if (busy >= Math.min(stalls.length, d.setup.busy[part < 0.35 ? 0 : part < 0.7 ? 1 : 2]) || freeMobs(d) < 1) return;
  const ready = stalls.filter((id) => quiet(d.stands[id]) && !d.plans.some((p) => p.id === id && p.at < d.t + 20));
  const fresh = ready.filter((id) => id !== d.lastRun);
  const id = fresh.length ? pick(d, fresh) : ready[0];
  if (!id) return;
  d.coming = { id, at: d.t + TUNING.coming };
  d.quietUntil = d.coming.at + (1.4 + rnd(d) * 2) * d.setup.ease;
  d.events.push({ type: 'coming', id });
}

/** Which way this goes first. It's already decided, and it's already in the window. */
export function first(d: Day, id: StandId): Dir | 0 {
  const s = d.stands[id];
  if (id === 'machine') return Math.sign(PICTURES.find((p) => p.id === s.s.pic)!.lines.find((n) => n) ?? 0) as Dir;
  return tell(d, id).next;
}

/** Somebody has done something to this stall. It goes, whatever it was doing. */
function bang(d: Day, s: Stand): void {
  if (s.id === 'harbour') {
    s.n.wave = 0.34;
    s.price *= 0.66;
    d.events.push({ type: 'settle', id: s.id, why: 'burst', change: -0.34 });
    if (d.pos.harbour) take(d, 'harbour', 'burst');
    return;
  }
  s.from = s.price;
  s.price *= 0.66;
  hands.settle(d, s, 'burst');
}

function moveAll(d: Day): void {
  for (const id of d.board) {
    const s = d.stands[id];
    if (id === 'harbour') stepHarbour(d, s);
    else if (s.phase === 'gather') {
      s.price *= 1 + (rnd(d) - 0.5) * 0.004;
      if (d.t - s.since >= gatherFor(s)) {
        s.phase = 'live';
        s.since = d.t;
        s.from = s.price;
        d.events.push({ type: 'go', id });
      }
    } else if (s.phase === 'live') live(d, s, hands);
    else if (s.phase === 'dark') dark(d, s, hands);
    else if (s.phase === 'dazed') {
      // Something new goes on the counter: a fresh candle, another boat, a blank page. Whatever you've put here stays put.
      if (d.t - s.since >= TUNING.dazed) {
        s.phase = 'calm';
        s.since = d.t;
        s.from = s.price;
      }
    } else if (!d.pos[id]) s.price += (100 - s.price) * 0.03;
    s.price = Math.max(3, Math.min(5000, s.price));
  }
}

export function step(d: Day): void {
  if (d.phase !== 'market') return;
  d.t = Math.round((d.t + TICK) * 10) / 10;
  direct(d);
  moveAll(d);
  for (const id of openStalls(d))
    if (!asks(d, id)) delete d.lit[id];
    else d.lit[id] ??= d.t;
  // After the market, so that whatever anybody points at is what you can see.
  stepMissions(d, till);
  if (openStalls(d).some((id) => asks(d, id))) d.breather = d.t + TUNING.breather;
  // The pit only gets as busy as you can handle.
  for (let n = nextOpens(d); n !== null && total(d) >= n; n = nextOpens(d)) {
    d.events.push({ type: 'opens', id: d.board[d.opened++] });
    d.quietUntil = Math.min(d.quietUntil, d.t + 1.5);
  }
  // Nobody is out of the game. Mags finds you another five, once.
  if (!d.bailed && !d.hand && !Object.keys(d.pos).length && d.t < d.setup.seconds - 6) {
    d.bailed = true;
    d.hand = d.setup.chips;
    d.gifts.mags = d.setup.chips;
    d.events.push({ type: 'bail' });
  }
  d.wealth.push(total(d));
  if (d.t >= d.setup.seconds) closingBell(d);
}
