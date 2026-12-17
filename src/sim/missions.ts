/**
 * Everything that happens on top of the market: what each client asks of you, the one thing last night's company wants, and what
 * the people you've let down too often do about it. None of it touches a price unless somebody has said they're coming.
 *
 * Moments come one at a time, so nobody's can get in the way of anybody else's. And nothing here ever stops you cashing out.
 */
import { MISSIONS, TUNING, TWIST, type StandId } from './content';
import { pick, rnd, shuffle } from './rng';
import { TICK, full, tell } from './stalls';
import type { ClientId, Command, Day, DayEvent, Dir, Job, Moment, Stand } from './types';

const { warn: WARN } = TUNING;
const up = (d: Day): StandId[] => d.board.slice(0, d.opened);
const held = (d: Day): StandId[] => d.board.filter((id) => d.pos[id]);
const levelOf = (d: Day, who: ClientId): number => d.jobs.find((j) => j.client === who)?.level ?? 1;
const secs = (d: Day, who: ClientId): number => MISSIONS[who].secs[levelOf(d, who) - 1];
const twisted = (d: Day, who: ClientId): boolean => levelOf(d, who) >= (TWIST[who] ?? 99);
export const friend = (d: Day, who: ClientId): boolean => d.setup.friends.includes(who);

/** What day.ts lends us, so that every chip still moves through one place. */
export interface Till {
  /** Takes one chip off a pile, wherever it is. */
  nick(d: Day, id: StandId): void;
  /** The stall goes, whatever it was doing. */
  bang(d: Day, s: Stand): void;
  /** Everybody walks out. */
  empty(d: Day, s: Stand): void;
}

/* ---------- before the bell ---------- */

export function arrange(d: Day): void {
  const { setup } = d;
  d.jobs = setup.jobs.map((j) => ({ ...j, status: 'open', have: 0, need: MISSIONS[j.client].need[j.level - 1] }));
  const list: Day['queue'] = [];
  for (const j of d.jobs) {
    if (j.kind === 'cat') {
      for (let i = 0; i < (twisted(d, 'pellow') ? 2 : 1); i++) d.cats.push({ id: 'harbour', until: 0 });
      continue;
    }
    if (j.kind === 'duel') {
      d.rival = { hand: setup.chips, skill: secs(d, 'vane') / 100, pos: {} };
      continue;
    }
    for (let i = 0; i < j.need; i++) list.push({ kind: j.kind, who: j.client, at: 0 });
  }
  for (const who of shuffle(d.side, setup.foes).slice(0, 2)) list.push({ kind: 'foe', who, at: 0 });
  // The first few things on any day are only the market. After that they're spread out to the end.
  const from = Math.max(16, setup.wild + 4);
  const mixed = shuffle(d.side, list);
  if (setup.visited)
    mixed.splice(Math.floor(rnd(d.side) * (mixed.length + 1)), 0, { kind: 'offer', who: setup.visited, at: 0 });
  const gap = (setup.seconds - 14 - from) / Math.max(1, mixed.length);
  d.queue = mixed.map((q, i) => ({ ...q, at: from + gap * (i + rnd(d.side) * 0.5) }));
}

/* ---------- jobs ---------- */

const jobOf = (d: Day, who: Moment['who']): Job | undefined =>
  d.jobs.find((j) => j.client === who && j.status === 'open');
function keep(d: Day, j: Job): void {
  j.status = 'kept';
  j.have = j.need;
  d.hand += j.pays;
  d.events.push({ type: 'job', job: j });
}
function fail(d: Day, j: Job): void {
  j.status = 'broken';
  // Nobody can take what you haven't got.
  j.costs = Math.min(j.costs, d.hand);
  d.hand -= j.costs;
  d.queue = d.queue.filter((q) => q.who !== j.client || q.kind === 'foe');
  d.events.push({ type: 'job', job: j });
}
/** Once more done. */
function tick(d: Day, who: Moment['who']): void {
  const j = jobOf(d, who);
  if (j && ++j.have >= j.need) keep(d, j);
}
function over(d: Day, good: boolean): void {
  const m = d.moment!;
  d.moment = null;
  // A breath before the next one.
  const next = d.queue[0];
  if (next) next.at = Math.max(next.at, d.t + 3);
  d.events.push({ type: 'over', m: { ...m }, good });
}
const gift = (d: Day, who: ClientId | Moment['who'] | 'mags', n: number, id?: StandId): void => {
  const real = n < 0 ? -Math.min(-n, d.hand) : n;
  d.hand += real;
  d.gifts[who] = (d.gifts[who] ?? 0) + real;
  d.events.push({ type: 'gift', who, n: real, id });
};
export { gift };

/* ---------- moments ---------- */

const biggest = (d: Day): StandId | undefined => held(d).sort((a, b) => d.pos[b]!.at.length - d.pos[a]!.at.length)[0];

/** Opens the next moment, if there's somewhere for it to happen. Returns null to wait a little. */
function open(d: Day, q: Day['queue'][number]): Moment | null {
  const m: Moment = {
    kind: q.kind,
    who: q.who,
    from: d.t,
    at: d.t,
    until: d.t,
    targets: [],
    dir: 0,
    hat: true,
    version: Math.floor(rnd(d.side) * 3),
    answer: 0,
    done: 0,
    pictures: [],
  };
  switch (q.kind) {
    case 'still':
      m.at = d.t + WARN;
      m.until = m.at + secs(d, 'hoshino');
      return m;
    case 'says': {
      m.hat = !twisted(d, 'pip') || rnd(d.side) < 0.6;
      // Never something you couldn't do.
      const id = pick(
        d.side,
        up(d).filter((i) => !d.pos[i]),
      );
      if (!id || d.hand < 1) return null;
      m.targets = [id];
      m.dir = rnd(d.side) < 0.5 ? 1 : -1;
      m.until = d.t + secs(d, 'pip');
      return m;
    }
    case 'grace': {
      const piles = held(d).slice(0, twisted(d, 'crumb') ? 2 : 1);
      if (!piles.length) return null;
      m.targets = piles;
      m.until = d.t + secs(d, 'crumb');
      return m;
    }
    case 'drill':
      if (!held(d).length) return null;
      m.until = d.t + secs(d, 'thrupp');
      return m;
    case 'offer':
      m.until = d.t + 7;
      if (q.who === 'council') {
        // One box, three boxes, or the right one of three.
        m.answer = m.version === 2 ? Math.floor(rnd(d.side) * 3) : 0;
      } else if (q.who === 'machine') {
        m.pictures = shuffle(d.side, d.board).slice(0, 4);
        while (m.pictures.length < 4)
          m.pictures.push((['lifeboat', 'land', 'miracle', 'machine'] as const)[m.pictures.length]);
        if (m.version === 2) {
          // Pick the odd one out: three the same, and one that isn't.
          const [same, odd] = m.pictures;
          m.answer = Math.floor(rnd(d.side) * 4);
          m.pictures = m.pictures.map((_, i) => (i === m.answer ? odd : same));
        } else m.answer = Math.floor(rnd(d.side) * 4);
      }
      return m;
    case 'foe':
      return foe(d, m);
    default:
      return null;
  }
}

function foe(d: Day, m: Moment): Moment | null {
  const own = biggest(d);
  switch (m.who) {
    case 'pellow':
    case 'thrupp':
    case 'vane':
      if (!own) return null;
      m.targets = [own];
      m.dir = m.who === 'vane' ? (-d.pos[own]!.dir as Dir) : -1;
      m.at = m.until = d.t + (m.who === 'pellow' ? 6 : 8);
      return m;
    case 'crumb':
      m.targets = shuffle(d.side, up(d)).slice(0, 2);
      m.dir = -1;
      m.at = m.until = d.t + 6;
      return m;
    case 'pip':
      m.targets = up(d).filter((id) => id !== 'harbour' && id !== 'lemon');
      m.dir = -1;
      m.at = m.until = d.t + 7;
      return m;
    case 'hoshino':
      m.at = d.t + WARN;
      m.until = m.at + 5;
      return m;
    default:
      return null;
  }
}
/** It lands, on whoever's still there. */
function land(d: Day, m: Moment, till: Till): boolean {
  const hit = m.targets.some((id) => d.pos[id]);
  switch (m.who) {
    case 'pellow':
      for (const id of m.targets) if (d.pos[id]) till.nick(d, id);
      break;
    case 'thrupp':
    case 'crumb':
      for (const id of m.targets) till.bang(d, d.stands[id]);
      break;
    case 'pip':
      for (const id of m.targets) till.empty(d, d.stands[id]);
      break;
    case 'vane': {
      // He copied you, and now he's dumped it.
      const s = d.stands[m.targets[0]];
      const by = m.dir > 0 ? 1.2 : 0.82;
      if (s.id === 'harbour') s.n.wave = by < 1 ? 0.18 : -0.18;
      else {
        s.price *= by;
        if (s.glide) s.glide = { ...s.glide, a: s.glide.a * by, b: s.glide.b * by };
      }
      break;
    }
  }
  return !hit;
}

/* ---------- what you press ---------- */

/** Told about every chip you put down or take back, after it's happened. The chips have already moved: all this can do is mind. */
export function noticed(d: Day, e: DayEvent): void {
  const m = d.moment;
  if (!m || (e.type !== 'put' && e.type !== 'took')) return;
  const mine = e.type === 'put' || e.why === 'you';
  const j = jobOf(d, m.who);
  const open = d.t >= m.at;
  if (m.kind === 'still' && mine && open && j) {
    fail(d, j);
    over(d, false);
  } else if (m.kind === 'foe' && m.who === 'hoshino' && e.type === 'put' && open) gift(d, 'hoshino', -1);
  else if (m.kind === 'says' && e.type === 'put' && e.id === m.targets[0] && e.dir === m.dir) {
    if (m.hat) tick(d, m.who);
    else if (j) fail(d, j);
    over(d, m.hat);
  } else if (m.kind === 'grace' && e.type === 'took' && m.targets.includes(e.id)) {
    if (e.why === 'you' && j) {
      fail(d, j);
      over(d, false);
    } else if (!m.targets.some((id) => d.pos[id])) {
      // It ended by itself. He says amen a bit early.
      tick(d, m.who);
      over(d, true);
    }
  }
}

/** Presses something in the middle window. Returns false if there's nothing there to press. */
export function answer(d: Day, c: Extract<Command, { type: 'answer' }>): boolean {
  const m = d.moment;
  if (d.phase !== 'market' || m?.kind !== 'offer') return false;
  const { who } = m;
  if (who === 'church' || who === 'bay') {
    // You have to have a chip to give.
    if (d.hand < 1) return false;
    over(d, true);
    gift(d, who, -1);
    gift(d, who, 3);
    return true;
  }
  if (who === 'council' && m.version === 1) {
    // In triplicate.
    if (++m.done < 3) return true;
  } else if (c.n !== m.answer) {
    over(d, false);
    return true;
  }
  over(d, true);
  gift(d, who, 2);
  return true;
}

/* ---------- every tenth of a second ---------- */

export function stepMissions(d: Day, till: Till): void {
  cats(d);
  const m = d.moment;
  if (m) {
    if (m.kind === 'drill' && !held(d).length) {
      // All home. From his fourth visit, that's only half of it.
      if (twisted(d, 'thrupp') && d.hand >= 2) {
        d.moment = { ...m, kind: 'charge', from: d.t, at: d.t, until: d.t + 6 };
        d.events.push({ type: 'moment', m: { ...d.moment } });
      } else {
        tick(d, m.who);
        over(d, true);
      }
    } else if (m.kind === 'charge' && held(d).length >= 2) {
      tick(d, m.who);
      over(d, true);
    } else if (d.t >= m.until) finish(d, m, till);
    return;
  }
  const q = d.queue[0];
  if (!q || d.t < q.at || d.t > d.setup.seconds - 7) return;
  // It waits for a gap, so it's never one thing too many. A whistle doesn't.
  if (d.setup.asks < 3 && full(d)) return;
  const next = open(d, q);
  if (!next) {
    // Nowhere for it to happen yet. Let somebody else go first.
    d.queue.push(d.queue.shift()!);
    d.queue.forEach((x) => (x.at = Math.max(x.at, d.t + 1)));
    return;
  }
  d.queue.shift();
  d.moment = next;
  d.events.push({ type: 'moment', m: { ...next } });
}

function finish(d: Day, m: Moment, till: Till): void {
  const j = jobOf(d, m.who);
  switch (m.kind) {
    case 'still':
    case 'grace':
      tick(d, m.who);
      return over(d, true);
    case 'says':
      // Nothing, when he'd no hat on, was exactly right.
      if (!m.hat) tick(d, m.who);
      else if (j) fail(d, j);
      return over(d, !m.hat);
    case 'drill':
    case 'charge':
      if (j) fail(d, j);
      return over(d, false);
    case 'offer':
      return over(d, false);
    case 'foe':
      return over(d, land(d, m, till));
  }
}

/** A cat sits where it likes. Keep it company for long enough in all, and it'll tell her so. */
function cats(d: Day): void {
  const j = jobOf(d, 'pellow');
  if (!d.cats.length || !j) return;
  if (d.t < Math.max(6, d.setup.wild - 8)) return;
  d.cats.forEach((c, i) => {
    if (d.t < c.until) return;
    const others = d.cats.filter((_, k) => k !== i).map((x) => x.id);
    c.id =
      pick(
        d.side,
        up(d).filter((id) => id !== c.id && !others.includes(id)),
      ) ?? c.id;
    c.until = d.t + secs(d, 'pellow') * (0.8 + rnd(d.side) * 0.4);
    d.events.push({ type: 'cat', id: c.id });
  });
  if (d.cats.every((c) => d.pos[c.id])) {
    j.have += TICK;
    if (j.have >= j.need) {
      keep(d, j);
      d.cats = [];
    }
  }
}

/* ---------- Vane, trading against you ---------- */

/** He sees what's starting when you do, and he's only so good. His bets are there to see. */
export function rivalBets(d: Day, id: StandId, dir: Dir | 0): void {
  const r = d.rival;
  if (!r || !dir || r.hand < 1 || r.pos[id]) return;
  const n = Math.min(r.hand, r.hand > 4 ? 2 : 1);
  r.hand -= n;
  r.pos[id] = { dir: (rnd(d.side) < r.skill ? dir : -dir) as Dir, n, at: d.stands[id].price };
}
/** When a stall's about to turn on him, he gets out, if he's noticed. He only looks once. */
export function rivalWatches(d: Day): void {
  if (!d.rival) return;
  for (const id of d.board) {
    const p = d.rival.pos[id];
    if (!p) continue;
    const t = tell(d, id);
    if (!t.ask || t.next !== -p.dir) p.seen = false;
    else if (!p.seen) {
      p.seen = true;
      if (rnd(d.side) < d.rival.skill) rivalTakes(d, id);
    }
  }
}
export function rivalTakes(d: Day, id: StandId): void {
  const p = d.rival?.pos[id];
  if (!p) return;
  const raw = p.n * Math.max(0, 1 + p.dir * (d.stands[id].price / p.at - 1) * TUNING.swing);
  d.rival!.hand += p.n + Math.trunc(raw - p.n);
  delete d.rival!.pos[id];
}
export const rivalHas = (d: Day): number =>
  d.rival ? d.rival.hand + Object.values(d.rival.pos).reduce((n, p) => n + p!.n, 0) : 0;

/** The bell. Whatever's still open is settled now. */
export function settleJobs(d: Day): void {
  for (const id of d.board) rivalTakes(d, id);
  if (d.moment) over(d, false);
  d.queue = [];
  const had = d.hand;
  for (const j of d.jobs.filter((x) => x.status === 'open'))
    if (j.kind === 'duel' && had > d.rival!.hand) keep(d, j);
    else fail(d, j);
  // Vane doubles your best win of the day, if he's decided he likes you.
  const best = d.calls.best;
  if (friend(d, 'vane') && best) gift(d, 'vane', Math.min(5, best.gain), best.id);
}
