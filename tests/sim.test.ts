import { describe, expect, it } from 'vitest';
import {
  LUGGAGE,
  MIRACLES,
  PICTURES,
  PROPS,
  RULES,
  SABOTAGE,
  STANDS,
  TUNING,
  type Owner,
  type StandId,
} from '../src/sim/content';
import {
  STANDARD_DAY,
  apply,
  asks,
  createDay,
  exactly,
  nextOpens,
  open,
  openStalls,
  placed,
  step,
  tell,
  total,
  worth,
  type Day,
  type DayEvent,
  type DaySetup,
} from '../src/sim/day';
import type { ClientId, Job, Plan } from '../src/sim/types';
import { duckOdds } from '../src/sim/stalls';
import { pace } from '../tools/pace';
import { PLAYERS, perBet, play, quantiles } from '../tools/bots';

const IDS = STANDS.map((s) => s.id);
const OWNERS: Owner[] = ['council', 'church', 'machine', 'bay', 'pip'];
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
  wild: false,
  keith: false,
  safe: 999,
  plans: [{ id, at: 1, ...plan }],
  seconds: 40,
  ...setup,
});
const job = (j: Partial<Job>): Job => ({
  client: 'pellow',
  kind: 'win',
  goal: 1,
  pays: 2,
  costs: 1,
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
    if (what < 0.4) apply(d, { type: next() < 0.5 ? 'buy' : 'short', id });
    else if (what < 0.5) apply(d, { type: 'cash', id });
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

  it('only ever deals in whole chips, and never owes any, however badly you play', () => {
    for (let s = 1; s < 120; s++) {
      const who = everybody.slice(s % 5, (s % 5) + 2);
      const board = IDS.filter((_, i) => (s >> i) % 2 || i === s % 7);
      const laws = Object.fromEntries(board.map((id, i) => [id, OWNERS[(s + i) % 5]]));
      const jobs = [job({ kind: 'avoid', dir: -1 }), job({ client: 'vane', kind: 'finish', goal: 9 })];
      const press = monkey(s);
      const { d } = run(
        { board, laws, jobs, sabotage: who },
        (d) => {
          press(d);
          for (const id of d.board) expect(placed(d, id)).toBeLessThanOrEqual(TUNING.cap);
          expect(Number.isInteger(d.hand) && d.hand >= 0).toBe(true);
        },
        s,
      );
      for (const w of d.wealth) expect(Number.isInteger(w) && w >= 0).toBe(true);
      for (const id of board) expect(d.stands[id].price).toBeGreaterThan(0);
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
    expect(apply(d, { type: 'feed', id: 'candle' })).toBe(false);
    expect(apply(d, { type: 'buy', id: shut })).toBe(false);
    expect(JSON.stringify(d)).toBe(before);
  });
});

describe('chips', () => {
  const calm: Partial<DaySetup> = { wild: false, keith: false, safe: 999 };
  it('go down one at a time, three to a stall, all the same way', () => {
    const d = createDay(1, { ...STANDARD_DAY, ...calm });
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
    const d = createDay(1, { ...STANDARD_DAY, ...calm });
    apply(d, { type: 'ring' });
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
  it('pay out exactly the pile you could see', () => {
    for (let s = 1; s < 25; s++) {
      const press = monkey(s);
      run(
        {},
        (d) => {
          press(d);
          const id = d.board.find((i) => d.pos[i] && open(d, i));
          if (!id || d.t % 3 > 0.1) return;
          const [hand, pile] = [d.hand, worth(d, id)];
          apply(d, { type: 'cash', id });
          expect(d.hand).toBe(hand + pile);
        },
        s,
      );
    }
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
    const { d, events } = run({ ...calm, plans: [] }, (d) => {
      if (d.t > 5 && d.t < 80) d.hand = 0;
    });
    for (const [, e] of events) if (e.type === 'bail') bails++;
    expect(bails).toBe(1);
    expect(d.bailed).toBe(true);
    // Not while there's a pile out there that might still come back.
    const held = run(calm, (d) => {
      if (!d.pos.candle) bet(d, 'candle', 1);
      d.hand = 0;
    }).d;
    expect(held.bailed).toBe(false);
  });
});

describe('more chips, more stalls', () => {
  it('open at 8, 10, 12 and 15, one at a time, and never shut again', () => {
    const d = createDay(2, { ...STANDARD_DAY, wild: false, keith: false });
    apply(d, { type: 'ring' });
    const opened = [5, 7, 8, 9, 10, 12, 14, 15, 3].map((n) => {
      d.hand = n;
      step(d);
      return d.opened;
    });
    expect(opened).toEqual([3, 3, 4, 4, 5, 6, 6, 7, 7]);
    expect(nextOpens(d)).toBeNull();
  });
  it('count what is on the stalls as well as what is in your hand', () => {
    const d = createDay(2, { ...STANDARD_DAY, wild: false, keith: false, chips: 8 });
    apply(d, { type: 'ring' });
    bet(d, 'candle', 3);
    expect(total(d)).toBe(8);
    step(d);
    expect(d.opened).toBe(4);
  });
  it('nothing ever happens at a stall you can’t see', () => {
    for (let s = 1; s < 60; s++) {
      const d = createDay(s, { ...STANDARD_DAY, sabotage: everybody });
      apply(d, { type: 'ring' });
      while (d.phase === 'market') {
        step(d);
        d.hand = Math.min(d.hand, 5);
        for (const e of d.events.splice(0))
          if ('id' in e && e.type !== 'opens') expect(openStalls(d), `${e.type} ${e.id}`).toContain(e.id);
      }
    }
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
        if (d.stands[id].phase === 'live') bet(d, id, 1);
        if (d.stands[id].phase === 'dazed') expect(d.pos[id]).toBeUndefined();
        if (d.stands[id].phase === 'calm') expect(Math.abs(d.stands[id].price - 100)).toBeLessThan(25);
      });
  });
  it('has a true rule for everybody who could own it', () => {
    for (const id of IDS) for (const by of OWNERS) expect(RULES[id][by], `${id} ${by}`).toBeTruthy();
  });
});

describe('harbour', () => {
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

describe('how much it asks of you', () => {
  it('wants one thing at a time on the first days, and gets busier', () => {
    const early = pace(2);
    const middle = pace(5);
    const late = pace(9);
    expect(early.together).toBeLessThan(0.08);
    expect(early.every).toBeGreaterThan(4.5);
    expect(late.together).toBeGreaterThan(early.together + 0.2);
    expect(late.every).toBeLessThan(early.every);
    for (const p of [early, middle, late]) expect(p.lasts).toBeGreaterThan(2.4);
  });
  it('gives you two and a half seconds to see a candle duck or a tide stop', () => {
    for (let s = 1; s < 40; s++) {
      const d = createDay(s, { ...STANDARD_DAY, board: ['candle', 'harbour'], keith: false });
      apply(d, { type: 'ring' });
      let still = 0;
      let ducked = 0;
      while (d.phase === 'market') {
        step(d);
        const h = d.stands.harbour;
        const c = d.stands.candle;
        if (asks(d, 'harbour')) still ||= d.t;
        else {
          // A stray wave or a change of heart gives no warning, and the Council isn't here to hurry it.
          if (still) expect(d.t - still).toBeGreaterThan(2.3);
          still = 0;
        }
        for (const e of d.events.splice(0)) {
          if (e.type !== 'beat') continue;
          if (e.what === 'ducks') ducked = d.t;
          if (e.what === 'caught') expect(d.t - ducked).toBeGreaterThanOrEqual(2.4);
        }
        expect(h.price > 0 && c.price > 0).toBe(true);
      }
    }
  });
  it('never lights a window for a stall the Church has hidden', () => {
    run({ laws: { lemon: 'church' } }, (d) => expect(asks(d, 'lemon')).toBe(false));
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
      if (!d.pos.candle) bet(d, 'candle', 1);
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
      expect(apply(d, { type: 'buy', id: s.id })).toBe(false);
      fed = apply(d, { type: 'feed', id: s.id });
      expect(open(d, s.id)).toBe(true);
    });
    expect(fed).toBe(true);
  });
  it('Vane pays you, if there is nothing to copy', () => {
    const { events, d } = strike('vane', () => {});
    expect(events.some(([, e]) => e.type === 'vaneFooled')).toBe(true);
    expect(d.hand).toBe(STANDARD_DAY.chips + 2);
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
  const rush =
    (id: StandId, n: number, out = 99) =>
    (d: Day) => {
      if (!d.pos[id] && d.stands[id].phase === 'gather') bet(d, id, n);
      if (d.pos[id] && d.stands[id].phase === 'live' && d.t - d.stands[id].since > out) apply(d, { type: 'cash', id });
    };
  const candle = only('candle', { n: { wax: 12 }, mobs: 3 });

  it('pay the moment they’re done, and cost you the moment they can’t be', () => {
    const good = run({ ...candle, jobs: [job({ kind: 'win', target: 'candle', dir: 1 })] }, rush('candle', 3, 4));
    const at = good.events.findIndex(([, e]) => e.type === 'job');
    expect(good.events[at - 1][1]).toMatchObject({ type: 'took', id: 'candle' });
    expect(good.d.hand).toBe(good.d.net.candle! + STANDARD_DAY.chips + 2);
    const bad = run({ ...candle, jobs: [job({ kind: 'avoid', target: 'candle' })] }, rush('candle', 1));
    expect(bad.events.find(([, e]) => e.type === 'job')![0]).toBeLessThan(4);
    expect(bad.d.hand).toBe(bad.d.net.candle! + STANDARD_DAY.chips - 1);
  });
  it('win, lose and hold are about one pile, and the pit knows', () => {
    expect(kept({ kind: 'win', target: 'candle', dir: 1 }, candle, rush('candle', 3, 4))).toBe('kept');
    expect(kept({ kind: 'win', target: 'candle', dir: -1 }, candle, rush('candle', 3, 4))).toBe('broken');
    expect(kept({ kind: 'lose', goal: 1 }, candle, rush('candle', -3, 4))).toBe('kept');
    const stub = only('candle', { n: { wax: 5 }, mobs: 2 });
    expect(kept({ kind: 'hold', target: 'candle', goal: 2 }, stub, rush('candle', 2))).toBe('kept');
    expect(kept({ kind: 'hold', target: 'candle', goal: 2 }, stub, rush('candle', 1))).toBe('broken');
    expect(kept({ kind: 'hold', target: 'candle', goal: 2 }, stub, rush('candle', 2, 1))).toBe('broken');
  });
  it('leaving something alone can be one way round only', () => {
    expect(kept({ kind: 'avoid', target: 'candle', dir: -1 }, candle, rush('candle', 1))).toBe('kept');
    expect(kept({ kind: 'avoid', target: 'candle', dir: -1 }, candle, rush('candle', -1))).toBe('broken');
    expect(kept({ kind: 'avoid', dir: -1 }, candle, rush('candle', -1))).toBe('broken');
    expect(kept({ kind: 'avoid', target: 'lemon' }, candle, rush('candle', -1))).toBe('kept');
  });
  it('a boat counts if you get out with few enough seats left', () => {
    const boat = only('lifeboat', { n: { aboard: 10 } });
    const leave = (room: number) => (d: Day) => {
      const b = d.stands.lifeboat;
      if (!d.pos.lifeboat && b.phase === 'gather') bet(d, 'lifeboat', 1);
      if (d.pos.lifeboat && b.phase === 'live' && b.n.cap - b.n.aboard <= room)
        apply(d, { type: 'cash', id: 'lifeboat' });
    };
    const j = { kind: 'room' as const, target: 'lifeboat' as const, goal: 4 };
    expect([1, 2, 3, 4, 5, 6].some((s) => kept(j, boat, leave(4), s) === 'kept')).toBe(true);
    expect([1, 2, 3, 4, 5, 6].some((s) => kept(j, boat, leave(9), s) === 'kept')).toBe(false);
  });
  it('“park” counts every second, and “finish” counts your chips at the bell', () => {
    const hold = (d: Day) => void (!d.pos.harbour && bet(d, 'harbour', 2));
    const j = { kind: 'park' as const, target: 'harbour' as const, goal: 2, secs: 15 };
    expect(kept(j, { board: ['harbour'], keith: false }, hold)).toBe('kept');
    expect(kept({ ...j, goal: 3 }, { board: ['harbour'], keith: false }, hold)).toBe('broken');
    expect(kept({ kind: 'finish', goal: 5 }, { keith: false }, () => {})).toBe('kept');
    expect(kept({ kind: 'finish', goal: 6 }, { keith: false }, () => {})).toBe('broken');
  });
});

describe('balance: no sure things, and reading pays', () => {
  it('a player who bets blind makes next to nothing, whichever way and whoever owns the stall', () => {
    for (const id of IDS)
      for (const by of [undefined, ...OWNERS.slice(0, 4)])
        for (const dir of [1, -1] as const) {
          const { avg } = perBet(id, by, dir, 120);
          expect(Math.abs(avg), `${id} ${by ?? 'nobody'} ${dir}`).toBeLessThan(0.15);
        }
  }, 120_000);
  it('better players do better, and nobody is shut out', () => {
    const typical = Object.values(PLAYERS).map(
      (w) => quantiles(Array.from({ length: 60 }, (_, i) => play(i + 1, w).hand))[1],
    );
    for (let i = 1; i < typical.length; i++) expect(typical[i]).toBeGreaterThan(typical[i - 1]);
    expect(typical[0]).toBeGreaterThan(2);
    expect(typical[4]).toBeLessThan(40);
  }, 120_000);
  it('a player who reads the stall does well, and still loses a fair share of the time', () => {
    for (const id of IDS) {
      const { avg, loses } = perBet(id, undefined, undefined, 200);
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
      ...STANDS.flatMap((s) => [s.name, s.seller, s.trait]),
      ...IDS.flatMap((id) => OWNERS.map((o) => `${id}: ${RULES[id][o]}`)),
    ];
    expect(new Set(all).size).toBe(all.length);
    expect(PICTURES.length).toBeGreaterThanOrEqual(8);
    expect(MIRACLES.length).toBeGreaterThanOrEqual(3);
  });
});
