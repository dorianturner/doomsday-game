/**
 * How each of the seven stalls behaves. One entry per stall: what happens when its crowd arrives, what happens every
 * tenth of a second after that, and what the player can truthfully be told. day.ts decides when a round starts.
 */
import { LOOKS, LUGGAGE, MIRACLES, PICTURES, PLACES, PROPS, RULES, TUNING, type StandId } from './content';
import { pick, rnd } from './rng';
import type { Day, Dir, Stand, Why } from './types';

export const TICK = 0.1;
export interface Hands {
  /** Ends the round and pays everybody out at whatever the price is now. */
  settle(d: Day, s: Stand, why: Why): void;
  /** Moves everything you have on one stall to another. */
  carry(d: Day, from: StandId, to: StandId): void;
}
export interface Told {
  /** What a careful player should be looking at. */
  clue: string;
  /** A true number, or the nearest thing this stall has to one. */
  odds: string;
  /** How close it is to going, 0 to 1. */
  strain: number;
  /** Where the price lands if it goes against a buyer, or against a short, right now. */
  bad: { buy: number; short: number };
  /** Someone is giving the game away. */
  hot?: boolean;
}
interface Stall {
  begin(d: Day, s: Stand): void;
  live(d: Day, s: Stand, h: Hands): void;
  dark?(d: Day, s: Stand, h: Hands): void;
  tell(d: Day, s: Stand): Told;
}

const between = (d: Day, a: number, b: number): number => a + rnd(d) * (b - a);
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const ease = (u: number): number => (1 - Math.cos(Math.PI * clamp(u))) / 2;
const law = (d: Day, s: Stand) => d.setup.laws[s.id];
const calmly = (d: Day): boolean => d.t < d.setup.safe;
/** Sends the price somewhere over a few seconds. */
const glide = (d: Day, s: Stand, to: number, len: number): void => {
  s.glide = { a: s.price, b: Math.max(5, to), at: d.t, len };
};
/** True while it is still on its way. */
const gliding = (d: Day, s: Stand): boolean => {
  const g = s.glide;
  if (!g) return false;
  const u = (d.t - g.at) / g.len;
  s.price = g.a + (g.b - g.a) * ease(u);
  if (u < 1) return true;
  s.glide = null;
  return false;
};
/** How long a sudden move takes. Too quick to chase: you have to have been there already. */
const SNAP = 0.4;
const beat = (d: Day, s: Stand, what: string, dir: Dir | 0 = 0): void =>
  void d.events.push({ type: 'beat', id: s.id, what, dir });

/* ---------- Harbour: the tide, which is something breathing ---------- */

/** Begins the next tide. It is never finished: Harbour has no rounds. */
export function nextTide(d: Day, s: Stand): void {
  const l = law(d, s);
  const size = d.setup.tide * (l === 'council' ? 0.5 : l === 'bay' ? 1.5 : 1);
  const slow = l === 'council' ? 0.5 : l === 'bay' ? 2 : 1;
  const dir = (s.n.dir = s.n.dir > 0 ? -1 : 1);
  const base = 100 * (1 - (d.setup.sink * d.t) / d.setup.seconds);
  // From wherever the water is now. A tide that's hurried along must never jump.
  s.n.a = s.n.len ? level(d, s) : s.price;
  s.n.b = base * (1 + dir * size * between(d, 0.6, 1.4));
  s.n.at = d.t;
  s.n.len = between(d, 8, 16) * slow;
  const steady = calmly(d) || (l === 'machine' && !s.n.broke);
  // Some tides have second thoughts part of the way there.
  s.n.turn = !steady && rnd(d) < 0.36 ? between(d, 0.28, 0.6) : 0;
  s.n.stop = l === 'church' && !calmly(d) && rnd(d) < 0.25 ? between(d, 0.3, 0.6) : 0;
  s.n.more = !steady && rnd(d) > TURNS ? 1 : 0;
  // In the tutorial it looks the right way for as long as it's still. After that you get a moment.
  s.n.plain = calmly(d) ? 1 : 0;
  s.n.held = 0;
  s.n.lurch = 0;
  s.since = d.t;
  beat(d, s, 'tide', dir as Dir);
}
/** How far through this tide we are, 0 to 1. */
const tideAt = (d: Day, s: Stand): number => (s.n.len ? clamp((d.t - s.n.at) / s.n.len) : 0);
/** It moves off quickly and settles slowly, so following it late gets you less. */
const flow = (u: number): number => 1 - (1 - clamp(u)) ** 1.9;
const level = (d: Day, s: Stand): number => s.n.a + (s.n.b - s.n.a) * flow(tideAt(d, s));
/** When it stops, how often it really is turning. The rest of the time it was only thinking. */
export const TURNS = 0.7;
/** Where the water is, 0 at low tide to 1 at high. */
export const water = (d: Day, s: Stand): number => {
  const u = flow(tideAt(d, s));
  return clamp(s.n.dir > 0 ? 1 - u : u);
};
/** Seconds it sits still for before anything happens. The Council's tides are half as long, so they get a bit less. In the tutorial everything stops to wait for you, so it can leave it later. */
const stillFor = (d: Day, s: Stand): number => (calmly(d) ? 1.4 : law(d, s) === 'council' ? 1.9 : 2.6);
export function stepHarbour(d: Day, s: Stand): void {
  if (!s.n.len) nextTide(d, s);
  const l = law(d, s);
  if (s.n.held > 0) {
    s.n.held -= TICK;
    s.n.at += TICK;
  } else if (s.n.stop && tideAt(d, s) >= s.n.stop) {
    s.n.stop = 0;
    s.n.held = between(d, 3, 6);
    beat(d, s, 'stopped');
  }
  // It waits its turn to stop. By then it's hardly moving, so nobody can tell.
  if (!calmly(d) && d.setup.wild && !s.n.held && !s.n.lurch) {
    const STILL = stillFor(d, s);
    const left = s.n.len - (d.t - s.n.at);
    if (left >= STILL && left - TICK < STILL && crowded(d, 'harbour')) s.n.at += TICK;
  }
  const u = tideAt(d, s);
  if (s.n.turn && u >= s.n.turn) {
    const now = level(d, s);
    // It lurches back past where it started, all at once. Whoever was riding it finds out together.
    // Never further than a big tide, or several in a row would run away with the price.
    const most = 100 * d.setup.tide * 2;
    const back = clamp(s.n.a - (s.n.b - s.n.a) * 0.4, 100 - most, 100 + most);
    const left = 0.7;
    s.n.turn = 0;
    s.n.a = now;
    s.n.b = back;
    s.n.at = d.t;
    s.n.len = left;
    s.n.lurch = 1;
    s.n.dir = -s.n.dir;
    beat(d, s, 'mind', s.n.dir as Dir);
  } else if (u >= 1 && s.n.more) {
    // It stopped, the gulls landed, and then it carried on.
    s.n.more = 0;
    s.n.a = s.n.b;
    s.n.b += s.n.dir * 100 * d.setup.tide * between(d, 0.35, 0.7) * (l === 'council' ? 0.5 : l === 'bay' ? 1.5 : 1);
    s.n.at = s.since = d.t;
    s.n.len = between(d, 3.5, 6);
    beat(d, s, 'more', s.n.dir as Dir);
  } else if (u >= 1) nextTide(d, s);
  if (l === 'machine' && !s.n.broke && s.n.fails && d.t >= s.n.fails) {
    s.n.broke = 1;
    s.n.wave = 0.26;
    beat(d, s, 'pump', -1);
  }
  const stray = l === 'machine' && !s.n.broke ? 0 : 0.022;
  if (!calmly(d) && rnd(d) < stray * TICK) {
    s.n.wave = 0.16;
    beat(d, s, 'wave', -1);
  }
  s.n.wave = (s.n.wave || 0) * 0.991;
  s.price = level(d, s) * (1 - s.n.wave) * (1 + (rnd(d) - 0.5) * 0.01);
}

/* ---------- The other six ---------- */

const STALLS: Record<Exclude<StandId, 'harbour'>, Stall> = {
  candle: {
    begin(d, s) {
      const l = law(d, s);
      // A candle somebody has told you about still keeps the law.
      s.n.wax = (s.n.wax ?? between(d, 5, 18)) * (l === 'council' ? 0.5 : l === 'church' ? 1.5 : 1);
      s.n.full = Math.max(s.n.full || 0, s.n.wax);
      s.n.burn = [1, 1, 1.7, 2.6][s.mobs];
      s.n.grow =
        [0.034, 0.034, 0.058, 0.092][s.mobs] * (l === 'council' ? 1.75 : l === 'church' ? 0.85 : l === 'bay' ? 1.2 : 1);
    },
    live(d, s, h) {
      // It climbs fastest at the end, which is when it's least safe.
      const gone = 1 - clamp(s.n.wax / s.n.full);
      s.price *= 1 + (s.n.grow * (0.6 + 0.9 * gone) + (rnd(d) - 0.5) * 0.05) * TICK;
      s.n.wax -= s.n.burn * TICK;
      if (s.n.wax <= 0) return out(d, s, h);
      if (calmly(d)) return;
      if (law(d, s) === 'church' && rnd(d) < 0.02 * TICK) return out(d, s, h);
      if (s.n.duck) {
        if (d.t < s.n.duck) return;
        s.n.duck = 0;
        s.n.steady = d.t + 1.5;
        if (rnd(d) < duckOdds(d, s)) return out(d, s, h);
        s.price *= 1.15;
        beat(d, s, 'caught', 1);
      } else if (
        d.t > (s.n.steady || 0) &&
        !crowded(d, s.id) &&
        rnd(d) < (0.1 + 0.22 * gone) * Math.sqrt(s.n.burn) * TICK
      ) {
        // The flame ducks. Sometimes that's the end of it, and sometimes it's only somebody opening a door.
        s.n.duck = d.t + between(d, 2.5, 3.3);
        s.price *= 0.96;
        beat(d, s, 'ducks');
      }
    },
    dark(d, s, h) {
      s.price *= 1 - 0.028 * TICK;
      if (d.t >= s.n.relight || rnd(d) < 0.05 * TICK) {
        s.price *= 1.2;
        beat(d, s, 'relit', 1);
        h.settle(d, s, 'good');
      }
    },
    tell(d, s) {
      const l = law(d, s);
      if (s.phase === 'dark') {
        const hot = d.t > s.n.relight - 2.6;
        return {
          clue: hot ? 'He’s patting his pockets' : 'Out. He’s looking for a match',
          odds: 'Sliding in the dark',
          strain: hot ? 0.9 : 0.4,
          bad: { buy: s.price * 0.9, short: s.price * 1.2 },
          hot,
        };
      }
      const size = ['', 'A small crowd', 'A big crowd', 'Everyone’s here'][s.mobs] ?? '';
      const electric = l === 'machine';
      const ducking = s.phase === 'live' && Boolean(s.n.duck);
      const last = calmly(d) && s.n.wax <= 3;
      const left = electric ? 'Electric' : s.n.wax <= 3 ? 'Down to the stub' : wax(s.n.wax);
      const odds = `${Math.round(duckOdds(d, s) * 10)} times in 10`;
      return {
        clue:
          s.phase === 'calm'
            ? electric
              ? 'Electric'
              : 'Waiting for a new candle'
            : ducking
              ? electric
                ? 'It’s flickering!'
                : 'The flame’s ducked!'
              : `${left}. ${size}`,
        odds:
          s.phase === 'calm' || s.phase === 'dazed'
            ? 'Not lit'
            : s.phase === 'gather'
              ? 'They’re running in!'
              : ducking
                ? `Goes out ${odds}`
                : last
                  ? 'Nearly gone'
                  : electric
                    ? 'Lit, for now'
                    : `If it ducks, it goes out ${odds}`,
        strain:
          s.phase !== 'live' ? 0.1 : ducking || last ? 0.95 : electric ? 0.4 : clamp(1 - s.n.wax / s.n.full) * 0.85,
        bad: { buy: s.price * 0.7, short: s.price * 1.15 },
        hot: ducking || (last && s.phase === 'live'),
      };
    },
  },

  lifeboat: {
    begin(d, s) {
      const l = law(d, s);
      s.n.cap = l === 'council' ? 10 : 20;
      s.n.aboard = s.n.aboard
        ? Math.round((s.n.aboard * s.n.cap) / 20)
        : Math.floor(l === 'council' ? between(d, 1, 5) : between(d, 6, l === 'bay' ? 13 : 14));
      s.n.gap = l === 'council' ? 1.3 : 2.6;
      s.n.floats = l === 'church' && rnd(d) < 0.25 ? 1 : 0;
      nextAboard(d, s);
    },
    live(d, s, h) {
      s.price *= 1 + (rnd(d) - 0.5) * 0.006;
      if (d.t < s.n.next) return;
      // The next one waits on the steps while you're busy.
      if (s.n.cap - s.n.aboard > 3 && s.n.cap - s.n.aboard - s.n.weight <= 3 && crowded(d, s.id)) return;
      const l = law(d, s);
      const w = s.n.weight;
      const room = s.n.cap - s.n.aboard;
      if (l === 'bay' && rnd(d) < 0.42 && room > 2) {
        s.n.cap--;
        beat(d, s, 'nibble');
      }
      if (!calmly(d) && rnd(d) < (l === 'machine' ? 0.15 : l === 'council' ? 0.065 : 0.08)) {
        beat(d, s, 'stood', -1);
        return sink(d, s, h);
      }
      if (w > room && !s.n.floats) {
        if (l !== 'machine' && rnd(d) < 0.3) {
          s.n.aboard = Math.min(s.n.cap - 1, Math.max(0, s.n.aboard - 6) + Math.min(w, 6));
          s.price *= 1.08;
          beat(d, s, 'overboard', 1);
          return nextAboard(d, s);
        }
        beat(d, s, 'heavy', -1);
        return sink(d, s, h);
      }
      s.n.aboard += w;
      const g = { council: 0.021, church: 0.009, machine: 0.027, bay: 0.016, pip: 0.0165 }[l ?? 'pip'];
      s.price *= 1 + g * w * (s.n.aboard > s.n.cap * 0.7 ? 1.5 : 1);
      beat(d, s, 'aboard', 1);
      if (s.n.aboard >= s.n.cap) {
        s.price *= 1.2;
        beat(d, s, 'sails', 1);
        return h.settle(d, s, 'good');
      }
      nextAboard(d, s);
    },
    tell(d, s) {
      const room = s.n.cap - s.n.aboard;
      const on = s.phase === 'gather' || s.phase === 'live';
      return {
        clue: on
          ? `Next: ${law(d, s) === 'machine' ? `${s.s.what} (${s.n.weight})` : s.s.look}`
          : 'A new boat’s coming',
        odds: on ? `${s.n.aboard} of ${s.n.cap}. Room for ${room}` : 'Tied up',
        strain: on ? clamp(s.n.aboard / s.n.cap) ** 2 : 0,
        bad: { buy: s.price * 0.66, short: s.price * 1.2 },
        hot: on && room <= 3,
      };
    },
  },

  lemon: {
    begin(d, s) {
      const l = law(d, s);
      const known = PROPS.filter((p) => d.setup.props.includes(p.id) && (p.id !== 'brush' || neighbour(d, s)));
      const p = known.find((q) => q.id === s.s.prop) ?? pick(d, known);
      s.s.prop = p.id;
      s.n.usual ??= rnd(d) < (s.n.odds ?? USUAL) ? 1 : 0;
      s.n.stage = 0;
      s.n.wait = l === 'council' ? 4.4 : 2.2;
      s.s.other =
        l === 'machine'
          ? (
              pick(
                d,
                known.filter((q) => q.id !== p.id),
              ) ?? p
            ).id
          : '';
      s.n.first = rnd(d) < 0.5 ? 1 : 0;
      s.s.target = (p.id === 'brush' ? neighbour(d, s) : p.id === 'suit' ? (other(d, s) ?? '') : '') ?? '';
    },
    live(d, s, h) {
      const p = PROPS.find((q) => q.id === s.s.prop)!;
      const steps = s.n.usual ? p.usual : p.odd;
      if (s.glide) {
        if (!gliding(d, s)) s.n.stage++;
        return;
      }
      s.price *= 1 + (rnd(d) - 0.5) * 0.008;
      if (d.t < (s.n.next || 0)) return;
      if (s.n.stage >= steps.length) return h.settle(d, s, s.price < s.from * 0.95 ? 'burst' : 'good');
      const far = { council: 0.55, bay: 1.8 }[law(d, s) as string] ?? 1;
      const [by, secs] = steps[s.n.stage];
      if (s.n.stage === 0) {
        if (p.id === 'brush' && s.n.usual && s.s.target) {
          const t = d.stands[s.s.target];
          t.shut = d.t + 12;
          t.shutBy = 'paint';
          h.carry(d, t.id, 'lemon');
          beat(d, s, 'painted', 1);
        }
        if (p.id === 'suit' && s.n.usual && s.s.target) {
          const t = d.stands[s.s.target];
          t.price *= 0.86;
          if (t.id === 'harbour') t.n.wave = Math.max(t.n.wave || 0, 0.16);
          beat(d, s, 'sued', 1);
        }
        beat(d, s, p.id, by > 0 ? 1 : -1);
      }
      glide(d, s, s.price * (1 + clamp(by * far * (by < 0 ? 0.94 : 1), -0.8, 2)), SNAP);
      s.n.next = d.t + secs;
    },
    tell(d, s) {
      const p = PROPS.find((q) => q.id === s.s.prop);
      const o = PROPS.find((q) => q.id === s.s.other);
      const at = s.s.target ? `. He’s looking at ${s.s.target}` : '';
      const two = o && p ? (s.n.first ? `${p.clue}, and ${lower(o.clue)}` : `${o.clue}, and ${lower(p.clue)}`) : '';
      const on = s.phase === 'gather' || s.phase === 'live';
      return {
        clue: on && p ? two || p.clue + at : 'Thinking',
        odds: on ? `Does the usual thing ${oneIn(s.n.odds ?? USUAL)}` : 'Open for business',
        strain: s.phase === 'live' ? 0.6 : 0.2,
        bad: { buy: s.price * 0.8, short: s.price * 1.25 },
        hot: s.phase === 'gather',
      };
    },
  },

  miracle: {
    begin(d, s) {
      const l = law(d, s);
      s.n.hard ??=
        l === 'council'
          ? Math.floor(between(d, 0, 2))
          : l === 'church'
            ? Math.floor(between(d, 3, 5))
            : Math.floor(between(d, 0, 5));
      const m = MIRACLES[s.n.hard];
      s.n.rigged ??= rnd(d) < (s.n.odds ?? m.chance) ? 1 : 0;
      const honest = rnd(d) < (l === 'machine' ? 0.58 : 0.7);
      s.n.props = honest === Boolean(s.n.rigged) ? 1 : 0;
      s.n.wait = 2.6;
    },
    live(d, s, h) {
      const m = MIRACLES[s.n.hard];
      // Hush. He's concentrating.
      if (d.t - s.since < 2.4) {
        s.price *= 1 + (rnd(d) - 0.5) * 0.012;
        return;
      }
      const down = (m.up * m.chance) / (1 - m.chance);
      s.price = s.from * (s.n.rigged ? 1 + m.up : 1 - Math.min(0.5, down));
      beat(d, s, s.n.rigged ? 'miracle' : 'flop', s.n.rigged ? 1 : -1);
      h.settle(d, s, s.n.rigged ? 'good' : 'burst');
      if (!s.n.rigged && law(d, s) === 'bay' && d.t < d.setup.seconds - 10) s.n.again = s.n.hard + 1;
    },
    tell(d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      const m = MIRACLES[s.n.hard ?? 0];
      const down = Math.min(0.5, (m.up * m.chance) / (1 - m.chance));
      return {
        clue: !on
          ? 'Barry is having a sit down'
          : s.n.props
            ? 'Backstage: a wire and a trapdoor'
            : 'Backstage: he’s reading the instructions',
        odds: on ? `${m.name}. Manages it ${oneIn(m.chance)}` : 'Between miracles',
        strain: s.phase === 'live' ? clamp((d.t - s.since) / 2.4) : 0.2,
        bad: { buy: s.from * (1 - down), short: s.from * (1 + m.up) },
        hot: s.phase === 'gather',
      };
    },
  },

  land: {
    begin(d, s) {
      const l = law(d, s);
      s.n.bites = 0;
      s.n.acc = l === 'machine' ? 0.6 : 0.68;
      s.n.k = l === 'bay' ? 1.75 : l === 'council' ? 1.35 : 1;
      s.n.wait = 2;
      shadow(d, s);
    },
    live(d, s, h) {
      s.price *= 1 + (rnd(d) - 0.5) * 0.006;
      if (s.s.state === 'chewing') {
        if (d.t < s.n.next) return;
        if (s.n.bites >= 4) {
          beat(d, s, 'full');
          return h.settle(d, s, 'end');
        }
        if (crowded(d, s.id)) return;
        shadow(d, s);
        return;
      }
      if (d.t < s.n.next) return;
      const l = law(d, s);
      s.s.state = 'chewing';
      s.n.next = d.t + between(d, 2, 3.6) * (l === 'council' ? 1.8 : 1);
      if (s.n.skip) return beat(d, s, 'nothing');
      if (s.n.burp) {
        s.price *= 1 + (0.2 + 0.1 * s.n.bites + rnd(d) * 0.14) * s.n.k;
        beat(d, s, 'burp', 1);
        return h.settle(d, s, 'good');
      }
      s.n.bites++;
      s.price *= 1 - Math.min(0.6, (0.08 + rnd(d) * 0.11) * s.n.k);
      beat(d, s, 'bite', -1);
    },
    tell(d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      const up = landBack(d, s);
      const over = s.s.state === 'shadow';
      return {
        clue: !on
          ? 'Edna is drawing a new map'
          : over
            ? s.n.rumble
              ? `Over ${s.s.place}. His stomach’s rumbling`
              : `Over ${s.s.place}. He’s licking his lips`
            : 'Chewing',
        odds: on ? `Brings it back: ${Math.round(up * 100)}%. ${s.n.bites} of 4 eaten` : 'All still there',
        strain: on ? clamp((s.n.bites + (over ? 0.6 : 0)) / 4) : 0,
        bad: {
          buy: s.price * (1 - 0.14 * (s.n.k || 1)),
          short: s.price * (1 + (0.27 + 0.1 * (s.n.bites || 0)) * (s.n.k || 1)),
        },
        hot: on && over,
      };
    },
  },

  machine: {
    begin(d, s) {
      const l = law(d, s);
      const set = PICTURES.filter((p) =>
        l === 'council' || l === 'bay' ? p.set === l : l === 'church' ? p.set === l || p.also === l : !p.set,
      );
      s.s.pic = (PICTURES.find((p) => p.id === s.s.pic) ?? pick(d, set)).id;
      s.n.line = 0;
      s.n.high = 0;
      s.n.secs = l === 'machine' ? 1.1 : 1.7;
    },
    live(d, s, h) {
      if (s.glide) {
        gliding(d, s);
        return;
      }
      // It draws fast, then lifts its pencil and thinks. The thinking is when you have to decide.
      if (d.t < (s.n.next || 0)) return;
      const p = PICTURES.find((q) => q.id === s.s.pic)!;
      if (s.n.line >= p.lines.length) {
        beat(d, s, 'signed');
        return h.settle(d, s, 'end');
      }
      const by = p.lines[s.n.line];
      if (!calmly(d) && rnd(d) < scribble(s)) {
        s.price *= by >= 0 ? 0.78 : 1.22;
        beat(d, s, 'scribble', by >= 0 ? -1 : 1);
        return h.settle(d, s, by >= 0 ? 'burst' : 'turned');
      }
      s.n.line++;
      s.n.high += by;
      beat(d, s, 'line', (Math.sign(by) || 0) as Dir | 0);
      glide(d, s, s.from * Math.max(0.15, 1 + 0.06 * s.n.high), SNAP);
      s.n.next = d.t + s.n.secs;
    },
    tell(_d, s) {
      const on = s.phase === 'gather' || s.phase === 'live';
      return {
        clue: !on
          ? 'Cleaning its brushes'
          : s.phase === 'gather'
            ? 'It’s picking a pencil'
            : `Line ${s.n.line} of 8. What is it?`,
        odds:
          s.phase === 'live' ? `Scribbles it out: ${Math.round(scribble(s) * 100)}% on the next line` : 'A blank page',
        strain: s.phase === 'live' ? clamp(s.n.line / 8) : 0,
        bad: { buy: s.price * 0.78, short: s.price * 1.22 },
        hot: false,
      };
    },
  },
};

/* ---------- helpers for the six ---------- */

/** How often Pip does what he usually does with whatever he's holding. */
const USUAL = 0.7;
const LAND_BACK = [0.2, 0.28, 0.36, 0.45];
const landBack = (d: Day, s: Stand): number =>
  LAND_BACK[Math.min(3, s.n.bites ?? 0)] * (law(d, s) === 'machine' ? 0.8 : 1);
const SCRIBBLE = [0, 0, 0.07, 0.1, 0.15, 0.21, 0.28, 0.36];
const scribble = (s: Stand): number => SCRIBBLE[Math.min(7, s.n.line)];
const lower = (t: string): string => t[0].toLowerCase() + t.slice(1);
const oneIn = (p: number): string => `${Math.round(p * 10)} times in 10`;
const wax = (w: number): string =>
  w > 12 ? 'A tall candle' : w > 7 ? 'Half a candle' : w > 4.5 ? 'A short candle' : 'A thumb of wax';

/** When the flame ducks, the chance that it's the end. The less wax, the worse. Shown to the player, so it's exactly what live() uses. */
export function duckOdds(d: Day, s: Stand): number {
  const gone = 1 - clamp(s.n.wax / (s.n.full || 1));
  const p = 0.25 + 0.5 * gone + (law(d, s) === 'bay' ? 0.15 : 0);
  return Math.round(p * 10) / 10;
}
function out(d: Day, s: Stand, h: Hands): void {
  s.price *= between(d, 0.64, 0.76);
  beat(d, s, 'out', -1);
  h.settle(d, s, 'burst');
  s.phase = 'dark';
  s.from = s.price;
  s.n.relight = d.t + (law(d, s) === 'bay' && rnd(d) < 0.5 ? between(d, 1.4, 2.2) : between(d, 3, 13));
}
function nextAboard(d: Day, s: Stand): void {
  const r = rnd(d) * (s.n.heavy ? 1.35 : 1);
  const real = r < 0.45 ? 's' : r < 0.8 ? 'm' : 'b';
  const [what, w] = LUGGAGE[real][rnd(d) < 0.5 ? 0 : 1];
  const honest = law(d, s) === 'machine' || rnd(d) > 0.3;
  const look = honest ? real : (['s', 'm', 'b'] as const)[Math.floor(rnd(d) * 3)];
  s.n.weight = w;
  s.s.what = what;
  s.s.size = look;
  s.s.look = LOOKS[look];
  s.n.next = Math.max(d.t, s.phase === 'gather' ? s.since + TUNING.gather : 0) + s.n.gap;
}
function sink(d: Day, s: Stand, h: Hands): void {
  s.price *= 0.66;
  h.settle(d, s, 'burst');
}
function shadow(d: Day, s: Stand): void {
  const l = law(d, s);
  s.s.state = 'shadow';
  s.s.place = pick(d, PLACES);
  // `sure` is a tip-off: somebody has told you which bite he'll regret. They're usually right.
  s.n.burp = rnd(d) < (s.n.sure === s.n.bites ? 0.72 : landBack(d, s)) ? 1 : 0;
  s.n.rumble = rnd(d) < s.n.acc === Boolean(s.n.burp) ? 1 : 0;
  s.n.skip = !s.n.burp && rnd(d) < (l === 'church' ? 0.2 : l === 'machine' ? 0.25 : 0) ? 1 : 0;
  const from = s.phase === 'gather' ? s.since + s.n.wait : d.t;
  s.n.next = from + (l === 'church' ? 4.2 : 2.7);
}
/** The stall next door, if Pip could paint it. */
function neighbour(d: Day, s: Stand): StandId | '' {
  const up = d.board.slice(0, d.opened);
  const i = up.indexOf(s.id);
  // Not one where somebody has been told to expect something.
  const kept = (id: StandId) => d.plans.some((p) => p.id === id && p.at < d.t + 22);
  return [up[i + 1], up[i - 1]].find((id) => id && id !== 'lemon' && !kept(id) && d.stands[id].shut <= d.t) ?? '';
}
const other = (d: Day, s: Stand): StandId | undefined =>
  pick(
    d,
    d.board.slice(0, d.opened).filter((id) => id !== s.id),
  );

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
  const left = s.n.len ? s.n.len - (d.t - s.n.at) : 9;
  // The water goes still before a tide that was always going to end. A tide that changes its mind gives no warning.
  const still = left < stillFor(d, s) && !s.n.held && !s.n.lurch;
  const outward = s.n.dir > 0;
  return {
    clue:
      s.n.held > 0
        ? 'The water has stopped'
        : still
          ? 'Still. The gulls are landing'
          : outward
            ? 'Tide going out'
            : 'Tide coming in',
    odds:
      s.n.held > 0
        ? 'It’ll carry on'
        : still
          ? calmly(d) || (law(d, s) === 'machine' && !s.n.broke)
            ? 'About to turn'
            : `Turns ${oneIn(TURNS)}`
          : outward
            ? 'Drying out'
            : 'Getting wetter',
    strain: water(d, s) * 0.7,
    bad: { buy: s.price * 0.86, short: s.price * (1 + d.setup.tide) },
    hot: still,
  };
}
/** Is this stall asking you something right now? Its window lights up when it is. */
export const asks = (d: Day, id: StandId): boolean => {
  const s = d.stands[id];
  // Under the Church he trades in secret, so there's no light to see by.
  if (id === 'lemon' && d.setup.laws.lemon === 'church') return false;
  if (s.phase === 'gather') return true;
  return (s.phase === 'live' || s.phase === 'dark') && Boolean(tell(d, id).hot);
};
/** True when as many stalls as you can be expected to follow are asking right now. */
export const full = (d: Day, but?: StandId): boolean =>
  d.board.slice(0, d.opened).filter((id) => id !== but && asks(d, id)).length >= d.setup.asks;
/** True when this would be a bad moment for anything new. */
export const crowded = (d: Day, but?: StandId): boolean =>
  (d.setup.asks === 1 && d.t < d.breather) ||
  // Somebody's been told a time, so everybody else makes way for it.
  (d.setup.asks < 99 && d.plans.some((p) => p.tag && p.id !== but && Math.abs(p.at - d.t) < 3)) ||
  full(d, but);
/** How likely it is to go wrong in the next moment, 0 to 1, for the two stalls where that changes all the time. The picture shows it. */
export const risk = (d: Day, id: StandId): number => {
  const s = d.stands[id];
  if (id === 'candle') return duckOdds(d, s);
  return id === 'machine' && s.phase === 'live' ? scribble(s) : 0;
};
export const ruleFor = (d: Day, id: StandId): string => (d.setup.laws[id] ? RULES[id][d.setup.laws[id]!] : '');
