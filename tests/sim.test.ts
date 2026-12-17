import { describe, expect, it } from 'vitest';
import {
  DEALS,
  MIRACLES,
  MISSIONS,
  PICTURES,
  PROPS,
  STANDS,
  TUNING,
  TWIST,
  type Power,
  type StandId,
} from '../src/sim/content';
import {
  STANDARD_DAY,
  apply,
  asks,
  cap,
  createDay,
  exactly,
  nextOpens,
  open,
  openStalls,
  placed,
  rivalHas,
  step,
  tell,
  total,
  worth,
  type Day,
  type DayEvent,
  type DaySetup,
  type Moment,
} from '../src/sim/day';
import type { ClientId, Plan } from '../src/sim/types';
import { pace } from '../tools/pace';
import { PLAYERS, perDay, play, quantiles } from '../tools/bots';

const IDS = STANDS.map((s) => s.id);
const POWERS = Object.keys(DEALS) as Power[];
const EVERYBODY = Object.keys(MISSIONS) as ClientId[];
/** Puts up to `n` chips down, one press at a time. Negative is a short. */
const bet = (d: Day, id: StandId, n: number): void => {
  for (let i = 0; i < Math.abs(n); i++) apply(d, { type: n > 0 ? 'buy' : 'short', id });
};

/** Runs a day to the bell, calling `act` before every step, and returns everything that happened. */
function run(
  setup: Partial<DaySetup>,
  act: (d: Day) => void = () => {},
  seed = 4,
): { d: Day; events: [number, DayEvent][] } {
  const d = createDay(seed, { ...STANDARD_DAY, ...setup });
  const events: [number, DayEvent][] = [];
  apply(d, { type: 'ring' });
  while (d.phase === 'market') {
    act(d);
    step(d);
    for (const e of d.events.splice(0)) events.push([d.t, e]);
  }
  return { d, events };
}
/** One planned round and nothing else. */
const only = (id: StandId, plan: Partial<Plan> = {}, setup: Partial<DaySetup> = {}): Partial<DaySetup> => ({
  board: [id],
  wild: -1,
  keith: false,
  plans: [{ id, at: 1, ...plan }],
  seconds: 40,
  ...setup,
});
/** Nothing happens unless the test says so. */
const CALM: Partial<DaySetup> = { wild: -1, keith: false, plans: [] };
const job = (client: ClientId, level = 1): DaySetup['jobs'][number] => ({
  client,
  kind: MISSIONS[client].kind,
  level,
  pays: 3,
  costs: 2,
});
/** A quiet day that's already under way, with whatever you like going on in the middle. */
function during(setup: Partial<DaySetup>, m?: Partial<Moment>): Day {
  const d = createDay(3, { ...STANDARD_DAY, ...CALM, ...setup });
  apply(d, { type: 'ring' });
  d.queue = [];
  if (m)
    d.moment = {
      kind: 'still',
      who: 'hoshino',
      from: 0,
      at: 0,
      until: 5,
      targets: [],
      dir: 0,
      hat: true,
      version: 0,
      answer: 0,
      done: 0,
      pictures: [],
      ...m,
    };
  return d;
}
const wait = (d: Day, seconds: number): void => {
  for (let i = 0; i < seconds * 10; i++) step(d);
};
/** Sets a pile to being this many chips up. */
const move = (d: Day, id: StandId, up: number): void => {
  const p = d.pos[id]!;
  d.stands[id].price = p.at[0] * (1 + (p.dir * (up + Math.sign(up) * 0.01)) / p.at.length / TUNING.swing);
};

/** Presses things nobody would press. */
function monkey(seed: number) {
  let r = seed;
  const next = () => (r = (r * 16807) % 2147483647) / 2147483647;
  return (d: Day) => {
    const id = IDS[Math.floor(next() * IDS.length)];
    const what = next();
    if (what < 0.4) apply(d, { type: next() < 0.5 ? 'buy' : 'short', id });
    else if (what < 0.5) apply(d, { type: 'cash', id });
    else if (what < 0.55) apply(d, { type: 'answer', n: Math.floor(next() * 4) });
  };
}
/** A day with a bit of everything: deals, jobs, friends, enemies and company. */
const busy = (s: number): Partial<DaySetup> => {
  const board = IDS.filter((_, i) => (s >> i) % 2 || i === s % 7);
  return {
    board,
    deals: Object.fromEntries(board.map((id, i) => [id, POWERS[(s + i) % 4]])),
    gifts: board.slice(0, s % 3),
    jobs: EVERYBODY.filter((_, i) => (s + i) % 2).map((c) => job(c, 1 + (s % 4))),
    friends: EVERYBODY.filter((_, i) => (s + i) % 3 === 0),
    foes: EVERYBODY.filter((_, i) => (s + i) % 3 === 1),
    visited: POWERS[s % 4],
  };
};

describe('a day', () => {
  it('is the same every time from the same seed and the same moves', () => {
    const a = run(busy(47), monkey(9)).d;
    const b = run(busy(47), monkey(9)).d;
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('survives being saved and loaded half way through', () => {
    for (const s of [15, 120]) {
      const a = createDay(5, { ...STANDARD_DAY, ...busy(s) });
      let b = createDay(5, { ...STANDARD_DAY, ...busy(s) });
      const ma = monkey(3);
      const mb = monkey(3);
      apply(a, { type: 'ring' });
      apply(b, { type: 'ring' });
      for (let i = 0; i < 900; i++) {
        ma(a);
        mb(b);
        step(a);
        step(b);
        if (i % 50 === 0) b = JSON.parse(JSON.stringify(b));
      }
      expect(JSON.parse(JSON.stringify(b))).toEqual(JSON.parse(JSON.stringify(a)));
    }
  });

  it('only ever deals in whole chips, and never owes any, however badly you play', () => {
    for (let s = 1; s < 128; s++) {
      const press = monkey(s);
      const { d } = run(
        busy(s),
        (d) => {
          press(d);
          for (const id of d.board) expect(placed(d, id)).toBeLessThanOrEqual(cap(d, id));
          expect(Number.isInteger(d.hand) && d.hand >= 0).toBe(true);
        },
        s,
      );
      for (const w of d.wealth) expect(Number.isInteger(w) && w >= 0).toBe(true);
      for (const id of d.board) expect(d.stands[id].price).toBeGreaterThan(0);
      expect(d.jobs.every((j) => j.status !== 'open')).toBe(true);
    }
  });

  it('refuses moves that are not allowed, and changes nothing', () => {
    const d = createDay(1);
    expect(apply(d, { type: 'buy', id: 'candle' })).toBe(false);
    apply(d, { type: 'ring' });
    const shut = d.board[3];
    const before = JSON.stringify(d);
    expect(apply(d, { type: 'ring' })).toBe(false);
    expect(apply(d, { type: 'cash', id: 'candle' })).toBe(false);
    expect(apply(d, { type: 'answer', n: 0 })).toBe(false);
    expect(apply(d, { type: 'buy', id: shut })).toBe(false);
    expect(JSON.stringify(d)).toBe(before);
  });
  it('trades the same whoever is in the waiting room: nothing anybody asks for touches the market', () => {
    const prices = (setup: Partial<DaySetup>): string => {
      const seen: number[] = [];
      run({ ...setup, keith: false }, (d) => void seen.push(...d.board.map((id) => d.stands[id].price)), 12);
      return JSON.stringify(seen);
    };
    expect(prices({ jobs: EVERYBODY.map((c) => job(c, 4)), visited: 'bay' })).toBe(prices({}));
  });
});

describe('cashing out', () => {
  it('always works, at once, whatever else is going on, and gives you exactly the pile you could see', () => {
    for (let s = 1; s < 128; s++) {
      const press = monkey(s);
      run(
        busy(s),
        (d) => {
          press(d);
          const id = d.board.find((i) => d.pos[i]);
          if (!id || d.t % 3 > 0.1) return;
          const pile = worth(d, id);
          const [hand, gifts] = [d.hand, JSON.stringify(d.gifts)];
          const jobs = JSON.stringify(d.jobs.map((j) => j.status));
          expect(apply(d, { type: 'cash', id }), `${d.moment?.kind} at ${d.t}`).toBe(true);
          expect(d.pos[id]).toBeUndefined();
          // Unless somebody paid you, or fined you, for doing it.
          if (gifts === JSON.stringify(d.gifts) && jobs === JSON.stringify(d.jobs.map((j) => j.status)))
            expect(d.hand).toBe(hand + pile);
        },
        s,
      );
    }
  });
});

describe('chips', () => {
  it('go down one at a time, three to a stall, all the same way', () => {
    const d = createDay(1, { ...STANDARD_DAY, ...CALM });
    apply(d, { type: 'ring' });
    for (let i = 0; i < 3; i++) expect(apply(d, { type: 'buy', id: 'candle' })).toBe(true);
    expect(apply(d, { type: 'buy', id: 'candle' })).toBe(false);
    expect(apply(d, { type: 'short', id: 'candle' })).toBe(false);
    expect(d.hand).toBe(2);
    expect(worth(d, 'candle')).toBe(3);
    expect(apply(d, { type: 'cash', id: 'candle' })).toBe(true);
    expect(d.hand).toBe(5);
  });
  it('are won only when one has filled, and lost only when one has drained', () => {
    const d = during({});
    bet(d, 'candle', 3);
    bet(d, 'lemon', -2);
    const was = { candle: d.stands.candle.price, lemon: d.stands.lemon.price };
    // How far the price has gone, in whole chips on that pile.
    const at = (c: number, l: number) => {
      d.stands.candle.price = was.candle * (1 + c / 3 / TUNING.swing);
      d.stands.lemon.price = was.lemon * (1 - l / 2 / TUNING.swing);
      return [worth(d, 'candle'), worth(d, 'lemon')];
    };
    expect(at(0, 0)).toEqual([3, 2]);
    expect(at(0.9, 0.9)).toEqual([3, 2]);
    expect(exactly(d, 'candle')).toBeCloseTo(3.9);
    expect(at(1.01, 1.01)).toEqual([4, 3]);
    expect(at(-0.9, -0.9)).toEqual([3, 2]);
    expect(at(-1.01, -1.01)).toEqual([2, 1]);
    expect(at(-9, -9)).toEqual([0, 0]);
  });
  it('get you nothing for going in and straight out again', () => {
    const { d } = run({ keith: false }, (d) => {
      for (const id of openStalls(d)) {
        bet(d, id, 3);
        apply(d, { type: 'cash', id });
      }
    });
    expect(d.hand).toBe(STANDARD_DAY.chips);
  });
  it('come from Mags once a day, if you have none at all', () => {
    let bails = 0;
    const { d, events } = run(CALM, (d) => {
      if (d.t > 5 && d.t < 80) d.hand = 0;
    });
    for (const [, e] of events) if (e.type === 'bail') bails++;
    expect(bails).toBe(1);
    expect(d.bailed).toBe(true);
    // Not while there's a pile out there that might still come back.
    const held = run(CALM, (d) => {
      if (!d.pos.candle) bet(d, 'candle', 1);
      d.hand = 0;
    }).d;
    expect(held.bailed).toBe(false);
  });
});

describe('more chips, more stalls', () => {
  it('open at 8, 10, 12 and 15, one at a time, and never shut again', () => {
    const d = during({});
    const opened = [5, 7, 8, 9, 10, 12, 14, 15, 3].map((n) => {
      d.hand = n;
      step(d);
      return d.opened;
    });
    expect(opened).toEqual([3, 3, 4, 4, 5, 6, 6, 7, 7]);
    expect(nextOpens(d)).toBeNull();
  });
  it('count what is on the stalls as well as what is in your hand', () => {
    const d = during({ chips: 8 });
    bet(d, 'candle', 3);
    expect(total(d)).toBe(8);
    step(d);
    expect(d.opened).toBe(4);
  });
  it('nothing ever happens at a stall you can’t see', () => {
    for (let s = 1; s < 60; s++) {
      const d = createDay(s, { ...STANDARD_DAY, foes: EVERYBODY, jobs: EVERYBODY.map((c) => job(c, 3)) });
      apply(d, { type: 'ring' });
      while (d.phase === 'market') {
        step(d);
        d.hand = Math.min(d.hand, 5);
        for (const e of d.events.splice(0)) {
          if ('id' in e && e.id && e.type !== 'opens') expect(openStalls(d), `${e.type} ${e.id}`).toContain(e.id);
          if (e.type === 'moment') for (const id of e.m.targets) expect(openStalls(d)).toContain(id);
        }
      }
    }
  });
});

describe('the picture is always true', () => {
  /** Follows what each stall is saying, and how long it's been saying it. */
  const watch = (setup: Partial<DaySetup>, seed: number, check: (o: Seen) => void): void => {
    const d = createDay(seed, { ...STANDARD_DAY, keith: false, ...setup });
    apply(d, { type: 'ring' });
    const said: Record<string, { next: number; since: number; clue: string }> = {};
    const sues: Record<string, number> = {};
    while (d.phase === 'market') {
      for (const id of openStalls(d)) {
        const { next, clue } = tell(d, id);
        if (said[id]?.next !== next) said[id] = { next, since: d.t, clue };
      }
      const lemon = d.stands.lemon;
      const target = lemon?.phase === 'gather' ? lemon.s.target : '';
      if (target) sues[target] ??= d.t;
      const was = Object.fromEntries(d.board.map((id) => [id, d.stands[id].price]));
      const before = { ...said };
      step(d);
      for (const e of d.events.splice(0))
        if (e.type === 'beat' && e.dir) check({ d, e, was: was[e.id], said: before[e.id], sued: sues[e.id] });
        else if (e.type === 'settle' && e.id === 'lemon') for (const k of Object.keys(sues)) delete sues[k];
    }
  };
  interface Seen {
    d: Day;
    e: Extract<DayEvent, { type: 'beat' }>;
    was: number;
    said: { next: number; since: number; clue: string };
    sued?: number;
  }
  it('whatever a stall does next, it has been showing you for at least two and a half seconds', () => {
    let n = 0;
    for (const id of IDS)
      for (let s = 1; s < 60; s++)
        watch(
          { board: [id, ...(id === 'lemon' ? (['candle', 'miracle'] as StandId[]) : [])] },
          s,
          ({ d, e, said, sued }) => {
            const where = `${e.id} ${e.what} at ${d.t}, said ${JSON.stringify(said)}`;
            n++;
            if (e.what === 'sued') return expect(d.t - sued!, where).toBeGreaterThanOrEqual(2.5);
            expect(said.next, where).toBe(e.dir);
            // It can say the same thing twice running, so this is the least it can have been.
            expect(d.t - said.since, where).toBeGreaterThanOrEqual(2.4);
          },
        );
    expect(n).toBeGreaterThan(3000);
  });
  it('and no price ever jumps without one of those', () => {
    for (let s = 1; s < 80; s++) {
      const c = createDay(s, STANDARD_DAY);
      apply(c, { type: 'ring' });
      // Harbour moves first, so when Pip's lawyer gets to it, the wave lands a moment later.
      let last = new Set<StandId>();
      while (c.phase === 'market') {
        const was = Object.fromEntries(c.board.map((id) => [id, c.stands[id].price]));
        const gliding = c.board.filter((id) => c.stands[id].glide);
        step(c);
        const told = new Set(c.events.splice(0).flatMap((e) => (e.type === 'beat' ? [e.id] : [])));
        for (const id of openStalls(c))
          if (!told.has(id) && !last.has(id) && !gliding.includes(id))
            expect(Math.abs(c.stands[id].price / was[id] - 1), `${id} at ${c.t}`).toBeLessThan(0.05);
        last = told;
      }
    }
  });
  it('a candle that leans comes back, and one that sinks goes out', () => {
    let n = 0;
    for (let s = 1; s < 120; s++) {
      let said = '';
      const { events } = run({ board: ['candle'], keith: false }, undefined, s);
      for (const [, e] of events) {
        if (e.type !== 'beat') continue;
        if (e.what === 'leans' || e.what === 'sinks') said = e.what;
        if (e.what === 'caught') expect((n++, said)).toBe('leans');
        if (e.what === 'out') expect((n++, said)).toBe('sinks');
      }
    }
    expect(n).toBeGreaterThan(200);
  });
  it('Keith is always wrong', () => {
    let n = 0;
    for (let s = 1; s < 60; s++) {
      const d = createDay(s, { ...STANDARD_DAY, board: ['candle', 'lemon', 'miracle', 'lifeboat'] });
      apply(d, { type: 'ring' });
      while (d.phase === 'market') {
        step(d);
        for (const e of d.events.splice(0))
          if (e.type === 'keith') {
            n++;
            expect(tell(d, e.id).next).toBe(-e.dir);
          }
      }
    }
    expect(n).toBeGreaterThan(100);
  });
  it('it always has something to read, and it changes with the stall', () => {
    for (const id of IDS) {
      const clues = new Set<string>();
      run({ board: [id] }, (d) => {
        const t = tell(d, id);
        expect(t.clue).toBeTruthy();
        expect(t.clue).not.toMatch(/undefined|NaN/);
        expect(t.strain).toBeGreaterThanOrEqual(0);
        expect(t.strain).toBeLessThanOrEqual(1);
        clues.add(t.clue);
      });
      expect(clues.size, id).toBeGreaterThan(2);
    }
  });
});

describe('harbour', () => {
  it('swings a long way, and never runs away', () => {
    let low = 999;
    let high = 0;
    for (let s = 1; s < 150; s++)
      run(
        { board: ['harbour'] },
        (d) => {
          low = Math.min(low, d.stands.harbour.price);
          high = Math.max(high, d.stands.harbour.price);
        },
        s,
      );
    expect(low).toBeGreaterThan(50);
    expect(high).toBeLessThan(150);
    expect(high - low).toBeGreaterThan(40);
  });
  it('every round pays everybody out, and starts again from about 100p', () => {
    for (const id of IDS.filter((i) => i !== 'harbour'))
      run({ board: [id] }, (d) => {
        if (d.stands[id].phase === 'live') bet(d, id, 1);
        if (d.stands[id].phase === 'calm' && d.t - d.stands[id].since > 4 && !d.pos[id])
          expect(Math.abs(d.stands[id].price - 100)).toBeLessThan(30);
      });
  });
});

describe('deals', () => {
  const on = (by: Power, gift = false): Day => during({ deals: { candle: by }, gifts: gift ? ['candle'] : [] });
  const pile = (d: Day, n: number, up: number): number => {
    bet(d, 'candle', n);
    move(d, 'candle', up);
    return worth(d, 'candle');
  };
  it('rounded up: half a chip counts, both ways', () => {
    expect([0.4, 0.6, 1.4, 1.6].map((u) => pile(on('council'), 3, u))).toEqual([3, 4, 4, 5]);
    expect([-0.4, -0.6, -1.4, -1.6].map((u) => pile(on('council'), 3, u))).toEqual([3, 2, 2, 1]);
    expect(pile(on('council', true), 3, -0.6)).toBe(3);
    expect(pile(on('council', true), 3, 0.6)).toBe(4);
  });
  it('forgiveness: a loss makes your next win worth 3 more, and a win makes it worth 1 less, but never nothing', () => {
    const after = (first: number, then: number, gift = false): number => {
      const d = on('church', gift);
      pile(d, 3, first);
      apply(d, { type: 'cash', id: 'candle' });
      d.hand = 9;
      return pile(d, 3, then) - 3;
    };
    expect(after(-1, 1)).toBe(4);
    expect(after(1, 2)).toBe(1);
    expect(after(1, 1)).toBe(1);
    expect(after(1, 2, true)).toBe(2);
    expect(after(-1, -1)).toBe(-1);
  });
  it('assistant: out at 2 up or 1 down, without being asked', () => {
    const ends = (up: number, gift = false): number | null => {
      const d = on('machine', gift);
      pile(d, 3, up);
      const { price } = d.stands.candle;
      // Nothing else is going on, so hold it there.
      d.stands.candle.phase = 'dazed';
      d.stands.candle.since = d.t;
      d.stands.candle.price = price;
      step(d);
      return d.pos.candle ? null : d.net.candle!;
    };
    expect(ends(1.5)).toBeNull();
    expect(ends(2)).toBe(2);
    expect(ends(-0.8)).toBeNull();
    expect(ends(-1)).toBe(-1);
    expect(ends(-2.5)).toBe(-1);
    // A gift lets it run.
    expect(ends(2.6, true)).toBeNull();
  });
  it('deep: five chips, and a loss is one worse', () => {
    const d = on('bay');
    bet(d, 'candle', 9);
    expect(placed(d, 'candle')).toBe(5);
    expect(pile(on('bay'), 4, -1)).toBe(2);
    expect(pile(on('bay', true), 4, -1)).toBe(3);
    expect(pile(on('bay'), 4, 1)).toBe(5);
  });
  it('never change how a stall behaves, or what it shows you', () => {
    const seen = (setup: Partial<DaySetup>) => {
      const all: unknown[] = [];
      run(setup, (d) => void all.push(d.board.map((id) => [d.stands[id].price, tell(d, id)])), 21);
      return JSON.stringify(all);
    };
    for (const by of POWERS) expect(seen({ deals: Object.fromEntries(IDS.map((id) => [id, by])) })).toBe(seen({}));
  });
  it('are all trades: none of them is worth having everywhere, whoever you are', () => {
    // New players lose more often, so anything that makes a loss worse is worse for them.
    const worse = (by: Power, who: keyof typeof PLAYERS) =>
      IDS.some((id) => perDay(id, by, PLAYERS[who], 60) < perDay(id, undefined, PLAYERS[who], 60));
    expect(worse('bay', 'new')).toBe(true);
    expect(worse('church', 'great')).toBe(true);
    expect(worse('machine', 'great')).toBe(true);
  }, 60_000);
});

describe('moments', () => {
  it('come one at a time, and always say so first', () => {
    for (let s = 1; s < 60; s++) {
      let on: Moment | null = null;
      const { events } = run(
        { jobs: EVERYBODY.map((c) => job(c, 1 + (s % 4))), foes: EVERYBODY, visited: 'church' },
        (d) => {
          for (const id of openStalls(d)) if (!d.pos[id] && d.hand > 1) bet(d, id, 1);
        },
        s,
      );
      for (const [t, e] of events) {
        if (e.type === 'moment' && e.m.kind !== 'charge') {
          expect(on, `${e.m.kind} at ${t}`).toBeNull();
          on = e.m;
          // Anything that could cost you gives you time to see it.
          if (e.m.kind === 'foe' || e.m.kind === 'still') expect(e.m.at - e.m.from).toBeGreaterThanOrEqual(2.5);
          else expect(e.m.until - e.m.from).toBeGreaterThanOrEqual(3);
        }
        if (e.type === 'over') on = null;
      }
    }
  });
  it('are all fitted in before the bell, when there are three people to please', () => {
    let missed = 0;
    for (let s = 1; s < 60; s++) {
      const { d } = run(
        { jobs: [job('crumb', 5), job('hoshino', 5), job('thrupp', 5)], visited: 'bay' },
        (d) => {
          // Somebody who always has something down, and does as they're asked.
          const m = d.moment;
          if (m?.kind === 'drill') for (const id of d.board) apply(d, { type: 'cash', id });
          else if (m?.kind === 'charge') for (const id of openStalls(d).slice(0, 2)) bet(d, id, 1);
          else if (!m) for (const id of openStalls(d).slice(0, 2)) if (!d.pos[id]) bet(d, id, 1);
        },
        s,
      );
      missed += d.jobs.filter((j) => j.status === 'broken').length;
    }
    expect(missed).toBeLessThan(10);
  });

  it('the cat: keep it company, for long enough in all', () => {
    const d = during({ jobs: [job('pellow')] });
    wait(d, 7);
    const { id } = d.cats[0];
    const other = openStalls(d).find((i) => i !== id)!;
    bet(d, other, 1);
    wait(d, 3);
    expect(d.jobs[0].have).toBe(0);
    bet(d, id, 1);
    wait(d, 8);
    // Getting up for a minute doesn't lose you anything.
    apply(d, { type: 'cash', id });
    wait(d, 2);
    expect(d.jobs[0].have).toBeCloseTo(8, 0);
    bet(d, id, -1);
    wait(d, 8);
    expect(d.jobs[0].status).toBe('kept');
    expect(d.hand + Object.values(d.pos).reduce((n, p) => n + p!.at.length, 0)).toBe(5 + 3);
  });
  it('the cats: there are two from the third visit, never in the same place', () => {
    run({ jobs: [job('pellow', 4)] }, (d) => {
      if (d.cats.every((c) => c.until)) expect(new Set(d.cats.map((c) => c.id)).size).toBe(d.cats.length);
    });
    expect(createDay(1, { ...STANDARD_DAY, jobs: [job('pellow', TWIST.pellow)] }).cats).toHaveLength(2);
  });
  it('the eye: press nothing at all while it’s open, and whatever you like before', () => {
    const m: Partial<Moment> = { kind: 'still', who: 'hoshino', at: 2.6, until: 5.1 };
    const good = during({ jobs: [job('hoshino')] }, m);
    bet(good, 'candle', 2);
    wait(good, 5.5);
    expect(good.jobs[0].status).toBe('kept');
    const bad = during({ jobs: [job('hoshino')] }, m);
    bet(bad, 'candle', 2);
    wait(bad, 3);
    // It still gives you your chips. He just saw.
    expect(apply(bad, { type: 'cash', id: 'candle' })).toBe(true);
    expect(bad.jobs[0].status).toBe('broken');
    expect(bad.hand).toBe(5 - 2);
    // A pile that ends by itself isn't your fault.
    const luck = during({ jobs: [job('hoshino')] }, { ...m, until: 20 });
    bet(luck, 'candle', 2);
    wait(luck, 3);
    Object.assign(luck.stands.candle, { phase: 'live', n: { wax: 5, full: 5, burn: 1, grow: 0, duck: 1, dying: 1 } });
    wait(luck, 1);
    expect(luck.pos.candle).toBeUndefined();
    expect(luck.jobs[0].status).toBe('open');
  });
  it('Pip: do what he points at, unless his hat’s off', () => {
    const says = (hat: boolean, act: (d: Day) => void): string => {
      const d = during(
        { jobs: [{ ...job('pip', 4) }] },
        { kind: 'says', who: 'pip', targets: ['lemon'], dir: -1, hat },
      );
      d.jobs[0].need = 1;
      act(d);
      wait(d, 6);
      return d.jobs[0].status;
    };
    expect(says(true, (d) => bet(d, 'lemon', -1))).toBe('kept');
    expect(says(true, (d) => bet(d, 'lemon', 1))).toBe('broken');
    expect(says(true, () => {})).toBe('broken');
    expect(says(false, () => {})).toBe('kept');
    expect(says(false, (d) => bet(d, 'lemon', -1))).toBe('broken');
    // He only ever asks for something you could do.
    for (let s = 1; s < 40; s++)
      for (const [, e] of run({ jobs: [job('pip', 5)] }, undefined, s).events)
        if (e.type === 'moment') expect(e.m.targets).toHaveLength(1);
  });
  it('grace: leave the pile alone. If it ends by itself, that’s between it and God', () => {
    const grace = (act: (d: Day) => void): Day => {
      const d = during({ jobs: [job('crumb')] });
      bet(d, 'candle', 2);
      d.moment = { ...during({}, { kind: 'grace', who: 'crumb', targets: ['candle'] }).moment! };
      act(d);
      wait(d, 6);
      return d;
    };
    expect(grace(() => {}).jobs[0].status).toBe('kept');
    expect(grace((d) => bet(d, 'lemon', 1)).jobs[0].status).toBe('kept');
    expect(grace((d) => apply(d, { type: 'cash', id: 'candle' })).jobs[0].status).toBe('broken');
    expect(
      grace((d) =>
        Object.assign(d.stands.candle, { phase: 'live', n: { wax: 5, full: 5, burn: 1, grow: 0, duck: 1, dying: 1 } }),
      ).jobs[0].status,
    ).toBe('kept');
  });
  it('the drill: everything home, and from the fourth time, straight back out again', () => {
    const drill = (level: number, act: (d: Day) => void): string => {
      const d = during({ jobs: [job('thrupp', level)] });
      d.jobs[0].need = 1;
      bet(d, 'candle', 1);
      bet(d, 'lemon', 1);
      d.moment = { ...during({}, { kind: 'drill', who: 'thrupp', until: 4 }).moment! };
      act(d);
      wait(d, 12);
      return d.jobs[0].status;
    };
    const home = (d: Day): void => {
      apply(d, { type: 'cash', id: 'candle' });
      apply(d, { type: 'cash', id: 'lemon' });
    };
    expect(drill(1, home)).toBe('kept');
    expect(drill(1, (d) => apply(d, { type: 'cash', id: 'candle' }))).toBe('broken');
    expect(drill(4, home)).toBe('broken');
    expect(
      drill(4, (d) => {
        home(d);
        step(d);
        expect(d.moment?.kind).toBe('charge');
        bet(d, 'candle', 1);
        bet(d, 'harbour', -1);
      }),
    ).toBe('kept');
  });
  it('Vane: finish with more than him. He trades in the open, and is only so good', () => {
    const typical = (level: number): number =>
      quantiles(
        Array.from({ length: 80 }, (_, i) => rivalHas(run({ jobs: [job('vane', level)] }, undefined, i + 1).d)),
      )[1];
    expect(typical(4)).toBeGreaterThan(typical(1));
    expect(typical(1)).toBeGreaterThanOrEqual(5);
    const { d } = run({ jobs: [job('vane')] }, (d) => void (d.hand = 1));
    expect(d.jobs[0].status).toBe('broken');
  });
  it('cost you what they said when you fail, and never more than you have', () => {
    const d = during({ jobs: [job('hoshino')] }, { kind: 'still', who: 'hoshino', until: 5 });
    d.hand = 2;
    bet(d, 'candle', 1);
    expect(d.hand).toBe(0);
    expect(d.jobs[0]).toMatchObject({ status: 'broken', costs: 1 });
  });
});

describe('last night’s company', () => {
  const ask = (who: Power, version = 0, hand = 5): Day => {
    const d = during(
      {},
      { kind: 'offer', who, version, answer: 1, until: 7, pictures: ['candle', 'land', 'lemon', 'machine'] },
    );
    if (version !== 2 && who !== 'machine') d.moment!.answer = 0;
    d.hand = hand;
    return d;
  };
  const press = (d: Day, ...n: number[]): number => {
    for (const i of n) apply(d, { type: 'answer', n: i });
    return d.hand - 5;
  };
  it('only ever does you good: two chips if you do it, and nothing lost if you don’t', () => {
    expect(press(ask('council'), 0)).toBe(2);
    expect(press(ask('council', 1), 0)).toBe(0);
    expect(press(ask('council', 1), 0, 0, 0)).toBe(2);
    expect(press(ask('council', 2), 1)).toBe(2);
    expect(press(ask('council', 2), 0)).toBe(0);
    expect(press(ask('church'), 0)).toBe(2);
    expect(press(ask('bay'), 0)).toBe(2);
    expect(press(ask('machine'), 1)).toBe(2);
    expect(press(ask('machine'), 3)).toBe(0);
    for (const p of POWERS) {
      const d = ask(p);
      wait(d, 8);
      expect(d.moment).toBeNull();
      expect(d.hand).toBe(5);
    }
  });
  it('needs a chip in your hand for the plate and for the eye', () => {
    for (const p of ['church', 'bay'] as const) {
      const d = ask(p, 0, 0);
      expect(apply(d, { type: 'answer', n: 0 })).toBe(false);
      expect(d.moment).not.toBeNull();
      expect(d.hand).toBe(0);
    }
  });
  it('comes once, the day after you saw them, and only then', () => {
    for (let s = 1; s < 30; s++) {
      const offers = (visited: Power | null) =>
        run({ visited }, undefined, s).events.filter(([, e]) => e.type === 'moment' && e.m.kind === 'offer').length;
      expect(offers('machine')).toBe(1);
      expect(offers(null)).toBe(0);
    }
  });
});

describe('friends and enemies', () => {
  it('Pip opens the shutters two chips sooner', () => {
    expect(nextOpens(during({ friends: ['pip'] }))).toBe(6);
  });
  it('Crumb puts back the first chip you lose, once a day', () => {
    const d = during({ friends: ['crumb'] });
    for (const want of [1, 0]) {
      const was = d.gifts.crumb ?? 0;
      bet(d, 'candle', 2);
      move(d, 'candle', -1);
      apply(d, { type: 'cash', id: 'candle' });
      expect((d.gifts.crumb ?? 0) - was).toBe(want);
    }
  });
  it('Thrupp’s men bring back one pile a day, whole', () => {
    const d = during({ friends: ['thrupp'] }, { kind: 'foe', who: 'crumb', targets: ['candle'], at: 1, until: 1 });
    bet(d, 'candle', 3);
    wait(d, 1.5);
    expect(d.pos.candle).toBeUndefined();
    expect(total(d)).toBe(5);
  });
  it('Vane matches your best win of the day', () => {
    const d = during({ friends: ['vane'], seconds: 10 });
    bet(d, 'candle', 3);
    move(d, 'candle', 2);
    apply(d, { type: 'cash', id: 'candle' });
    wait(d, 11);
    expect(d.hand).toBe(5 + 2 + 2);
  });
  const foe = (who: ClientId, act: (d: Day) => void, m: Partial<Moment> = {}): Day => {
    const d = during({ foes: [who] }, { kind: 'foe', who, targets: ['candle'], dir: -1, at: 3, until: 3, ...m });
    act(d);
    wait(d, 4);
    return d;
  };
  it('everything an enemy does can be got out of', () => {
    const out = (d: Day): void => {
      bet(d, 'candle', 3);
      wait(d, 2);
      apply(d, { type: 'cash', id: 'candle' });
    };
    for (const who of EVERYBODY.filter((w) => w !== 'hoshino')) expect(total(foe(who, out)), who).toBe(5);
    expect(total(foe('hoshino', (d) => bet(d, 'candle', 3), { at: 2.6, until: 7 }))).toBe(5);
  });
  it('and hurts if you don’t', () => {
    const stay = (d: Day): void => bet(d, 'candle', 3);
    expect(total(foe('pellow', stay))).toBe(4);
    expect(total(foe('thrupp', stay))).toBeLessThan(4);
    expect(total(foe('crumb', stay))).toBeLessThan(4);
    expect(total(foe('vane', stay))).toBeLessThan(5);
    const seen = foe(
      'hoshino',
      (d) => {
        wait(d, 3);
        bet(d, 'candle', 1);
      },
      { at: 2.6, until: 7 },
    );
    expect(total(seen)).toBe(4);
  });
  it('free lemonade empties every stall with a crowd, and settles up fairly', () => {
    const d = during({ foes: ['pip'] }, { kind: 'foe', who: 'pip', targets: ['candle'], dir: -1, at: 1, until: 1 });
    Object.assign(d.stands.candle, {
      phase: 'live',
      since: 0,
      mobs: 2,
      n: { wax: 9, full: 9, burn: 0, grow: 0, steady: 99 },
    });
    bet(d, 'candle', -3);
    wait(d, 1.4);
    expect(d.stands.candle.phase).toBe('dazed');
    expect(d.pos.candle).toBeUndefined();
  });
  it('no more than two of them come for you in a day', () => {
    for (let s = 1; s < 40; s++) {
      const { events } = run({ foes: EVERYBODY }, (d) => void (!d.pos.harbour && bet(d, 'harbour', 1)), s);
      const n = events.filter(([, e]) => e.type === 'moment' && e.m.kind === 'foe').length;
      expect(n).toBeGreaterThan(0);
      expect(n).toBeLessThanOrEqual(2);
    }
  });
});

describe('how much it asks of you', () => {
  it('wants one thing at a time on the first days, and gets busier', () => {
    const early = pace(2);
    const middle = pace(5);
    const late = pace(9);
    expect(early.together).toBeLessThan(0.08);
    expect(early.every).toBeGreaterThan(4.5);
    expect(late.together).toBeGreaterThan(early.together + 0.2);
    expect(late.every).toBeLessThan(early.every);
    for (const p of [early, middle, late]) expect(p.quickest).toBeGreaterThan(2.3);
  });
  it('day one ends no busier than it began', () => {
    const { thirds } = pace(1);
    expect(thirds[2]).toBeLessThan(thirds[0] + 2);
    expect(Math.max(...thirds)).toBeLessThan(6);
  });
  it('a window stays lit for as long as the warning does', () => {
    const d = createDay(9, STANDARD_DAY);
    apply(d, { type: 'ring' });
    while (d.phase === 'market') {
      for (const id of openStalls(d)) if (open(d, id) && asks(d, id)) expect(tell(d, id).clue).toBeTruthy();
      step(d);
    }
  });
  it('rests twice a day, and nothing new begins in it', () => {
    for (let s = 1; s < 30; s++) {
      const { d, events } = run({}, undefined, s);
      expect(d.rests).toHaveLength(2);
      for (const [t, e] of events)
        if (e.type === 'coming') expect(d.rests.some(([a, b]) => t > a + 0.2 && t < b)).toBe(false);
    }
  });
});

describe('balance: nobody gets paid for not looking', () => {
  it('always betting the same way makes next to nothing, at any stall', () => {
    for (const id of IDS)
      for (const blind of [1, -1] as const)
        // A whole day of it, with twelve chips to start.
        expect(perDay(id, undefined, { ...PLAYERS.steady, blind }, 100), `${id} ${blind}`).toBeLessThan(3);
  }, 120_000);
  it('better players do better, and nobody is shut out', () => {
    const typical = Object.values(PLAYERS).map(
      (w) => quantiles(Array.from({ length: 60 }, (_, i) => play(i + 1, w).hand))[1],
    );
    for (let i = 1; i < typical.length; i++) expect(typical[i]).toBeGreaterThan(typical[i - 1]);
    expect(typical[0]).toBeGreaterThan(5);
    expect(typical[4]).toBeLessThan(32);
  }, 120_000);
  it('every stall is worth watching', () => {
    for (const id of IDS) expect(perDay(id, undefined, PLAYERS.steady, 100), id).toBeGreaterThan(0.5);
  }, 120_000);
});

describe('content', () => {
  it('repeats nothing, and has enough of everything', () => {
    const all = [
      ...PICTURES.map((p) => p.name),
      ...PROPS.map((p) => p.id),
      ...STANDS.flatMap((s) => [s.name, s.seller, s.how]),
      ...Object.values(DEALS).flatMap((d) => [d.name, d.good, d.catch]),
    ];
    expect(new Set(all).size).toBe(all.length);
    expect(PICTURES.length).toBeGreaterThanOrEqual(8);
    expect(MIRACLES.length).toBeGreaterThanOrEqual(3);
  });
  it('has a card for every stall, short enough to read with the pit stopped', () => {
    for (const s of STANDS) {
      expect(s.how.split(' ').length, s.name).toBeLessThan(45);
      expect(s.signs.length).toBeGreaterThanOrEqual(2);
      for (const g of s.signs) expect(`${g.see} ${g.means}`.split(' ').length).toBeLessThan(20);
    }
  });
});
