/**
 * Everything that happens on top of the market: what each client asks of you, the one thing last night's company wants, and what
 * the people you've let down too often do about it. None of it touches a price unless somebody has said they're coming.
 *
 * Moments come one at a time, so nobody's can get in the way of anybody else's. And nothing here ever stops you cashing out.
 */
import { DUD, STILL, plateValue, instalment, MISSIONS, TUNING, type StandId } from './content';
import { demand } from './press';
import { pick, rnd, shuffle } from './rng';
import { TICK, intervene, tell, afterTicks } from './stalls';
import type { ClientId, Command, Day, DayEvent, Dir, Job, Moment } from './types';

const { warn: WARN } = TUNING;
const up = (d: Day): StandId[] => d.board;
const held = (d: Day): StandId[] => d.board.filter((id) => d.pos[id]);
const secs = (who: ClientId): number => MISSIONS[who].secs;
export const friend = (d: Day, who: ClientId): boolean => d.setup.friends.includes(who);

/* ---------- before the bell ---------- */

export function arrange(d: Day): void {
  const { setup } = d;
  d.jobs = setup.jobs.map((j) => {
    const { need, tries } = MISSIONS[j.client];
    return { ...j, earned: 0, status: 'open', have: 0, need, missed: 0, spare: tries - need };
  });
  const list: Day['queue'] = [];
  for (const j of d.jobs) {
    if (j.kind === 'cat') d.cats.push({ id: 'harbour', until: 0 });
    for (let i = 0; i < j.need + j.spare; i++) if (j.kind !== 'cat') list.push({ kind: j.kind, who: j.client, at: 0 });
  }
  for (const who of shuffle(d.side, setup.foes).slice(0, 2)) list.push({ kind: 'foe', who, at: 0 });
  // The first few things on any day are only the market. After that they're spread out to the end.
  const from = setup.visitorsAt ?? 12;
  const mixed = shuffle(d.side, list);
  // They rang this morning, so it comes in the first half, and there's time for a second go.
  if (setup.task) {
    d.task = { who: setup.task, status: 'open', goes: 2 };
    mixed.splice(Math.floor((rnd(d.side) * (mixed.length + 1)) / 2), 0, { kind: 'offer', who: setup.task, at: 0 });
  }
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
  d.events.push({ type: 'job', job: { ...j } });
  demand(d, j);
}
function fail(d: Day, j: Job): void {
  j.status = 'broken';
  j.owed = Math.max(0, j.costs - d.hand);
  j.costs = Math.min(j.costs, d.hand);
  d.hand -= j.costs;
  d.queue = d.queue.filter((q) => q.who !== j.client || q.kind === 'foe');
  d.events.push({ type: 'job', job: { ...j } });
  demand(d, j);
}
/** Once more missed. You're allowed as many as it says. */
function miss(d: Day, who: Moment['who']): void {
  const j = jobOf(d, who);
  if (j && ++j.missed > j.spare) fail(d, j);
}
function pay(d: Day, j: Job, n: number) {
  if (!n) return;
  j.earned += n;
  d.hand += n;
  d.events.push({ type: 'tip', who: j.client, n });
}

/** The press that breaks a hold forfeits only this window's match. */
export function matchWin(d: Day, n: number) {
  const m = d.moment;
  if (!m || n <= 0 || d.t <= m.at) return;
  if (m.kind === 'still') m.pending = (m.pending ?? 0) + STILL * n;
}

/** Once more done. */
function tick(d: Day, who: Moment['who']): void {
  const j = jobOf(d, who);
  if (!j) return;
  pay(d, j, j.kind === 'says' ? instalment(d.board.length) : (d.moment?.pending ?? 0));
  if (++j.have < j.need) return;
  keep(d, j);
  // He's happy. He won't ask again.
  d.queue = d.queue.filter((q) => q.who !== who || q.kind === 'foe');
}
function over(d: Day, good: boolean): void {
  const m = d.moment!;
  d.moment = null;
  // A breath before the next one.
  const next = d.queue[0];
  if (next) for (const q of d.queue) q.at = Math.max(q.at, d.t + 1.2);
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

function copyWindow(d: Day, id: StandId) {
  const s = d.stands[id];
  if (!tell(d, id).next) return 0;
  switch (id) {
    case 'land':
    case 'lifeboat':
      return s.n.next - d.t;
    case 'lemon':
      return s.phase === 'gather' ? s.since + TUNING.gather + s.n.wait - d.t : 0;
    case 'harbour':
      return s.n.still ? s.n.still + 3.6 - d.t : 0;
    default:
      return 0;
  }
}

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
    answer: 0,
    done: 0,
    pictures: [],
  };
  switch (q.kind) {
    case 'still':
      m.at = d.t + WARN;
      m.until = m.at + secs('hoshino');
      return m;
    case 'says': {
      // Tip only at the very start of a warning. Never point into a lawsuit.
      const choices = d.board.filter(
        (id) =>
          d.lit[id] === d.t &&
          tell(d, id).next &&
          !(d.stands.lemon?.phase === 'gather' && d.stands.lemon.s.target === id),
      );
      if (!choices.length) return null;
      const fresh = choices.filter((id) => d.pos[id]?.dir !== tell(d, id).next);
      const id = pick(d.side, fresh.length ? fresh : choices)!;
      const dir = tell(d, id).next;
      m.targets = [id];
      m.dir = dir;
      m.until = d.t + secs('pip');
      return m;
    }
    case 'race': {
      // Copy one posted order. The copied bet resolves independently of a
      // subsequent switch, cash-out, lawyer or last-gasp Harbour reversal.
      const choices = up(d).filter((id) => copyWindow(d, id) >= secs('vane') + WARN - 1e-8);
      const id = pick(d.side, choices);
      if (!id) return null;
      m.targets = [id];
      m.at = afterTicks(d, secs('vane'));
      m.until = afterTicks(d, copyWindow(d, id));
      m.answer = tell(d, id).next;
      return m;
    }
    case 'grace': {
      m.until = afterTicks(d, secs('crumb'));
      m.at = afterTicks(d, secs('crumb') - WARN);
      m.done = plateValue(0);
      return m;
    }
    case 'drill':
      if (!held(d).length) return null;
      m.until = d.t + secs('thrupp');
      return m;
    case 'offer':
      m.until = d.t + 7;
      if (q.who === 'machine') {
        m.pictures = shuffle(d.side, d.board).slice(0, 4);
        for (const id of ['lifeboat', 'land', 'miracle', 'machine'] as const)
          if (m.pictures.length < 4 && !m.pictures.includes(id)) m.pictures.push(id);
        m.answer = Math.floor(rnd(d.side) * 4);
      }
      return m;
    case 'foe':
      return foe(d, m);
    default:
      return null;
  }
}

function foe(d: Day, m: Moment): Moment | null {
  const own = held(d)[0];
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
      m.targets = up(d).filter((id) => id !== 'lemon' && d.stands[id].mobs > 0);
      if (!m.targets.length) return null;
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
function land(d: Day, m: Moment): boolean {
  if (m.who === 'hoshino') return true;
  for (const id of m.targets) {
    if (m.who === 'pellow') {
      if (d.pos[id]) gift(d, 'pellow', -1, id);
    } else {
      const size = m.who === 'pip' ? 1 : m.who === 'vane' ? 2 : 3;
      intervene(d, d.stands[id], size * (m.who === 'vane' ? m.dir : -1), m.who);
    }
  }
  return !m.targets.some((id) => d.pos[id]);
}

/** Only a change of position counts as a press. Reversals are one change. */
export function noticed(d: Day, e: DayEvent) {
  const m = d.moment;
  if (!m || (e.type !== 'put' && e.type !== 'took')) return;
  const j = jobOf(d, m.who);
  if (m.kind === 'still' && d.t >= m.at && j) {
    miss(d, j.client);
    over(d, false);
  } else if (m.kind === 'foe' && m.who === 'hoshino' && e.type === 'put' && d.t >= m.at) gift(d, 'hoshino', -1);
  else if (m.kind === 'drill' && e.type === 'took') {
    if (m.targets.includes(e.id) && !m.pictures.includes(e.id)) {
      m.pictures = [...m.pictures, e.id];
      m.pending = (m.pending ?? 0) + instalment(d.board.length);
    }
    m.done++;
    if (!held(d).length) {
      tick(d, m.who);
      over(d, true);
    }
  } else if (m.targets.includes(e.id)) {
    if (e.type === 'put' && m.kind === 'says' && e.dir === m.dir) {
      tick(d, m.who);
      over(d, true);
    }
  }
}

/** Presses something in the middle window. Returns false if there's nothing there to press. */
export function answer(d: Day, c: Extract<Command, { type: 'answer' }>): boolean {
  const m = d.moment;
  if (d.phase !== 'market') return false;
  if (m?.kind === 'grace' && c.n === 0) {
    m.pending = m.done;
    tick(d, m.who);
    over(d, true);
    return true;
  }
  if (m?.kind !== 'offer') return false;
  const { who } = m;
  if (who === 'church' || who === 'bay') {
    // You have to have a chip to give.
    if (d.hand < 1) return false;
    over(d, true);
    gift(d, who, -1);
    gift(d, who, 3);
  } else if (who === 'council') {
    // In triplicate.
    if (++m.done < 3) return true;
    over(d, true);
    gift(d, who, 2);
  } else if (c.n !== m.answer) {
    over(d, false);
    again(d);
    return true;
  } else {
    over(d, true);
    gift(d, who, 2);
  }
  if (d.task) d.task.status = 'kept';
  return true;
}
/** They'll ask once more. After that they do it themselves. */
function again(d: Day): void {
  const { task } = d;
  if (!task || task.status !== 'open') return;
  if (--task.goes > 0) d.queue.push({ kind: 'offer', who: task.who, at: d.t + 12 });
  else task.status = 'missed';
}

/* ---------- every tenth of a second ---------- */

export function stepMissions(d: Day, active: (day: Day, id: StandId) => boolean): void {
  cats(d);
  const m = d.moment;
  if (m) {
    if (m.kind === 'grace') m.done = plateValue(d.t - m.from);
    if (m.kind === 'race' && !m.dir && d.t >= m.at) {
      const id = m.targets[0];
      m.dir = d.pos[id]?.dir ?? 0;
      if (!m.dir) {
        miss(d, m.who);
        return over(d, false);
      }
      d.events.push({ type: 'copied', id, dir: m.dir });
    }
    if (m.kind === 'drill' && !held(d).length) {
      tick(d, m.who);
      over(d, true);
    } else if (m.kind === 'says' && d.pos[m.targets[0]]?.dir === m.dir) {
      tick(d, m.who);
      over(d, true);
    } else if (d.t >= m.until) finish(d, m);
    return;
  }
  // A waiting visitor (for example Vane between warnings) cannot hold up another.
  if (d.resting) return;
  for (const q of d.queue) {
    if (d.t < q.at) continue;
    const next = open(d, q);
    if (!next || next.until > d.setup.seconds) continue;
    d.queue.splice(d.queue.indexOf(q), 1);
    if (next.kind === 'drill') next.targets = held(d).filter((id) => active(d, id));
    d.moment = next;
    d.events.push({ type: 'moment', m: { ...next } });
    if (next.kind === 'says' && d.pos[next.targets[0]]?.dir === next.dir) {
      tick(d, next.who);
      over(d, true);
    }
    return;
  }
}

function finish(d: Day, m: Moment): void {
  switch (m.kind) {
    case 'race': {
      const good = !!m.dir && m.dir !== m.answer;
      if (good) {
        m.pending = DUD;
        tick(d, m.who);
      } else {
        if (m.dir) gift(d, 'vane', -3, m.targets[0]);
        miss(d, m.who);
      }
      return over(d, good);
    }
    case 'still':
      tick(d, m.who);
      return over(d, true);
    case 'grace':
    case 'says':
    case 'drill':
      miss(d, m.who);
      return over(d, false);
    case 'offer':
      over(d, false);
      return again(d);
    case 'foe':
      return over(d, land(d, m));
  }
}

/** A cat sits where it likes. Keep it company for long enough in all, and it'll tell her so. */
function cats(d: Day): void {
  const j = jobOf(d, 'pellow');
  if (!d.cats.length || !j) return;
  if (d.t < (d.setup.catAt ?? 6)) return;
  d.cats.forEach((c) => {
    if (d.t < c.until) return;
    c.id =
      pick(
        d.side,
        up(d).filter((id) => id !== c.id),
      ) ?? c.id;
    c.until = d.t + secs('pellow') * (0.8 + rnd(d.side) * 0.4);
    d.events.push({ type: 'cat', id: c.id });
  });
  if (d.cats.every((c) => d.pos[c.id])) {
    j.have = Math.round((j.have + TICK) * 10) / 10;
    if (j.have % 5 === 0) pay(d, j, instalment(d.board.length));
    if (j.have >= j.need) {
      keep(d, j);
      d.cats = [];
    }
  }
}

/** The bell. Whatever's still open is settled now. */
export function settleJobs(d: Day): void {
  if (d.moment) over(d, false);
  for (const j of d.jobs.filter((x) => x.status === 'open'))
    // If they never got round to asking, that isn't your fault. You did have to turn up, though.
    if (
      j.kind !== 'cat' &&
      Object.keys(d.results).length &&
      j.need - j.have <= d.queue.filter((q) => q.kind === j.kind).length
    ) {
      // Forgive a missed appointment without handing out an unearned fee.
      if (!j.have) j.pays = 0;
      keep(d, j);
    } else fail(d, j);
  if (d.task?.status === 'open') d.task.status = 'missed';
  d.queue = [];
  // Vane doubles your best win of the day, if he's decided he likes you.
  const best = d.calls.best;
  if (friend(d, 'vane') && best) gift(d, 'vane', Math.min(5, best.gain), best.id);
}
