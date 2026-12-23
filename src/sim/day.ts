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
import { collect } from './press';
import { newDesk, bankBonus, settleDesk } from './desk';
import { DEALS, LEAVING, RAIL_GAP, MIRACLE_BUILD, TUNING, type StandId } from './content';
import { answer, arrange, friend, gift, noticed, settleJobs, stepMissions } from './missions';
import { rnd } from './rng';
import { TICK, asks, begin, dark, gatherFor, live, stepHarbour, stopAndLook, tell, type Hands } from './stalls';
import { threat, bestMove, deal, ledger, effect, exposed, exposureCount, post } from './shared';
import type { Command, Day, DayEvent, DaySetup, Dir, Plan, Stand } from './types';
export * from './shared';
export { TICK, asks, height, tell } from './stalls';
export { friend } from './missions';
export type * from './types';

/** A full day with everything switched on. */
export const STANDARD_DAY: DaySetup = {
  seconds: 110,
  chips: TUNING.chips,
  board: ['harbour', 'candle', 'lemon', 'miracle', 'lifeboat', 'land', 'machine', 'auction'],
  deals: {},
  gifts: [],
  plans: [1, 40, 78].flatMap(
    (at) =>
      [
        { at, id: 'harbour' },
        { at: at + 8, id: 'harbour' },
        { at: at + 18, id: 'harbour' },
        { at, id: 'machine', s: { copy: 'harbour' } },
        { at: at + 3, id: 'candle', n: { leanAt: 4 } },
        { at: at + 5, id: 'land' },
        { at: at + 7, id: 'lifeboat' },
        { at: at + 9, id: 'miracle' },
        { at: at + 13, id: 'lemon' },
        { at: at + 12, id: 'auction' },
      ] as Plan[],
  ),
  lulls: [
    [30, 38],
    [68, 76],
  ],
  jobs: [],
  friends: [],
  foes: [],
  task: null,
  keith: true,
};

/* ---------- setting up ---------- */

export function createDay(seed: number, setup: DaySetup = STANDARD_DAY): Day {
  const playable = setup.plans.filter((p) => setup.board.includes(p.id) && p.at + duration(p) <= setup.seconds + 1e-8);
  const d: Day = {
    setup,
    desk: newDesk(),
    rng: seed | 0,
    side: { rng: (seed * 31 + 7) | 0 },
    phase: 'morning',
    t: 0,
    hand: setup.chips,
    board: setup.board.slice(),
    adjusted: {},
    ordinary: {},
    effects: {},
    moves: [],
    finished: [],
    deep: {},
    carry: {},
    results: {},
    stands: {} as Day['stands'],
    pos: {},
    plans: playable
      .filter((p) => p.id !== 'machine' || playable.some((src) => src.at === p.at && src.id === p.s?.copy))
      .sort((a, b) => a.at - b.at || Number(a.id === 'machine') - Number(b.id === 'machine')),

    lit: {},
    coming: null,

    rests: setup.lulls,
    resting: false,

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
    const price = 100;
    d.stands[id] = {
      id,
      phase: id === 'harbour' ? 'live' : 'calm',
      since: 0,
      price,
      from: price,
      mobs: 0,

      n: {},
      s: {},
      rounds: 0,
    };
  }
  const h = d.stands.harbour;
  if (h) {
    h.n = { dir: -1, len: 0, at: 0 };
    h.price = h.from = 100 * Math.exp(-0.2);
  }
  arrange(d);
  return d;
}

const inRest = (d: Day, t: number): boolean => d.rests.some(([a, b]) => t >= a && t < b);

/* ---------- questions the screen and the robots can ask ---------- */

export const openStalls = (d: Day) => d.board;
export const total = (d: Day) => d.hand;
export const open = (d: Day, id: StandId) => d.phase === 'market' && d.board.includes(id);

export function apply(d: Day, c: Command): boolean {
  const before = d.hand;
  const ok = command(d, c);
  if (ok) collect(d, d.hand - before);
  return ok;
}
function command(d: Day, c: Command): boolean {
  if (c.type === 'ring') {
    if (d.phase !== 'morning') return false;
    d.phase = 'market';
    if (friend(d, 'pip')) gift(d, 'pip', 2);
    return true;
  }
  if (c.type === 'take' || c.type === 'double') return bankBonus(d, c.type);
  if (c.type === 'answer') return answer(d, c);
  if (!('id' in c)) return false;
  const { id } = c;
  if (!open(d, id)) return false;
  const old = d.pos[id]?.dir;
  const dir = c.type === 'buy' ? 1 : c.type === 'short' ? -1 : 0;
  if ((old ?? 0) === dir) return false;
  if (dir) {
    d.pos[id] = { dir };
    d.desk.press.early[id] = asks(d, id) || threat(d, id) ? 0 : 1;
  } else delete d.pos[id];
  const e: DayEvent = dir ? { type: 'put', id, dir } : { type: 'took', id, dir: old! };
  d.events.push(e);
  noticed(d, e);
  return true;
}

function closingBell(d: Day): void {
  d.pos = {};
  bestMove(d);
  const before = d.hand;
  settleJobs(d);
  for (const id of d.board.slice().sort()) {
    const { is, free } = deal(d, id);
    const { saved } = ledger(d, id);
    const bill = is === 'matched' && !free ? -2 : is === 'penance' && free ? saved : 0;
    // The last of the paperwork. It goes down against the stall it's about.
    const real = Math.max(bill, -d.hand);
    if (!real) continue;
    effect(d, id, DEALS[is!].by, real);
    d.hand += real;
    d.net[id] = (d.net[id] ?? 0) + real;
    d.events.push({ type: 'gift', who: DEALS[is!].by, n: real, id });
  }
  settleDesk(d);
  collect(d, d.hand - before);
  for (const j of d.jobs) if (j.owed) j.owed = 0;
  d.phase = 'done';
  d.wealth.push(d.hand);
  d.events.push({ type: 'bell' });
}

/* ---------- the pit ---------- */

// Worst case through the last payable beat. A shortened practice day
// never starts something it cannot finish.
export function duration(p: Plan) {
  switch (p.id) {
    case 'harbour':
      return TUNING.warn + 3.6;
    case 'auction':
    case 'miracle':
      return MIRACLE_BUILD + TUNING.warn;
    case 'lemon':
      return TUNING.gather + 1.4;
    case 'lifeboat':
      return 3.8 + 2 * 3.4;
    case 'candle':
      return TUNING.gather + (p.n?.wax ?? 8) + (p.n?.leanAt ? TUNING.warn : 0) + TUNING.warn + 5.2;
    case 'land':
      return 4 * RAIL_GAP;
    case 'machine':
      switch (p.s?.copy) {
        case 'land':
          return RAIL_GAP;
        case 'lifeboat':
          return 3.8;
        case 'harbour':
          return TUNING.warn + 3.6;
        case 'miracle':
          return MIRACLE_BUILD + TUNING.warn;
        case 'lemon':
          return TUNING.gather + 1.4;
        default:
          return Infinity;
      }
  }
}
const hands: Hands = {
  settle(d, s, why) {
    d.events.push({ type: 'settle', id: s.id, why, change: s.price / s.from - 1 });
    Object.assign(s, { phase: 'dazed', since: d.t, mobs: 0 });
  },
};
function start(d: Day, s: Stand, plan: Plan) {
  // A quiet order can hedge a lawsuit, but cannot buy the next show in advance.
  if (d.setup.fresh && d.pos[s.id] && !d.finished.includes(s.id) && !exposed(d, s.id)) {
    delete d.pos[s.id];
    d.events.push({ type: 'closed', id: s.id });
  }
  if (s.id === 'harbour') {
    stopAndLook(d, s, (plan.n?.dir ?? -s.n.dir) as Dir);
    return;
  }
  s.n = { ...plan.n };
  s.s = { ...plan.s };
  s.mobs = plan.mobs ?? 1;
  Object.assign(s, { phase: 'gather', since: d.t, from: s.price });
  s.rounds++;
  begin(d, s);

  d.events.push({ type: 'start', id: s.id, mobs: s.mobs });
  const dir = tell(d, s.id).next;
  if (d.setup.keith && dir && rnd(d.side) < 0.55 && !(d.keith && d.keith.until > d.t)) {
    // Keith is never right. It's the only reason anybody keeps him on.
    d.keith = { id: s.id, dir: -dir as Dir, until: d.t + TUNING.warn };
    d.events.push({ type: 'keith', id: s.id, dir: -dir as Dir });
  }
}

function direct(d: Day) {
  while (d.plans.length && d.plans[0].at <= d.t) {
    const p = d.plans.shift()!;
    start(d, d.stands[p.id], p);
  }
  const rest = inRest(d, d.t);
  if (rest && !d.resting) d.events.push({ type: 'lull' });
  d.resting = rest;
  const next = d.plans[0];
  const soon = !rest && next && next.at <= d.t + TUNING.coming;
  if (soon && d.coming?.id !== next.id) d.events.push({ type: 'coming', id: next.id });
  d.coming = soon ? { id: next.id, at: next.at } : null;
}
function advance(d: Day, s: Stand) {
  if (s.id === 'harbour') return stepHarbour(d, s);
  if (s.phase === 'gather' && d.t - s.since >= gatherFor(s) - 1e-8) {
    s.phase = 'live';
    s.since = d.t;
    d.events.push({ type: 'go', id: s.id });
    if (s.id === 'candle') return;
  }
  if (s.phase === 'live') live(d, s, hands);
  else if (s.phase === 'dark') dark(d, s, hands);
  else if (s.phase === 'dazed' && d.t - s.since >= TUNING.dazed) s.phase = 'calm';
}
/** Whatever today has booked for this very tick. */
function stage(d: Day): void {
  const now = (at: number) => Math.abs(at - d.t) < TICK / 2;
  for (const a of d.setup.acts ?? []) {
    if (now(a.at)) d.events.push({ type: 'act', what: a.what });
    if (a.what !== 'leaving') continue;
    LEAVING.who.forEach((who, i) => {
      if (!now(a.at + i * LEAVING.gap)) return;
      const n = friend(d, who) ? LEAVING.chips : 0;
      d.events.push({ type: 'leaver', who, n });
      if (n) gift(d, who, n);
    });
  }
}
export function step(d: Day) {
  if (d.phase !== 'market') return;
  const count = exposureCount(d);
  d.moves = [];
  d.finished = [];
  d.t = Math.round((d.t + TICK) * 10) / 10;
  for (const id of d.board) if (id !== 'machine') advance(d, d.stands[id]);
  if (d.stands.machine) advance(d, d.stands.machine);
  // A new look can begin on the very tick the previous tide pays.
  direct(d);
  for (const id of d.board) {
    if (d.finished.includes(id)) delete d.lit[id];
    if (!asks(d, id)) delete d.lit[id];
    else d.lit[id] ??= d.t;
  }
  // Enemy interventions join the simultaneous market moves. Settle holds
  // afterwards so the last tick counts and the opening tick doesn't.
  const before = d.hand;
  const enemy = d.moment?.kind === 'foe';
  if (enemy) stepMissions(d, exposed);
  post(d, count);
  for (const id of d.finished)
    if (d.pos[id]) {
      delete d.pos[id];
      if (d.moment?.kind === 'drill') d.moment.targets = d.moment.targets.filter((target) => target !== id);
      d.events.push({ type: 'closed', id });
    }
  if (!enemy) stepMissions(d, exposed);
  stage(d);
  collect(d, d.hand - before);
  if (!d.bailed && !d.hand && d.t < d.setup.seconds) {
    d.bailed = true;
    d.hand = d.gifts.mags = d.setup.chips;
    d.events.push({ type: 'bail' });
  }
  d.wealth.push(d.hand);
  if (d.t >= d.setup.seconds) closingBell(d);
}
