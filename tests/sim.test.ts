import { describe, expect, it } from 'vitest';
import {
  LUGGAGE,
  MIRACLES,
  PICTURES,
  PROPS,
  RULES,
  SABOTAGE,
  STANDS,
  type Owner,
  type StandId,
} from '../src/sim/content';
import {
  STANDARD_DAY,
  apply,
  createDay,
  gain,
  ifItGoes,
  open,
  priceFor,
  step,
  takeHome,
  tell,
  value,
  worth,
  type Day,
  type DayEvent,
  type DaySetup,
} from '../src/sim/day';
import type { ClientId, Job, Plan } from '../src/sim/types';
import { duckOdds } from '../src/sim/stalls';
import { perBet } from '../tools/bots';

const IDS = STANDS.map((s) => s.id);
const OWNERS: Owner[] = ['council', 'church', 'machine', 'bay', 'pip'];
const CHIP = STANDARD_DAY.chip;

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
  wild: false,
  keith: false,
  safe: 999,
  plans: [{ id, at: 1, ...plan }],
  seconds: 40,
  ...setup,
});
const job = (j: Partial<Job>): Job => ({
  client: 'pellow',
  kind: 'profit',
  goal: 1,
  reward: 2e5,
  advance: 5e4,
  forfeit: 1e5,
  title: 'A test',
  status: 'open',
  have: 0,
  ...j,
});
/** Presses things nobody would press. */
function monkey(seed: number) {
  let r = seed;
  const next = () => (r = (r * 16807) % 2147483647) / 2147483647;
  return (d: Day) => {
    const id = IDS[Math.floor(next() * IDS.length)];
    const what = next();
    if (what < 0.4) apply(d, { type: 'chips', id, n: [5, 1, -1, -5][Math.floor(next() * 4)] });
    else if (what < 0.5) apply(d, { type: 'close', id });
    else if (what < 0.51) apply(d, { type: 'ruin', id });
    else if (what < 0.53) apply(d, { type: 'feed', id });
  };
}
const everybody: DaySetup['sabotage'] = (['pellow', 'hoshino', 'pip', 'crumb', 'thrupp', 'vane'] as ClientId[]).map(
  (who) => ({ who, furious: false }),
);

describe('a day', () => {
  it('is the same every time from the same seed and the same moves', () => {
    const a = run({ board: IDS.slice(0, 4) }, monkey(9)).d;
    const b = run({ board: IDS.slice(0, 4) }, monkey(9)).d;
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('survives being saved and loaded half way through', () => {
    for (const board of [IDS.slice(0, 4), IDS.slice(3)]) {
      let a = createDay(5, { ...STANDARD_DAY, board });
      let b = createDay(5, { ...STANDARD_DAY, board });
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
      a = b;
    }
  });

  it('never leaves you with negative or broken money, however badly you play', () => {
    for (let s = 1; s < 120; s++) {
      const who = everybody.slice(s % 5, (s % 5) + 2);
      const board = IDS.filter((_, i) => (s >> i) % 2 || i === s % 7).slice(0, 4);
      const laws = Object.fromEntries(board.map((id, i) => [id, OWNERS[(s + i) % 5]]));
      const jobs = [job({ kind: 'leave' }), job({ client: 'vane', kind: 'richer' })];
      const { d } = run({ board, laws, jobs, sabotage: who }, monkey(s), s);
      for (const w of d.wealth) expect(Number.isFinite(w) && w >= 0).toBe(true);
      for (const id of board) expect(d.stands[id].price).toBeGreaterThan(0);
    }
  });

  it('never loses more than you bet, either way round', () => {
    for (let s = 1; s < 40; s++) {
      const d = createDay(s, { ...STANDARD_DAY, board: IDS.slice(0, 4) });
      apply(d, { type: 'ring' });
      for (const id of d.board) apply(d, { type: 'chips', id, n: s % 2 ? 2 : -2 });
      const left = d.cash;
      while (d.phase === 'market') step(d);
      expect(d.cash).toBeGreaterThanOrEqual(left);
    }
  });

  it('refuses moves that are not allowed, and changes nothing', () => {
    const d = createDay(1);
    const before = JSON.stringify(d);
    expect(apply(d, { type: 'chips', id: 'candle', n: 5 })).toBe(false);
    expect(JSON.stringify(d)).toBe(before);
    apply(d, { type: 'ring' });
    expect(apply(d, { type: 'ring' })).toBe(false);
    expect(apply(d, { type: 'chips', id: 'land', n: 5 })).toBe(false); // not here today
    expect(apply(d, { type: 'close', id: 'candle' })).toBe(false);
    expect(apply(d, { type: 'feed', id: 'candle' })).toBe(false);
  });
});

describe('chips', () => {
  const fresh = (): Day => {
    const d = createDay(2, { ...STANDARD_DAY, ...only('candle') });
    apply(d, { type: 'ring' });
    return d;
  };
  it('are worth the same all day, and there is no limit but your own', () => {
    const d = fresh();
    for (let i = 0; i < 3; i++) apply(d, { type: 'chips', id: 'candle', n: 5 });
    expect(d.pos.candle.stake).toBeCloseTo(10 * CHIP);
    expect(d.cash).toBe(0);
    expect(apply(d, { type: 'chips', id: 'candle', n: 1 })).toBe(false);
  });
  it('stop at nothing on the way past, so one press too many never turns into a bet the other way', () => {
    const d = fresh();
    apply(d, { type: 'chips', id: 'candle', n: 1 });
    apply(d, { type: 'chips', id: 'candle', n: 1 });
    apply(d, { type: 'chips', id: 'candle', n: -5 });
    expect(d.pos.candle).toBeUndefined();
    apply(d, { type: 'chips', id: 'candle', n: -5 });
    expect(d.pos.candle.dir).toBe(-1);
  });
  it('can be taken back a few at a time, at today’s price', () => {
    const d = fresh();
    apply(d, { type: 'chips', id: 'candle', n: 5 });
    d.stands.candle.price *= 1.5;
    const v = value(d, 'candle');
    const had = d.cash;
    d.shove = {};
    apply(d, { type: 'chips', id: 'candle', n: -1 });
    expect(value(d, 'candle')).toBeCloseTo(v - CHIP);
    // A chip's worth, less the little it costs to push one back over the counter.
    expect(d.cash - had).toBeLessThan(CHIP);
    expect(d.cash - had).toBeGreaterThan(CHIP * 0.97);
  });
  it('come out of Mags’s tin once a day, if you have none', () => {
    const { d, events } = run(only('candle'), (d) => {
      if (d.t === 0.5) d.cash = 0;
      if (d.t === 5) d.cash = 0;
    });
    expect(events.filter(([, e]) => e.type === 'tin')).toHaveLength(1);
    expect(d.tin).toBe(true);
  });
});

describe('every stall', () => {
  it('gives itself away before the price moves', () => {
    for (const id of IDS.filter((i) => i !== 'harbour'))
      for (let s = 1; s < 30; s++) {
        const { events } = run({ board: [id] }, undefined, s);
        const at = (t: string) => events.filter(([, e]) => e.type === t).map(([t]) => t);
        const starts = at('start');
        at('go').forEach((g, i) => expect(g - starts[i]).toBeGreaterThanOrEqual(1));
      }
  });
  it('always has something to read, and it changes with the stall', () => {
    for (const id of IDS)
      for (const by of [undefined, ...OWNERS]) {
        const clues = new Set<string>();
        run({ board: [id], laws: by ? { [id]: by } : {} }, (d) => {
          const t = tell(d, id);
          expect(t.clue).toBeTruthy();
          expect(t.odds).toBeTruthy();
          expect(t.clue + t.odds).not.toMatch(/undefined|NaN/);
          expect(t.strain).toBeGreaterThanOrEqual(0);
          expect(t.strain).toBeLessThanOrEqual(1);
          clues.add(t.clue);
        });
        expect(clues.size, `${id} ${by}`).toBeGreaterThan(2);
      }
  });
  it('pays everybody out when a round ends, and starts again from about 100p', () => {
    for (const id of IDS.filter((i) => i !== 'harbour'))
      run({ board: [id] }, (d) => {
        if (d.stands[id].phase === 'live') apply(d, { type: 'chips', id, n: 1 });
        if (d.stands[id].phase === 'dazed') expect(d.pos[id]).toBeUndefined();
        if (d.stands[id].phase === 'calm') expect(Math.abs(d.stands[id].price - 100)).toBeLessThan(25);
      });
  });
  it('has a true rule for everybody who could own it', () => {
    for (const id of IDS) for (const by of OWNERS) expect(RULES[id][by], `${id} ${by}`).toBeTruthy();
  });
});

describe('how much to put down', () => {
  const cost = (moves: number[], wait = 0): number => {
    const d = createDay(3, { ...STANDARD_DAY, ...only('candle', {}, { plans: [], seconds: 60 }) });
    apply(d, { type: 'ring' });
    for (const n of moves) {
      apply(d, { type: 'chips', id: 'candle', n });
      for (let i = 0; i < wait * 10; i++) step(d);
    }
    d.stands.candle.price = 100;
    return d.pos.candle.entry;
  };
  it('five at once costs more than five ones, and patience costs least', () => {
    expect(cost([5])).toBeGreaterThan(cost([1]) * 1.01);
    expect(cost([1, 1, 1, 1, 1], 1.5)).toBeLessThan(cost([5]));
  });
  it('the button tells you the price you get, and cashing out pays what it says', () => {
    const d = createDay(3);
    apply(d, { type: 'ring' });
    const at = priceFor(d, 'candle', 5);
    apply(d, { type: 'chips', id: 'candle', n: 5 });
    expect(d.pos.candle.entry).toBeCloseTo(at);
    const home = takeHome(d, 'candle');
    const had = d.cash;
    apply(d, { type: 'close', id: 'candle' });
    expect(d.cash - had).toBeCloseTo(home);
    expect(home).toBeLessThanOrEqual(5 * CHIP + 1);
  });
  it('buying and selling on the spot never pays, however fast you click', () => {
    for (const moves of [[5], [1, 1, 1], [-5], [5, 5, -3, 1]]) {
      const d = createDay(3);
      apply(d, { type: 'ring' });
      for (let i = 0; i < 200; i++) {
        for (const n of moves) apply(d, { type: 'chips', id: 'candle', n });
        apply(d, { type: 'close', id: 'candle' });
      }
      expect(d.cash).toBeLessThanOrEqual(STANDARD_DAY.cash + 1);
    }
  });
  it('a tide that is hurried along never makes the price jump', () => {
    for (let s = 1; s < 60; s++) {
      const plans = [{ id: 'harbour' as const, at: 20, n: { dir: s % 2 ? 1 : -1, len: 9 } }];
      const d = createDay(s, { ...STANDARD_DAY, board: ['harbour'], plans, safe: 999 });
      apply(d, { type: 'ring' });
      while (d.t < 25) {
        const was = d.stands.harbour.price;
        step(d);
        expect(Math.abs(d.stands.harbour.price / was - 1), `at ${d.t}`).toBeLessThan(0.08);
      }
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
});

describe('what the stalls say is true', () => {
  it('candles: a ducked flame goes out as often as it says, and never without ducking', () => {
    const said: Record<string, [number, number]> = {};
    for (let s = 1; s < 500; s++) {
      const d = createDay(s, { ...STANDARD_DAY, board: ['candle'], keith: false });
      apply(d, { type: 'ring' });
      while (d.phase === 'market') {
        const c = d.stands.candle;
        const { duck, wax } = c.n;
        const shown = c.phase === 'live' && duck ? tell(d, 'candle').odds : '';
        const p = duckOdds(d, c);
        step(d);
        const out = d.events.splice(0).some((e) => e.type === 'beat' && e.what === 'out');
        // Nobody gets caught by a candle that looked well, unless it simply ran out.
        if (out && !duck) expect(wax).toBeLessThan(0.5);
        if (!shown || d.t < duck || wax < 0.5) continue;
        expect(shown).toContain(`${Math.round(p * 10)} times in 10`);
        const k = p.toFixed(1);
        said[k] ??= [0, 0];
        said[k][0]++;
        if (out) said[k][1]++;
      }
    }
    const enough = Object.entries(said).filter(([, [n]]) => n > 120);
    expect(enough.length).toBeGreaterThan(2);
    for (const [p, [n, out]] of enough) expect(Math.abs(out / n - Number(p)), p).toBeLessThan(0.1);
  });
  it('lifeboats: luggage is what it looks like about four times in five, and always once it has been weighed', () => {
    const honest = (laws: DaySetup['laws']): number => {
      let right = 0;
      let n = 0;
      for (let s = 1; s < 60; s++) {
        const d = createDay(s, { ...STANDARD_DAY, board: ['lifeboat'], laws });
        apply(d, { type: 'ring' });
        while (d.phase === 'market') {
          const b = d.stands.lifeboat;
          const { aboard } = b.n;
          const weights = LUGGAGE[(b.s.size ?? 's') as 's'].map(([, w]) => w);
          step(d);
          if (!d.events.splice(0).some((e) => e.type === 'beat' && e.what === 'aboard')) continue;
          n++;
          if (weights.includes(b.n.aboard - aboard)) right++;
        }
      }
      return right / n;
    };
    expect(honest({})).toBeGreaterThan(0.72);
    expect(honest({})).toBeLessThan(0.88);
    expect(honest({ lifeboat: 'machine' })).toBe(1);
  });
  it('“if it goes now” is never a gain, and never more than you have there', () => {
    run({ board: IDS.slice(0, 4) }, (d) => {
      for (const id of d.board) {
        if (!d.pos[id]) apply(d, { type: 'chips', id, n: d.t % 2 < 1 ? 1 : -1 });
        const r = ifItGoes(d, id);
        expect(r).toBeLessThanOrEqual(0);
        expect(r).toBeGreaterThanOrEqual(-value(d, id) - 1);
      }
    });
  });
  it('Keith is wrong about seven times in ten', () => {
    let right = 0;
    let n = 0;
    for (let s = 1; s < 140; s++) {
      const d = createDay(s, { ...STANDARD_DAY, board: ['candle', 'lemon', 'miracle', 'lifeboat'] });
      apply(d, { type: 'ring' });
      while (d.phase === 'market') {
        step(d);
        for (const e of d.events.splice(0)) {
          if (e.type !== 'keith') continue;
          // Play the same day on, with Keith sent home, and see.
          const c = structuredClone({ ...d, events: [] });
          const from = c.stands[e.id].price;
          while (c.phase === 'market' && !['dazed', 'dark'].includes(c.stands[e.id].phase)) step(c);
          const up = c.stands[e.id].price > from ? 1 : -1;
          n++;
          if (up === e.dir) right++;
        }
      }
    }
    expect(n).toBeGreaterThan(300);
    expect(right / n).toBeGreaterThan(0.2);
    expect(right / n).toBeLessThan(0.42);
  });
});

describe('quiet', () => {
  it('comes twice a day, and nothing new begins in it', () => {
    for (let s = 1; s < 30; s++) {
      const { d, events } = run({}, undefined, s);
      expect(d.rests).toHaveLength(2);
      for (const [t, e] of events)
        if (e.type === 'start' && !e.tag) expect(d.rests.some(([a, b]) => t > a + 0.2 && t < b)).toBe(false);
    }
  });
  it('lasts as long as a parade does', () => {
    const { events } = run({ parade: 20 });
    expect(Math.min(...events.filter(([, e]) => e.type === 'start').map(([t]) => t))).toBeGreaterThanOrEqual(20);
  });
});

describe('somebody you let down', () => {
  it('always warns you, never comes in a lull, and never more than twice', () => {
    for (let s = 1; s < 60; s++) {
      const { d, events } = run({ sabotage: everybody }, undefined, s);
      const warned = events.filter(([, e]) => e.type === 'warning');
      const struck = events.filter(([, e]) => e.type === 'sabotage');
      expect(struck).toHaveLength(2);
      struck.forEach(([t, e], i) => {
        const before = t - warned[i][0];
        expect(before).toBeGreaterThanOrEqual(SABOTAGE.warnFurious - 0.2);
        expect(
          d.rests.some(([a, b]) => t > a && t < b),
          `${e.type} at ${t}`,
        ).toBe(false);
      });
    }
  });
  const strike = (who: ClientId, act: (d: Day) => void) => run({ sabotage: [{ who, furious: false }] }, act, 8);
  it('Thrupp hits the pile he said he would', () => {
    const { events } = strike('thrupp', (d) => {
      if (!d.pos.candle) apply(d, { type: 'chips', id: 'candle', n: 1 });
    });
    const hit = events.find(([, e]) => e.type === 'sabotage')!;
    const target = (hit[1] as { s: { target: StandId } }).s.target;
    expect(events.some(([t, e]) => t === hit[0] && e.type === 'settle' && e.id === target && e.why === 'burst')).toBe(
      true,
    );
  });
  it('the man from room six stops you trading, and moves for a chip', () => {
    let fed = false;
    strike('pellow', (d) => {
      const s = d.stands[d.sabotage[0].target ?? 'candle'];
      if (s.shutBy !== 'man' || fed) return;
      expect(open(d, s.id)).toBe(false);
      expect(apply(d, { type: 'chips', id: s.id, n: 1 })).toBe(false);
      fed = apply(d, { type: 'feed', id: s.id });
      expect(open(d, s.id)).toBe(true);
    });
    expect(fed).toBe(true);
  });
  it('Vane pays you, if there is nothing to copy', () => {
    const { events, d } = strike('vane', () => {});
    expect(events.some(([, e]) => e.type === 'vaneFooled')).toBe(true);
    expect(d.cash).toBe(STANDARD_DAY.cash + 2 * CHIP);
  });
  it('the manager’s visit stops every price', () => {
    let held: number[] | null = null;
    strike('hoshino', (d) => {
      const now = d.board.map((id) => d.stands[id].price);
      if (d.t < d.stareUntil && held) expect(now).toEqual(held);
      held = d.t < d.stareUntil ? now : null;
    });
  });
});

describe('promises', () => {
  const kept = (j: Partial<Job>, setup: Partial<DaySetup>, act: (d: Day) => void, seed = 4): string =>
    run({ ...setup, jobs: [job(j)] }, act, seed).d.jobs[0].status;
  const buyAndHold =
    (id: StandId, n = 5) =>
    (d: Day) => {
      if (!d.pos[id] && d.stands[id].phase === 'gather') apply(d, { type: 'chips', id, n });
    };

  it('settle at the bell, and the money is exactly what the paper said', () => {
    const { d } = run({ ...only('candle'), jobs: [job({ kind: 'avoid', target: 'candle' })] });
    expect(d.jobs[0].status).toBe('kept');
    expect(d.cash).toBe(STANDARD_DAY.cash + 1.5e5);
    const bad = run({ ...only('candle'), jobs: [job({ kind: 'ruin', target: 'candle' })] }).d;
    expect(bad.jobs[0].status).toBe('broken');
    expect(bad.cash).toBe(STANDARD_DAY.cash - 1.5e5);
  });
  it('are about what you do, and the pit knows', () => {
    const candle = only('candle', { n: { wax: 9 } });
    expect(kept({ kind: 'hold', target: 'candle', dir: 1, goal: 3 }, candle, buyAndHold('candle'))).toBe('kept');
    expect(kept({ kind: 'hold', target: 'candle', dir: 1, goal: 3 }, candle, buyAndHold('candle', 1))).toBe('broken');
    expect(kept({ kind: 'avoid', target: 'candle' }, candle, buyAndHold('candle'))).toBe('broken');
    const ruin = (d: Day) => void (d.t === 5 && apply(d, { type: 'ruin', id: 'candle' }));
    expect(kept({ kind: 'ruin', target: 'candle' }, candle, ruin)).toBe('kept');
    expect(kept({ kind: 'leave', target: 'candle' }, candle, ruin)).toBe('broken');
    expect(kept({ kind: 'leave', target: 'candle' }, candle, () => {})).toBe('kept');
    const lose = (d: Day) => {
      if (!d.pos.candle && d.stands.candle.phase === 'gather') apply(d, { type: 'chips', id: 'candle', n: -5 });
      if (d.pos.candle && gain(d, 'candle') < -CHIP) apply(d, { type: 'close', id: 'candle' });
    };
    expect(kept({ kind: 'lose', target: 'candle', goal: 1 }, candle, lose)).toBe('kept');
  });
  it('“park” counts every second', () => {
    const hold = (d: Day) => void (!d.pos.harbour && apply(d, { type: 'chips', id: 'harbour', n: 4 }));
    const j = { kind: 'park' as const, target: 'harbour' as const, goal: 1, secs: 15 };
    expect(kept(j, { board: ['harbour'], keith: false }, hold)).toBe('kept');
    expect(kept(j, { board: ['harbour'], keith: false }, () => {})).toBe('broken');
  });
});

describe('ruining things', () => {
  it('works, has a limit, and brings the stall down', () => {
    const { d, events } = run({ ruins: 1 }, (d) => {
      if (d.t === 20) expect(apply(d, { type: 'ruin', id: 'candle' })).toBe(true);
      if (d.t === 30) expect(apply(d, { type: 'ruin', id: 'candle' })).toBe(false);
    });
    expect(d.ruined).toEqual(['candle']);
    expect(events.some(([t, e]) => e.type === 'settle' && e.id === 'candle' && e.why === 'burst' && t < 22.5)).toBe(
      true,
    );
  });
});

describe('balance: no sure things, and reading pays', () => {
  it('a player who bets blind makes next to nothing, whichever way and whoever owns the stall', () => {
    for (const id of IDS)
      for (const by of [undefined, ...OWNERS.slice(0, 4)])
        for (const dir of [1, -1] as const) {
          const { avg } = perBet(id, by, { share: 1, blind: dir }, 120);
          expect(Math.abs(avg), `${id} ${by ?? 'nobody'} ${dir}`).toBeLessThan(0.15);
        }
  }, 120_000);
  it('a player who reads the stall does well, and still loses a fair share of the time', () => {
    for (const id of IDS) {
      const { avg, loses } = perBet(id, undefined, { share: 1 }, 200);
      expect(avg, id).toBeGreaterThan(0.03);
      expect(loses, id).toBeGreaterThan(0.12);
    }
  }, 120_000);
});

describe('content', () => {
  it('repeats nothing, and has enough of everything', () => {
    const all = [
      ...PICTURES.map((p) => p.name),
      ...PROPS.map((p) => p.id),
      ...STANDS.flatMap((s) => [s.name, s.seller, s.trait, s.ruin]),
      ...IDS.flatMap((id) => OWNERS.map((o) => `${id}: ${RULES[id][o]}`)),
    ];
    expect(new Set(all).size).toBe(all.length);
    expect(PICTURES.length).toBeGreaterThanOrEqual(8);
    expect(MIRACLES.length).toBeGreaterThanOrEqual(3);
  });
});
