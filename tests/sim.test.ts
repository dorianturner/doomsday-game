import { describe, expect, it } from 'vitest';
import { BULLETINS, CONTRACTS, TRADEABLES, TUNING } from '../src/sim/content';
import {
  STANDARD_DAY,
  apply,
  createDay,
  feeds,
  floodChance,
  gain,
  step,
  willFlood,
  worth,
  type Command,
  type Day,
} from '../src/sim/day';
import { chanceAtLeast } from '../src/sim/odds';
import { STYLES, play, quantiles } from '../tools/bots';

const run = (d: Day, until = Infinity) => {
  while (d.phase === 'market' && d.t < until) step(d);
  return d;
};
const open = (seed: number, setup = STANDARD_DAY) => {
  const d = createDay(seed, setup);
  apply(d, { type: 'ring' });
  return d;
};

describe('a day', () => {
  it('is the same every time from the same seed and the same moves', () => {
    const go = () => {
      const d = open(42);
      run(d, 5);
      apply(d, { type: 'buy', id: 'harbour' });
      run(d, 20);
      apply(d, { type: 'sabotage', id: 'harbour' });
      return JSON.stringify(run(d));
    };
    expect(go()).toBe(go());
  });

  it('survives being saved and loaded half way through', () => {
    const a = run(open(7), 25);
    a.events.length = 0;
    const b: Day = JSON.parse(JSON.stringify(a));
    expect(JSON.stringify(run(b))).toBe(JSON.stringify(run(a)));
  });

  it('never leaves you with negative or broken money, however badly you play', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const d = play(seed, 'random');
      for (const w of d.wealth) expect(Number.isFinite(w) && w >= 0).toBe(true);
    }
  });

  it('always has the harbour, four different things, and a circle that comes back round', () => {
    for (let seed = 1; seed < 60; seed++) {
      const d = createDay(seed);
      expect(d.board).toContain('harbour');
      expect(new Set(d.board).size).toBe(4);
      let id = d.board[0];
      for (let i = 0; i < 4; i++) id = feeds(d, id);
      expect(id).toBe(d.board[0]);
    }
  });

  it('refuses moves that are not allowed', () => {
    const d = createDay(3);
    const no = (c: Command) => expect(apply(d, c)).toBe(false);
    no({ type: 'buy', id: 'harbour' });
    no({ type: 'pull' });
    no({ type: 'goHome' });
    apply(d, { type: 'ring' });
    no({ type: 'pull' });
    no({ type: 'close', id: 'harbour' });
    no({ type: 'call', who: 'mags' });
    const relics = Array.from({ length: 99 }, (_, i) => open(i)).find((x) => x.board.includes('relic'))!;
    expect(apply(relics, { type: 'short', id: 'relic' })).toBe(false);
  });

  it('multiplies a winner for holding, and puts it back to one on bad news', () => {
    const d = open(1, {
      ...STANDARD_DAY,
      boardSize: 2,
      pool: ['harbour', 'candle'],
      news: [
        { id: 'harbour', dir: 1, at: 4 },
        { id: 'harbour', dir: -1, at: 20 },
      ],
    });
    run(d, 3);
    apply(d, { type: 'buy', id: 'harbour' });
    run(d, 19);
    expect(d.pos.harbour.nerve).toBe(TUNING.maxNerve);
    run(d, 21);
    expect(d.pos.harbour.nerve).toBe(1);
  });
});

describe('the lever', () => {
  it('shows true odds', () => {
    const days = Array.from({ length: 4000 }, (_, i) => createDay(i + 1));
    for (const need of [6, 7]) {
      const g = days.filter((d) => d.need === need);
      const happened = g.filter(willFlood).length / g.length;
      expect(Math.abs(happened - floodChance(g[0]))).toBeLessThan(0.04);
    }
  });

  it('gets riskier with every sabotage', () => {
    const d = open(5);
    const before = floodChance(d);
    apply(d, { type: 'sabotage', id: 'harbour' });
    expect(floodChance(d)).toBeGreaterThan(before);
  });

  it('pays everything or nothing', () => {
    for (let seed = 1; seed < 80; seed++) {
      const d = run(open(seed));
      apply(d, { type: 'pull' });
      apply(d, { type: 'side', side: 'flood' });
      while (d.phase === 'lever') apply(d, { type: 'reveal' });
      expect(d.ending).toBe(d.flooded ? 'won' : 'lost');
      expect(d.cash).toBeCloseTo(d.flooded ? d.pays : 0, 3);
    }
  });

  it('counts odds correctly at the edges', () => {
    expect(chanceAtLeast(0, [1, 2], 1)).toBe(1);
    expect(chanceAtLeast(9, [1, 2], 2)).toBe(0);
    expect(chanceAtLeast(2, [1, 2], 1)).toBe(0.5);
  });
});

describe('contracts', () => {
  it('can each be completed', () => {
    const done = new Set<string>();
    for (let seed = 1; seed < 260; seed++)
      for (const k of play(seed, STYLES['+ contracts']).contracts) if (k.status === 'done') done.add(k.kind);
    // Throwing a trade is something only a person would do on purpose.
    const d = open(1);
    d.contracts = [
      {
        kind: 'throw',
        from: '',
        title: '',
        pitch: '',
        reward: 10,
        forfeit: 0,
        goal: 60_000,
        progress: 0,
        status: 'open',
      },
    ];
    apply(d, { type: 'buy', id: 'harbour' });
    d.price.harbour *= 0.8;
    expect(gain(d, 'harbour')).toBeLessThan(-60_000);
    apply(d, { type: 'close', id: 'harbour' });
    if (d.contracts[0].status === 'done') done.add('throw');
    expect([...done].sort()).toEqual(CONTRACTS.map((c) => c.kind).sort());
  });

  it('cost you if you take one and fail', () => {
    const d = open(1);
    d.contracts = [
      {
        kind: 'nerve',
        from: '',
        title: '',
        pitch: '',
        reward: 10,
        forfeit: 100_000,
        goal: 1,
        progress: 0,
        status: 'open',
      },
    ];
    run(d);
    expect(worth(d)).toBe(STANDARD_DAY.cash - 100_000);
  });
});

describe('balance: the game rewards playing well', () => {
  const typical = (style: string) =>
    quantiles(Array.from({ length: 160 }, (_, i) => worth(play(i + 1, STYLES[style]))))[1];
  it('pays more for nerve than for selling early, and more again for sabotage and contracts', () => {
    const order = ['clicks at random', 'first-timer', 'sells early', 'holds nerve', '+ sabotage', '+ contracts'].map(
      typical,
    );
    expect(order).toEqual(order.slice().sort((a, b) => a - b));
    expect(order[0]).toBeLessThan(STANDARD_DAY.cash * 1.3);
  });
});

describe('content', () => {
  it('has enough headlines, and nothing twice', () => {
    const lines = TRADEABLES.flatMap((t) => [...t.up, ...t.down, t.sabotage]);
    expect(new Set(lines).size).toBe(lines.length);
    for (const t of TRADEABLES) expect(Math.min(t.up.length, t.down.length)).toBeGreaterThanOrEqual(3);
    expect(BULLETINS).toHaveLength(9);
  });
});
