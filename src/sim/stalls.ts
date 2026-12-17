/**
 * How each of the seven stalls behaves. One promise runs through all of them:
 *
 *   Nothing changes without being seen coming, for at least TUNING.warn seconds, and what you see is always true.
 *
 * So whatever is going to happen is decided first, then shown, and only then done. What makes the pit hard is that there are
 * seven of them. day.ts decides when a round starts.
 */
import { MIRACLES, MIRACLE_BUILD, PICTURES, PROPS, RAIL_GAP, RAIL_RUNS, SUED, TUNING, type StandId } from './content';
import { pick, rnd } from './rng';
import type { Day, Dir, Stand, Why } from './types';

export const TICK = 0.1;
export interface Hands {
  /** Ends the round and pays everybody out at whatever the price is now. */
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
const between = (d: Day, a: number, b: number): number => a + rnd(d) * (b - a);
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const smooth = (u: number): number => (1 - Math.cos(Math.PI * clamp(u))) / 2;
/** Sends the price somewhere over a few seconds. */
const glide = (d: Day, s: Stand, to: number, len: number): void => {
  s.glide = { a: s.price, b: Math.max(5, to), at: d.t, len };
};
/** True while it is still on its way. */
const gliding = (d: Day, s: Stand): boolean => {
  const g = s.glide;
  if (!g) return false;
  const u = (d.t - g.at) / g.len;
  s.price = g.a + (g.b - g.a) * smooth(u);
  if (u < 1) return true;
  s.glide = null;
  return false;
};
/** How long a sudden move takes. Too quick to chase: you have to have been there already. */
const SNAP = 0.4;
const beat = (d: Day, s: Stand, what: string, dir: Dir | 0 = 0): void =>
  void d.events.push({ type: 'beat', id: s.id, what, dir });
/** A little restlessness, too small to win or lose you anything. */
const fidget = (d: Day, s: Stand, by = 0.006): void => void (s.price *= 1 + (rnd(d) - 0.5) * by);

/* ---------- Harbour: the tide, which is something breathing ---------- */

/**
 * It moves, it stops, it looks where it's going next, and it goes there. Sometimes it stops early, and sometimes it carries on
 * the same way, but it never moves without having looked first.
 */
function tide(d: Day, s: Stand): void {
  const size = s.n.big || d.setup.tide * between(d, 0.7, 1.3);
  const dir = s.n.next;
  // Never further than a big tide from the middle, or several in a row would run away with the price.
  const far = 100 * Math.max(s.n.big || 0, d.setup.tide * 1.5);
  s.n.dir = dir;
  s.n.a = s.price / (1 - (s.n.wave || 0));
  s.n.b = clamp(s.n.same ? s.n.a * (1 + dir * size * 0.6) : 100 * (1 + dir * size), 100 - far, 100 + far);
  s.n.at = d.t;
  // The water goes in a few seconds, and then it waits there. How often it turns is another matter.
  s.n.len = clamp(2 + d.setup.ease, 3, 4);
  s.n.turn = d.t + (s.n.want || between(d, 7, 12) * (0.65 + 0.35 * d.setup.ease) * (s.n.early || 1));
  s.n.want = 0;
  s.n.big = 0;
  s.n.still = 0;
  s.since = d.t;
  beat(d, s, 'tide', dir as Dir);
}
/** It stops, and looks. From here on you know exactly what it's going to do. */
export function stopAndLook(d: Day, s: Stand, next: Dir, len = 0, big = 0): void {
  // Told to turn while it's still on its way? Then it stops where it is.
  s.n.still = d.t + WARN;
  s.n.next = next;
  s.n.same = next === s.n.dir ? 1 : 0;
  s.n.want = len;
  s.n.big = big;
  s.n.a = s.n.b = s.price / (1 - (s.n.wave || 0));
  beat(d, s, 'stops');
}
/** It moves off quickly and settles slowly, so following it late gets you less. */
const flow = (u: number): number => 1 - (1 - clamp(u)) ** 1.8;
/** How far up it's standing: 0 is sitting, with the water over the houses, and 1 is up, with the water gone. */
export const height = (d: Day, s: Stand): number => {
  const u = flow(s.n.len ? (d.t - s.n.at) / s.n.len : 1);
  const now = s.n.still ? 1 : u;
  const to = s.n.dir > 0 ? 1 : 0;
  return s.n.same ? to : to * now + (1 - to) * (1 - now);
};
export function stepHarbour(d: Day, s: Stand): void {
  if (s.n.still) {
    if (d.t >= s.n.still) tide(d, s);
  } else if (s.n.len && d.t >= s.n.turn) {
    // It waits for a good moment. It's sitting still by then, so nobody minds.
    if (!crowded(d, 'harbour') && !s.n.sea && !d.plans.some((p) => p.id === 'harbour')) {
      stopAndLook(d, s, (rnd(d) < 0.78 ? -s.n.dir : s.n.dir) as Dir);
      s.n.early = rnd(d) < 0.3 ? between(d, 0.5, 0.75) : 1;
    }
  }
  // A wave, seen a long way off.
  if (s.n.sea) {
    if (d.t >= s.n.sea) {
      s.n.sea = 0;
      s.n.wave = 0.17;
      beat(d, s, 'wave', -1);
    }
  } else if (d.setup.wild >= 0 && d.t > d.setup.wild && !s.n.still && rnd(d) < 0.014 * TICK && !crowded(d, 'harbour')) {
    s.n.sea = d.t + WARN + 0.4;
    beat(d, s, 'swell');
  }
  s.n.wave = (s.n.wave || 0) * 0.985;
  const u = flow(s.n.len ? (d.t - s.n.at) / s.n.len : 0);
  const level = s.n.still ? s.n.a : s.n.a + (s.n.b - s.n.a) * u;
  s.price = level * (1 - s.n.wave) * (1 + (rnd(d) - 0.5) * 0.004);
}

/* ---------- The other six ---------- */

const STALLS: Record<Exclude<StandId, 'harbour'>, Stall> = {
  candle: {
    begin(d, s) {
      s.n.wax ??= between(d, 6, 16);
      s.n.full = s.n.wax;
      s.n.burn = [1, 1, 1.35, 1.8][s.mobs];
      s.n.grow = [0.03, 0.03, 0.042, 0.058][s.mobs];
    },
    live(d, s, h) {
      const gone = 1 - clamp(s.n.wax / s.n.full);
      // It's already gone down. Sinking means out, leaning means only a draught, and it's one or the other from the first second.
      if (s.n.duck) {
        fidget(d, s);
        if (d.t < s.n.duck) return;
        if (s.n.dying) return out(d, s, h);
        s.n.duck = 0;
        s.n.steady = d.t + 2;
        s.price *= 1.14;
        beat(d, s, 'caught', 1);
        return;
      }
      s.price *= 1 + (s.n.grow * (0.7 + 0.8 * gone) + (rnd(d) - 0.5) * 0.03) * TICK;
      s.n.wax -= s.n.burn * TICK;
      const spent = s.n.wax <= 1.2;
      const draught = d.t > (s.n.steady || d.t - 1) && !calmly(d) && rnd(d) < (0.06 + 0.12 * gone) * s.n.burn * TICK;
      if ((spent || draught) && (!crowded(d, s.id) || s.n.wax < 0.4)) {
        s.n.duck = d.t + between(d, WARN, WARN + 0.6);
        s.n.dying = spent || rnd(d) < 0.3 + 0.3 * gone ? 1 : 0;
        beat(d, s, s.n.dying ? 'sinks' : 'leans');
      }
    },
    dark(d, s, h) {
      s.price *= 1 - 0.03 * TICK;
      if (d.t < s.n.relight) return;
      s.price *= 1.2;
      beat(d, s, 'relit', 1);
      h.settle(d, s, 'good');
    },
    tell(d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      if (s.phase === 'dark') {
        const soon = d.t > s.n.relight - WARN;
        return { clue: soon ? 'A match' : 'Out', next: soon ? 1 : 0, ask: soon, strain: 0.4 };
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
      s.s.target =
        p.id === 'suit'
          ? (pick(
              d,
              up(d).filter((id) => id !== 'lemon'),
            ) ?? '')
          : '';
    },
    live(d, s, h) {
      if (!s.glide) {
        glide(d, s, s.price * (1 + s.n.by), SNAP);
        const t = s.s.target ? d.stands[s.s.target as StandId] : null;
        if (t) {
          if (t.id === 'harbour') t.n.wave = Math.max(t.n.wave || 0, SUED);
          else t.price *= 1 - SUED;
          d.events.push({ type: 'beat', id: t.id, what: 'sued', dir: -1 });
        }
        beat(d, s, s.s.prop, s.n.by > 0 ? 1 : -1);
        return;
      }
      if (!gliding(d, s)) h.settle(d, s, s.n.by < 0 ? 'burst' : 'good');
    },
    tell(_d, s) {
      const p = PROPS.find((q) => q.id === s.s.prop);
      const on = (s.phase === 'gather' || (s.phase === 'live' && !s.glide)) && Boolean(p);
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
      s.n.hard ??= Math.floor(between(d, 0, MIRACLES.length));
      s.n.wire ??= rnd(d) < 0.5 ? 1 : 0;
      s.n.crowd ??= rnd(d) < 0.5 ? 1 : -1;
      s.n.act = 0;
    },
    live(d, s, h) {
      const m = MIRACLES[s.n.hard];
      if (s.n.act === 0) {
        s.n.act = 1;
        // The crowd's posture has been visible since gather began.
        glide(d, s, s.price * (1 + s.n.crowd * (m.up * 0.6)), MIRACLE_BUILD);
        beat(d, s, 'expectation', s.n.crowd as Dir);
        return;
      }
      if (s.n.act === 1) {
        if (gliding(d, s)) return;
        s.n.act = 2;
        s.n.reveal = d.t + WARN;
        beat(d, s, 'curtain');
        return;
      }
      if (d.t < s.n.reveal) return;
      s.price *= s.n.wire ? 1 + m.up : 1 - m.down;
      beat(d, s, s.n.wire ? 'miracle' : 'flop', s.n.wire ? 1 : -1);
      h.settle(d, s, s.n.wire ? 'good' : 'burst');
    },
    tell(d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      if (!on) return { clue: 'Having a sit down', next: 0, ask: false, strain: 0 };
      const reveal = s.n.act === 2;
      const crowd = s.n.crowd > 0 ? 'Hands raised' : 'Arms folded';
      const backstage = s.n.wire ? 'a wire and a trapdoor' : 'the instructions';
      return {
        clue: `${MIRACLES[s.n.hard].name}. ${crowd}. Backstage, ${backstage}${reveal ? '. Barry raises his arms' : ''}`,
        next: (reveal ? (s.n.wire ? 1 : -1) : s.n.crowd) as Dir,
        ask: s.phase === 'gather' || reveal,
        strain: reveal ? 1 : s.phase === 'live' ? clamp((d.t - s.since) / MIRACLE_BUILD) : 0,
      };
    },
  },

  lifeboat: {
    begin(d, s) {
      s.n.cap = 12;
      s.n.aboard = Math.floor(between(d, 2, 6));
      s.n.stands = 0;
      queueUp(d, s);
      s.n.next = d.t + gatherFor(s) + WARN;
    },
    live(d, s, h) {
      fidget(d, s);
      if (d.t < s.n.next) return;
      if (s.n.stands) return sink(d, s, h, 'stood');
      const room = s.n.cap - s.n.aboard;
      // Nobody gets on at a moment that would ask too much of you.
      if (s.n.weight > room) return sink(d, s, h, 'heavy');
      s.n.aboard += s.n.weight;
      s.price *= 1 + 0.02 * s.n.weight;
      beat(d, s, 'aboard', 1);
      if (s.n.aboard === s.n.cap) {
        s.price *= 1.16;
        beat(d, s, 'sails', 1);
        return h.settle(d, s, 'good');
      }
      queueUp(d, s);
      if (crowded(d, s.id) && (s.n.weight >= s.n.cap - s.n.aboard || rnd(d) < 0.5))
        // So the one after is somebody small, who won't make any difference.
        s.n.weight = Math.min(s.n.weight, Math.max(1, s.n.cap - s.n.aboard - 1));
      else if (s.n.cap - s.n.aboard > 1 && rnd(d) < 0.1) {
        s.n.stands = 1;
        beat(d, s, 'stands');
      }
      s.n.next = d.t + WARN;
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
      s.n.next = d.t + gatherFor(s) + WARN;
    },
    live(d, s, h) {
      fidget(d, s);
      if (d.t < s.n.next) return;
      const dir: Dir = s.s.trains[s.n.train] === '+' ? 1 : -1;
      s.price *= 1 + dir * 0.18;
      beat(d, s, dir > 0 ? 'arrives' : 'departs', dir);
      s.n.train++;
      if (s.n.train === s.s.trains.length) return h.settle(d, s, 'end');
      s.n.next = d.t + RAIL_GAP;
    },
    tell(_d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      const next = on ? (s.s.trains[s.n.train] === '+' ? 1 : -1) : 0;
      const order = on ? s.s.trains.slice(s.n.train).split('').map((c) => c === '+' ? 'arrival' : 'departure').join(', ') : '';
      return {
        clue: on ? `Next: ${order}` : 'Waiting for trains',
        next: next as Dir | 0,
        ask: on,
        strain: on ? clamp(s.n.train / s.s.trains.length) : 0,
      };
    },
  },

  machine: {
    begin(d, s) {
      s.s.pic = (PICTURES.find((p) => p.id === s.s.pic) ?? pick(d, PICTURES)).id;
      s.n.line = 0;
      s.n.high = 0;
      s.n.shaky = 0;
      s.n.next = d.t + gatherFor(s) + 0.4;
      // Some it gives up on. You see its hand go first.
      s.n.quits = rnd(d) < 0.45 ? Math.floor(between(d, 2, 6)) : 99;
    },
    live(d, s, h) {
      if (s.glide) {
        gliding(d, s);
        return;
      }
      if (d.t < s.n.next) return;
      const p = PICTURES.find((q) => q.id === s.s.pic)!;
      if (s.n.shaky) {
        // Wherever the line had got to, it goes back to where it started.
        const by = s.from / s.price - 1;
        s.price = s.from;
        beat(d, s, 'scribble', by < 0 ? -1 : 1);
        return h.settle(d, s, by < 0 ? 'burst' : 'end');
      }
      if (s.n.line >= p.lines.length) {
        beat(d, s, 'signed');
        return h.settle(d, s, 'end');
      }
      const by = p.lines[s.n.line];
      s.n.line++;
      s.n.high += by;
      beat(d, s, 'line', (Math.sign(by) || 0) as Dir | 0);
      glide(d, s, s.from * Math.max(0.2, 1 + 0.055 * s.n.high), SNAP);
      // Then it lifts its pencil, and holds it where the line is going next.
      s.n.next = d.t + SNAP + WARN;
      if (s.n.line >= s.n.quits && Math.abs(s.n.high) > 1 && s.n.line < p.lines.length && !crowded(d, s.id)) {
        s.n.shaky = 1;
        beat(d, s, 'shakes');
      }
    },
    tell(_d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      const p = PICTURES.find((q) => q.id === s.s.pic);
      const by = on && p ? (s.n.shaky ? -Math.sign(s.n.high) : Math.sign(p.lines[s.n.line] ?? 0)) : 0;
      return {
        clue: !on ? 'Cleaning its brushes' : s.n.shaky ? 'Its hand’s shaking' : `Line ${s.n.line}`,
        next: by as Dir | 0,
        // Only the big ones. It draws too many lines to shout about all of them.
        ask: on && (s.n.shaky > 0 || (s.n.line > 0 && Math.abs(p?.lines[s.n.line] ?? 0) > 2)),
        strain: on ? clamp(s.n.line / 6) : 0,
      };
    },
  },
};

/* ---------- helpers for the six ---------- */

const up = (d: Day): StandId[] => d.board.slice(0, d.opened);
/** The first minute or so of the tutorial, when nothing happens that Mags hasn't planned. */
const calmly = (d: Day): boolean => d.setup.wild < 0 || d.t < d.setup.wild;

function out(d: Day, s: Stand, h: Hands): void {
  s.price *= between(d, 0.66, 0.74);
  beat(d, s, 'out', -1);
  h.settle(d, s, 'burst');
  s.phase = 'dark';
  s.from = s.price;
  s.n.relight = d.t + between(d, 4, 9);
}
/** Who's next on the steps. The tag says how many of them there are, and it's always right. */
function queueUp(d: Day, s: Stand): void {
  const room = s.n.cap - s.n.aboard;
  s.n.weight = room <= 4 && rnd(d) < 0.4 ? room : Math.floor(between(d, 1, 5));
}
function sink(d: Day, s: Stand, h: Hands, why: string): void {
  beat(d, s, why, -1);
  s.price *= 0.66;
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
  const sea = s.n.sea > 0;
  const moving = d.t < s.n.at + s.n.len;
  return {
    clue: sea
      ? 'A wave’s coming in'
      : still
        ? `Stopped, and looking ${s.n.next > 0 ? 'up' : 'down'}`
        : s.n.dir > 0
          ? moving
            ? 'Standing up'
            : 'Up'
          : moving
            ? 'Sitting down'
            : 'Down',
    next: sea ? -1 : still ? (s.n.next as Dir) : moving ? (s.n.dir as Dir) : 0,
    ask: still || sea,
    strain: height(d, s),
  };
}

/** Is this stall asking you something right now? Its window lights up when it is. */
export const asks = (d: Day, id: StandId): boolean => tell(d, id).ask;
/** True when as many stalls as you can be expected to follow are asking right now. */
export const full = (d: Day, but?: StandId): boolean =>
  up(d).filter((id) => id !== but && asks(d, id)).length >= d.setup.asks;
/** True when this would be a bad moment for anything new. */
export const crowded = (d: Day, but?: StandId): boolean =>
  !calmly(d) && ((d.setup.asks === 1 && d.t < d.breather) || full(d, but));
