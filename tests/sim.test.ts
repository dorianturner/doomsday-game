import { describe, expect, it } from 'vitest';
import { BULLETINS, COVER, INCIDENTS, STANDS } from '../src/sim/content';
import {
  STANDARD_DAY,
  apply,
  createDay,
  floodChance,
  gain,
  on,
  open,
  risk,
  running,
  step,
  willFlood,
  worth,
  type Command,
  type Day,
  type DaySetup,
  type Job,
} from '../src/sim/day';
import { chanceAtLeast } from '../src/sim/odds';
import { STYLES, play, quantiles } from '../tools/bots';

const run = (d: Day, until = Infinity) => {
  while (d.phase === 'market' && d.t < until) step(d);
  return d;
};
const begin = (seed: number, more: Partial<DaySetup> = {}) => {
  const d = createDay(seed, { ...STANDARD_DAY, ...more });
  apply(d, { type: 'ring' });
  return d;
};
const tame: Partial<DaySetup> = { wild: false, incidents: [], boardSize: 2, pool: ['harbour', 'candle'] };
const job = (j: Partial<Job>): Job => ({
  client: 'pellow',
  kind: 'avoid',
  goal: 0,
  reward: 100_000,
  forfeit: 50_000,
  title: '',
  status: 'open',
  ...j,
});

describe('a day', () => {
  it('is the same every time from the same seed and the same moves', () => {
    const go = () => {
      const d = begin(42);
      run(d, 5);
      apply(d, { type: 'buy', id: 'harbour', bet: 1 });
      run(d, 20);
      apply(d, { type: 'ruin', id: 'harbour' });
      return JSON.stringify(run(d));
    };
    expect(go()).toBe(go());
  });

  it('survives being saved and loaded half way through', () => {
    const a = run(begin(7), 45);
    a.events.length = 0;
    const b: Day = JSON.parse(JSON.stringify(a).replace('"nextAd":null', '"nextAd":1e999'));
    expect(JSON.stringify(run(b))).toBe(JSON.stringify(run(a)));
  });

  it('never leaves you with negative or broken money, however badly you play', () => {
    for (let seed = 1; seed <= 120; seed++)
      for (const w of play(seed, 'random').wealth) expect(Number.isFinite(w) && w >= 0).toBe(true);
  });

  it('never loses more than you bet', () => {
    const d = begin(3, tame);
    apply(d, { type: 'buy', id: 'harbour', bet: 0 });
    d.stands.harbour.price = 1;
    expect(gain(d, 'harbour')).toBe(-100_000);
  });

  it('refuses moves that are not allowed', () => {
    const d = createDay(3);
    const no = (c: Command) => expect(apply(d, c)).toBe(false);
    no({ type: 'buy', id: 'harbour' });
    no({ type: 'pull' });
    apply(d, { type: 'ring' });
    no({ type: 'pull' });
    no({ type: 'close', id: 'harbour' });
    no({ type: 'shoo', id: 'harbour' });
    apply(d, { type: 'buy', id: 'harbour' });
    no({ type: 'short', id: 'harbour' });
    const relics = begin(1, { invited: ['relic'] });
    expect(apply(relics, { type: 'short', id: 'relic' })).toBe(false);
  });
});

describe('a run', () => {
  it('warns you first: people run before the price does', () => {
    const d = begin(1, { ...tame, waves: [{ id: 'candle', dir: 1, at: 5 }] });
    run(d, 6);
    expect(d.stands.candle.mood).toBe('gathering');
    run(d, 8.5);
    expect(d.stands.candle.mood).toBe('bubble');
  });

  it('shows the true chance of ending', () => {
    // Start a great many runs, look at the risk on screen, and count how many really end in the next tenth of a second.
    let shown = 0;
    let ended = 0;
    for (let seed = 1; seed <= 700; seed++) {
      const d = begin(seed, { ...tame, waves: [{ id: 'candle', dir: seed % 2 ? 1 : -1, at: 1 }] });
      for (let i = 0; i < 260; i++) {
        const s = d.stands.candle;
        const was = running(s);
        const p = risk({ ...d, t: Math.round((d.t + 0.1) * 10) / 10 }, 'candle');
        step(d);
        if (!was) continue;
        shown += 1 - (1 - p) ** 0.1;
        if (!running(s)) ended++;
      }
    }
    expect(ended).toBeGreaterThan(400);
    expect(Math.abs(shown / ended - 1)).toBeLessThan(0.1);
  });

  it('gets riskier the longer it lasts, and always lands worse than it began', () => {
    for (let seed = 1; seed < 40; seed++) {
      const d = begin(seed, { ...tame, waves: [{ id: 'candle', dir: 1, at: 1 }] });
      let before = 0;
      while (d.stands.candle.mood !== 'dazed') {
        step(d);
        const r = risk(d, 'candle');
        if (r) expect(r).toBeGreaterThanOrEqual(before);
        before = r;
      }
      expect(d.stands.candle.price).toBeLessThan(d.stands.candle.from);
    }
  });

  it('can be ruined, at the cost of a metre of sea', () => {
    const d = begin(2, { ...tame, waves: [{ id: 'candle', dir: 1, at: 1, safe: 60 }] });
    run(d, 12);
    const { need } = d;
    expect(apply(d, { type: 'ruin', id: 'candle' })).toBe(true);
    run(d, 15);
    expect(d.stands.candle.mood).not.toBe('bubble');
    expect(d.need).toBe(need - 1);
  });
});

describe('things going wrong', () => {
  const withOnly = (kind: 'explosion' | 'goose' | 'stare' | 'blackout', seed = 1) =>
    begin(seed, { ...tame, incidents: [kind] });

  it.each(['explosion', 'goose', 'stare', 'blackout'] as const)('%s always warns you first', (kind) => {
    const d = withOnly(kind);
    let warned = 0;
    while (d.phase === 'market') {
      step(d);
      for (const e of d.events.splice(0)) {
        if (e.type === 'warning') warned = d.t;
        if (e.type === 'incident') expect(d.t - warned).toBeGreaterThanOrEqual(INCIDENTS[kind].warn - 0.15);
      }
    }
    expect(warned).toBeGreaterThan(0);
  });

  it('stops you trading for ten seconds after the boiler goes, while your bets carry on', () => {
    const d = withOnly('explosion');
    run(d, 10);
    apply(d, { type: 'buy', id: 'harbour' });
    while (!on(d, 'explosion')) step(d);
    const start = d.t;
    const { price } = d.stands.harbour;
    expect(apply(d, { type: 'close', id: 'harbour' })).toBe(false);
    while (on(d, 'explosion')) step(d);
    expect(d.t - start).toBeCloseTo(10, 0);
    expect(d.stands.harbour.price).not.toBe(price);
    expect(apply(d, { type: 'close', id: 'harbour' })).toBe(true);
  });

  it('pays out if you bought the cover', () => {
    const d = withOnly('explosion');
    d.ads.push({ n: 99, stand: 'harbour', cover: true, at: 0 });
    while (d.incidents[0].stage !== 'warning') step(d);
    const { cash } = d;
    expect(apply(d, { type: 'takeCover', n: 99 })).toBe(true);
    while (!on(d, 'explosion')) step(d);
    expect(d.cash).toBe(cash - COVER.cost + COVER.pays);
  });

  it('never puts more than two adverts up at once', () => {
    for (let seed = 1; seed < 40; seed++) {
      const d = begin(seed);
      while (d.phase === 'market') {
        step(d);
        expect(d.ads.length).toBeLessThanOrEqual(2);
      }
    }
  });

  it('lets you shoo the goose', () => {
    const d = withOnly('goose');
    while (!on(d, 'goose')) step(d);
    const id = on(d, 'goose')!.stand!;
    expect(open(d, id)).toBe(false);
    for (let i = 0; i < 3; i++) apply(d, { type: 'shoo', id });
    step(d);
    expect(open(d, id)).toBe(true);
  });
});

describe('promises', () => {
  it('are kept or broken at the bell', () => {
    const d = begin(1, {
      ...tame,
      jobs: [
        job({ kind: 'avoid', target: 'candle' }),
        job({ kind: 'above', target: 'harbour', goal: 9999 }),
        job({ kind: 'below', target: 'harbour', goal: 9999 }),
      ],
    });
    run(d);
    expect(d.jobs.map((j) => j.status)).toEqual(['kept', 'broken', 'kept']);
    expect(worth(d)).toBe(1_000_000 + 200_000 - 50_000);
  });

  it('can be kept by losing, winning big, or standing next to a bang', () => {
    const d = begin(4, {
      ...tame,
      waves: [{ id: 'candle', dir: 1, at: 1, safe: 9 }],
      jobs: [
        job({ kind: 'lose', goal: 20_000 }),
        job({ kind: 'cashIn', target: 'candle', goal: 50_000 }),
        job({ kind: 'inBurst', target: 'candle' }),
      ],
    });
    run(d, 2);
    apply(d, { type: 'buy', id: 'candle' });
    run(d, 11);
    apply(d, { type: 'close', id: 'candle' });
    expect(d.jobs[1].status).toBe('kept');
    apply(d, { type: 'buy', id: 'candle' });
    while (d.stands.candle.mood === 'bubble') step(d);
    expect(d.jobs[2].status).toBe('kept');
    if (d.pos.candle) apply(d, { type: 'close', id: 'candle' });
    expect(d.jobs[0].status).toBe('kept');
  });
});

describe('the lever', () => {
  it('shows true odds', () => {
    const days = Array.from({ length: 4000 }, (_, i) => createDay(i + 1));
    for (const need of [6, 7]) {
      const g = days.filter((d) => d.need === need);
      expect(Math.abs(g.filter(willFlood).length / g.length - floodChance(g[0]))).toBeLessThan(0.04);
    }
  });

  it('pays everything or nothing', () => {
    for (let seed = 1; seed < 60; seed++) {
      const d = run(begin(seed));
      apply(d, { type: 'pull' });
      apply(d, { type: 'side', side: 'flood' });
      while (d.phase === 'lever') apply(d, { type: 'reveal' });
      expect(d.cash).toBeCloseTo(d.flooded ? d.pays : 0, 3);
    }
  });

  it('counts odds correctly at the edges', () => {
    expect(chanceAtLeast(0, [1, 2], 1)).toBe(1);
    expect(chanceAtLeast(9, [1, 2], 2)).toBe(0);
    expect(chanceAtLeast(2, [1, 2], 1)).toBe(0.5);
  });
});

describe('balance: the gamble is worth taking', () => {
  const typical = (style: string) =>
    quantiles(Array.from({ length: 160 }, (_, i) => worth(play(i + 1, STYLES[style]))))[1];
  it('pays for nerve, punishes panic, and ruins the greedy', () => {
    expect(typical('clicks at random')).toBeLessThan(STANDARD_DAY.cash);
    expect(typical('never leaves')).toBeLessThan(STANDARD_DAY.cash * 0.6);
    expect(typical('leaves early')).toBeGreaterThan(STANDARD_DAY.cash * 1.2);
    expect(typical('holds nerve')).toBeGreaterThan(typical('leaves early') * 1.4);
  });
});

describe('content', () => {
  it('has enough headlines, and nothing twice', () => {
    const lines = STANDS.flatMap((t) => [...t.up, ...t.down, t.ruin]);
    expect(new Set(lines).size).toBe(lines.length);
    for (const t of STANDS) expect(Math.min(t.up.length, t.down.length)).toBeGreaterThanOrEqual(3);
    expect(BULLETINS).toHaveLength(9);
  });
});
