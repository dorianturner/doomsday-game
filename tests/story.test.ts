import { describe, expect, it } from 'vitest';
import { STANDARD_DAY, apply, createDay, night, step, type Command, type Day } from '../src/sim/day';
import { TRADEABLES } from '../src/sim/content';
import { PAWN, bankDay, daySeed, deskCash, newCampaign, nextDay, setupFor } from '../src/story/campaign';
import { DAYS } from '../src/story/days';
import { Director } from '../src/story/director';
import { aftermathLines, epilogue } from '../src/story/lines';
import { OPENING } from '../src/story/opening';
import { TUTORIAL } from '../src/story/tutorial';

describe('the ten days', () => {
  it('has ten, and every one can be set up and finished', () => {
    expect(DAYS).toHaveLength(10);
    const c = newCampaign(9);
    let days = 0;
    do {
      const d = createDay(daySeed(c), setupFor(c));
      apply(d, { type: 'ring' });
      while (d.phase === 'market') step(d);
      apply(d, { type: 'goHome' });
      bankDay(c, d);
      days++;
    } while (nextDay(c));
    expect(days).toBe(10);
    expect(c.history).toHaveLength(10);
  });

  it('gets more expensive every day', () => {
    const prices = DAYS.map((d) => d.setup.seatPrice);
    expect(prices).toEqual(prices.slice().sort((a, b) => a - b));
  });

  it('shows every tradeable by the end', () => {
    const seen = new Set(DAYS.flatMap((d) => d.setup.pool));
    expect(seen.size).toBe(TRADEABLES.length);
  });

  it('never ends the story early: after losing everything you still get a desk', () => {
    const c = newCampaign(1);
    c.day = 5;
    c.bank = 0;
    expect(deskCash(c)).toBe(PAWN);
  });

  it('keeps money you did not put on the desk', () => {
    const c = newCampaign(1);
    c.day = 4;
    c.bank = 10e6;
    const d = createDay(1, setupFor(c));
    Object.assign(d, { cash: 0, phase: 'done', ending: 'lost' });
    bankDay(c, d);
    expect(c.bank).toBe(10e6 - d.setup.cash);
  });
});

describe('the tutorial', () => {
  /** Plays like someone who does exactly what they are told and nothing else. */
  const obey = (): { day: Day; asked: string[] } => {
    const day = createDay(1, TUTORIAL.setup);
    const director = new Director(TUTORIAL.beats);
    apply(day, { type: 'ring' });
    const asked: string[] = [];
    director.feed(day, []);
    for (let i = 0; day.phase === 'market' && i < 2000; i++) {
      const u = director.blocked?.until;
      if (u) {
        asked.push(`${u.do} ${u.id}`);
        const c: Command = { type: u.do, id: u.id };
        expect(director.allows(c)).toBe(true);
        expect(director.allows({ type: 'buy', id: 'candle' })).toBe(false);
        expect(apply(day, c)).toBe(true);
      } else step(day);
      director.feed(day, day.events.splice(0));
    }
    return { day, asked };
  };

  it('teaches short, then close, and never gets stuck', () => {
    const { day, asked } = obey();
    expect(asked).toEqual(['short harbour', 'close harbour']);
    expect(day.phase).toBe('lastcall');
  });

  it('makes you money if you just do as you are told', () => {
    expect(obey().day.cash).toBeGreaterThan(TUTORIAL.setup.cash * 1.1);
  });
});

describe('the director', () => {
  it('plays each beat once, and only if its condition holds', () => {
    const d = createDay(1);
    const dir = new Director([
      { when: { phase: 'market' }, lines: [{ who: 'mags', text: 'a' }] },
      { when: { time: 2 }, only: () => false, lines: [{ who: 'mags', text: 'b' }] },
    ]);
    expect(dir.feed(d, [])).toHaveLength(0);
    apply(d, { type: 'ring' });
    expect(dir.feed(d, [])).toHaveLength(1);
    while (d.t < 5) step(d);
    expect(dir.feed(d, [])).toHaveLength(0);
  });
});

describe('words', () => {
  it('has something to say after every kind of day', () => {
    for (const ending of ['won', 'lost', 'took', 'home'] as const)
      for (const flooded of [true, false])
        for (const sabotages of [0, 1, 2]) {
          const d = {
            ...createDay(1),
            ending,
            flooded,
            sabotages,
            side: flooded ? ('flood' as const) : ('hold' as const),
          };
          expect(aftermathLines(d).length).toBeGreaterThanOrEqual(2);
        }
  });

  it('has an ending for every mix of people on the ship', () => {
    for (let i = 0; i < 8; i++) {
      const e = epilogue({ you: !!(i & 1), mags: !!(i & 2), oswin: !!(i & 4) }, night(createDay(1, STANDARD_DAY)));
      expect(e.title && e.text).toBeTruthy();
    }
    expect(OPENING.length).toBeGreaterThan(0);
  });
});
