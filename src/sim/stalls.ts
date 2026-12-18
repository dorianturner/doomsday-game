/**
 * How each of the seven stalls behaves. One promise runs through all of them:
 *
 *   Nothing changes without being seen coming, for at least TUNING.warn seconds, and what you see is always true.
 *
 * So whatever is going to happen is decided first, then shown, and only then done. What makes the pit hard is that there are
 * seven of them. day.ts decides when a round starts.
 */
import { MIRACLE_BUILD, PROPS, SUED, RAIL_GAP, RAIL_RUNS, TUNING, type StandId } from './content';
import { pick, rnd } from './rng';
import type { Day, Dir, Stand, Why } from './types';

export const TICK = 0.1;
export interface Hands {
  /** Ends the round after its last payable move. */
  settle(d: Day, s: Stand, why: Why): void;
}
/** What a careful player can see, in words. For robots, tests and screen readers. The picture must show all of it. */
export interface Told {
  clue: string;
  /** Which way it's about to go. 0 if it isn't about to do anything. */
  next: Dir | 0;
  /** It wants a decision from you. Its window lights up. */
  ask: boolean;
  /** How far through it is, 0 to 1. */
  strain: number;
}
interface Stall {
  begin(d: Day, s: Stand): void;
  live(d: Day, s: Stand, h: Hands): void;
  dark?(d: Day, s: Stand, h: Hands): void;
  tell(d: Day, s: Stand): Told;
}

const { warn: WARN } = TUNING;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const smooth = (u: number): number => (1 - Math.cos(Math.PI * clamp(u))) / 2;
// All deadlines are on the simulation clock, including at floating-point boundaries.
export const afterTicks = (d: Day, seconds: number) => Math.round((d.t + seconds) * 10) / 10;
const beat = (d: Day, s: Stand, what: string, dir: Dir | 0 = 0): void =>
  void d.events.push({ type: 'beat', id: s.id, what, dir });
// The same signed movement drives both price and chips. A separate key keeps
// interventions independent of the tide, burn or act they interrupt.
export function move(d: Day, s: Stand, base: number, part: string, disaster = false) {
  if (!base) return;
  s.price *= Math.exp(base * (s.id === 'harbour' ? 0.2 : 0.1));
  d.moves.push({ id: s.id, key: s.id + ':' + s.rounds + ':' + part, base, disaster });
}
export function intervene(d: Day, s: Stand, base: number, what: string) {
  d.shocks.push(s.id);
  move(d, s, base, what + d.t, true);
  beat(d, s, what, Math.sign(base) as Dir);
}

export function stopAndLook(d: Day, s: Stand, next: Dir) {
  s.n.still = afterTicks(d, WARN);
  s.n.next = next;
  s.rounds++;
  beat(d, s, 'stops');
}
export const height = (d: Day, s: Stand): number => {
  const u = s.n.len ? smooth((d.t - s.n.at) / s.n.len) : 1;
  return s.n.dir > 0 ? u : 1 - u;
};
export function stepHarbour(d: Day, s: Stand) {
  if (s.n.still && d.t >= s.n.still) {
    Object.assign(s.n, { still: 0, dir: s.n.next, at: d.t, len: 3.6 });
    s.since = d.t;
    beat(d, s, 'tide', s.n.dir as Dir);
  } else if (s.n.len) {
    const elapsed = d.t - s.n.at;
    move(d, s, 2 * s.n.dir * (smooth(elapsed / s.n.len) - smooth((elapsed - TICK) / s.n.len)), 'tide');
    if (elapsed >= s.n.len - 1e-8) {
      s.n.len = 0;
      d.finished.push(s.id);
    }
  }
}

/* ---------- The other six ---------- */

const STALLS: Record<Exclude<StandId, 'harbour'>, Stall> = {
  candle: {
    begin(d, s) {
      s.n.full = s.n.wax = s.n.wax ?? 8;
    },
    live(d, s, h) {
      if (s.n.duck) {
        if (d.t < s.n.duck) return;
        if (s.n.dying) {
          move(d, s, -4, 'out', true);
          d.finished.push(s.id);
          beat(d, s, 'out', -1);
          h.settle(d, s, 'burst');
          s.phase = 'dark';
          s.n.relight = afterTicks(d, 5.2);
          return;
        }
        s.n.duck = 0;
        move(d, s, 1, 'caught');
        beat(d, s, 'caught', 1);
        return;
      }
      const before = 1 - s.n.wax / s.n.full;
      s.n.wax = Math.max(0, Math.round((s.n.wax - TICK) * 10) / 10);
      const u = 1 - s.n.wax / s.n.full;
      // The final third of the wax is worth more than the first half.
      move(d, s, u + 2 * u * u - (before + 2 * before * before), 'burn');
      if (!s.n.wax || (s.n.leanAt && s.n.wax <= s.n.leanAt)) {
        s.n.dying = s.n.wax ? 0 : 1;
        s.n.leanAt = 0;
        s.n.duck = afterTicks(d, WARN);
        beat(d, s, s.n.dying ? 'sinks' : 'leans');
      }
    },
    dark(d, s, h) {
      if (d.t <= s.n.relight - WARN + 1e-8) move(d, s, -TICK / 2.6, 'slide');
      if (Math.abs(d.t - (s.n.relight - WARN)) < 1e-8) d.finished.push(s.id);
      if (d.t < s.n.relight) return;
      move(d, s, 2, 'relit');
      d.finished.push(s.id);
      beat(d, s, 'relit', 1);
      h.settle(d, s, 'good');
    },
    tell(d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      if (s.phase === 'dark') {
        const soon = d.t >= s.n.relight - WARN - 1e-8;
        return { clue: soon ? 'A match' : 'Out', next: soon ? 1 : -1, ask: soon, strain: 0.4 };
      }
      const duck = s.phase === 'live' && s.n.duck > 0;
      return {
        clue: !on ? 'Waiting for a new candle' : duck ? (s.n.dying ? 'Sinking' : 'Leaning') : 'Burning',
        next: duck ? (s.n.dying ? -1 : 1) : on ? 1 : 0,
        ask: s.phase === 'gather' || duck,
        strain: on ? 1 - clamp(s.n.wax / s.n.full) : 0,
      };
    },
  },

  lemon: {
    begin(d, s) {
      const p =
        PROPS.find((q) => q.id === s.s.prop) ??
        pick(
          d,
          PROPS.flatMap((q) => Array<typeof q>(q.often).fill(q)),
        );
      s.s.prop = p.id;
      s.n.wait = 1.4;
      s.n.by = p.by;
      const intended = s.s.target as StandId;
      s.s.target =
        p.id === 'suit' && intended && d.board.includes(intended) && intended !== 'lemon'
          ? intended
          : p.id === 'suit'
            ? (pick(
                d,
                d.board.filter((id) => id !== 'lemon'),
              ) ?? '')
            : '';
    },
    live(d, s, h) {
      move(d, s, s.n.by, 'pip', s.n.by < 0);
      if (s.s.target) intervene(d, d.stands[s.s.target as StandId], SUED, 'sued');
      d.finished.push(s.id);
      beat(d, s, s.s.prop, s.n.by > 0 ? 1 : -1);
      h.settle(d, s, s.n.by < 0 ? 'burst' : 'good');
    },
    tell(_d, s) {
      const p = PROPS.find((q) => q.id === s.s.prop);
      const on = (s.phase === 'gather' || s.phase === 'live') && Boolean(p);
      return {
        clue: on ? `${p!.clue}${s.s.target ? `, over ${s.s.target}` : ''}` : 'Open for business',
        next: on ? ((p!.by > 0 ? 1 : -1) as Dir) : 0,
        ask: on,
        strain: on ? 0.5 : 0,
      };
    },
  },

  miracle: {
    begin(d, s) {
      s.n.heaven ??= rnd(d) < 0.5 ? 1 : 0;
      s.n.crowd ??= rnd(d) < 0.5 ? 1 : -1;
      s.n.act = 0;
    },
    live(d, s, h) {
      if (!s.n.act) {
        s.n.act = 1;
        beat(d, s, 'expectation', s.n.crowd as Dir);
        return;
      }
      if (s.n.act === 1) {
        const elapsed = d.t - s.since;
        move(
          d,
          s,
          2 * s.n.crowd * (smooth(elapsed / MIRACLE_BUILD) - smooth((elapsed - TICK) / MIRACLE_BUILD)),
          'crowd',
        );
        if (elapsed < MIRACLE_BUILD - 1e-8) return;
        d.finished.push(s.id);
        s.n.act = 2;
        s.n.reveal = afterTicks(d, WARN);
        beat(d, s, 'curtain');
        return;
      }
      if (d.t < s.n.reveal) return;
      d.finished.push(s.id);
      move(d, s, s.n.heaven ? 3 : -3, 'reveal', !s.n.heaven);
      beat(d, s, s.n.heaven ? 'miracle' : 'flop', s.n.heaven ? 1 : -1);
      h.settle(d, s, s.n.heaven ? 'good' : 'burst');
    },
    tell(d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      if (!on) return { clue: 'Having a sit down', next: 0, ask: false, strain: 0 };
      const reveal = s.n.act === 2;
      return {
        clue: reveal
          ? s.n.heaven
            ? 'Wings and a halo'
            : 'Horns and hellfire'
          : s.n.crowd > 0
            ? 'Hands raised'
            : 'Arms folded',
        next: (reveal ? (s.n.heaven ? 1 : -1) : s.n.crowd) as Dir,
        ask: s.phase === 'gather' || reveal,
        strain: reveal ? 1 : s.phase === 'live' ? clamp((d.t - s.since) / MIRACLE_BUILD) : 0,
      };
    },
  },

  lifeboat: {
    begin(d, s) {
      s.n.cap = 12;
      s.n.aboard ??= 4;
      s.s.queue ??= pick(d, ['323', '233', '324', '234', '320', '230']);
      s.n.queueAt = 0;
      s.n.stands = 0;
      queueUp(d, s);
      s.n.next = afterTicks(d, 3.8);
    },
    live(d, s, h) {
      if (d.t < s.n.next) return;
      if (s.n.stands) return sink(d, s, h, 'stood');
      const room = s.n.cap - s.n.aboard;
      if (s.n.weight > room) return sink(d, s, h, 'heavy');
      s.n.boarded = s.n.weight;
      s.n.boardedAt = d.t;
      s.n.aboard += s.n.weight;
      move(d, s, s.n.aboard === s.n.cap ? 2 : 1, 'group' + s.n.queueAt);
      d.finished.push(s.id);
      beat(d, s, 'aboard', 1);
      if (s.n.aboard === s.n.cap) {
        beat(d, s, 'sails', 1);
        return h.settle(d, s, 'good');
      }
      queueUp(d, s);
      if (s.n.stands) beat(d, s, 'stands');
      s.n.next = afterTicks(d, 3.4);
    },
    tell(_d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      const room = s.n.cap - s.n.aboard;
      const bad = on && (s.n.stands > 0 || s.n.weight > room);
      return {
        clue: on
          ? s.n.stands
            ? 'Somebody’s standing up'
            : `${s.n.weight} getting on, ${room} seats left`
          : 'A new boat’s coming',
        next: on ? (bad ? -1 : 1) : 0,
        ask: on && (s.phase === 'gather' || bad || s.n.weight === room),
        strain: on ? clamp(s.n.aboard / s.n.cap) : 0,
      };
    },
  },

  land: {
    begin(d, s) {
      // A whole train order is chosen before the first warning; the drawing shows all of it.
      s.s.trains = RAIL_RUNS.includes(s.s.trains) ? s.s.trains : pick(d, RAIL_RUNS);
      s.n.train = 0;
      s.n.next = afterTicks(d, RAIL_GAP);
    },
    live(d, s, h) {
      if (d.t < s.n.next) return;
      const dir: Dir = s.s.trains[s.n.train] === '+' ? 1 : -1;
      move(d, s, dir * 2, 'train' + s.n.train);
      beat(d, s, dir > 0 ? 'arrives' : 'departs', dir);
      d.finished.push(s.id);
      s.n.train++;
      if (s.n.train === s.s.trains.length) return h.settle(d, s, 'end');
      s.n.next = afterTicks(d, RAIL_GAP);
    },
    tell(d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      const next = on ? (s.s.trains[s.n.train] === '+' ? 1 : -1) : 0;
      const order = on
        ? s.s.trains
            .slice(s.n.train)
            .split('')
            .map((c) => (c === '+' ? 'arrival' : 'departure'))
            .join(', ')
        : '';
      return {
        clue: on ? `Next: ${order}` : 'Waiting for trains',
        next: next as Dir | 0,
        ask: on && d.t >= s.n.next - WARN - 1e-8,
        strain: on ? clamp(s.n.train / s.s.trains.length) : 0,
      };
    },
  },

  machine: {
    begin(d, s) {
      const source = s.s.copy as StandId;
      s.n.flip ??= rnd(d) < 0.5 ? 1 : 0;
      s.n.dir = tell(d, source).next * (s.n.flip ? -1 : 1);
    },
    live(d, s, h) {
      if (!d.finished.includes(s.s.copy as StandId)) return;
      move(d, s, 2 * s.n.dir, 'print');
      d.finished.push(s.id);
      beat(d, s, 'print', s.n.dir as Dir);
      h.settle(d, s, 'end');
    },
    tell(_d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      return {
        clue: on ? `${s.n.flip ? 'Inverting' : 'Copying'} ${s.s.copy}` : 'Out of paper',
        next: on ? (s.n.dir as Dir) : 0,
        ask: on,
        strain: on ? 0.5 : 0,
      };
    },
  },
};

/* ---------- helpers for the six ---------- */

function queueUp(_d: Day, s: Stand) {
  const group = Number(s.s.queue[s.n.queueAt++] ?? 4);
  s.n.stands = group === 0 ? 1 : 0;
  s.n.weight = group;
}
function sink(d: Day, s: Stand, h: Hands, why: string): void {
  s.s.went = why;
  d.finished.push(s.id);
  beat(d, s, why, -1);
  move(d, s, -4, 'sink', true);
  h.settle(d, s, 'burst');
}
/* ---------- what day.ts calls ---------- */

export const gatherFor = (s: Stand): number => TUNING.gather + (s.n.wait || 0);

export function begin(d: Day, s: Stand): void {
  if (s.id !== 'harbour') STALLS[s.id].begin(d, s);
}
export function live(d: Day, s: Stand, h: Hands): void {
  if (s.id !== 'harbour') STALLS[s.id].live(d, s, h);
}
export function dark(d: Day, s: Stand, h: Hands): void {
  if (s.id !== 'harbour') STALLS[s.id].dark?.(d, s, h);
}

export function tell(d: Day, id: StandId): Told {
  const s = d.stands[id];
  if (id !== 'harbour') return STALLS[id].tell(d, s);
  const still = s.n.still > 0;
  const moving = !!s.n.len;
  return {
    clue: still
      ? 'Stopped, and looking ' + (s.n.next > 0 ? 'up' : 'down')
      : s.n.dir > 0
        ? moving
          ? 'Standing up'
          : 'Up'
        : moving
          ? 'Sitting down'
          : 'Down',
    next: (still ? s.n.next : moving ? s.n.dir : 0) as Dir | 0,
    ask: still,
    strain: height(d, s),
  };
}

/** Is this stall asking you something right now? Its window lights up when it is. */
export const asks = (d: Day, id: StandId): boolean => tell(d, id).ask;
