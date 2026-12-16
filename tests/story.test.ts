import { describe, expect, it } from 'vitest';
import { STANDS } from '../src/sim/content';
import { apply, createDay, step, type Command, type Day } from '../src/sim/day';
import { APPROVED } from '../src/story/approved';
import {
  PAWN,
  SAVE_VERSION,
  agree,
  bankDay,
  daySeed,
  deskCash,
  newCampaign,
  nextDay,
  pitchFor,
  say,
  script,
  setupFor,
  upgrade,
  type Promise_,
} from '../src/story/campaign';
import { CLIENTS, type Answer } from '../src/story/clients';
import { DAYS } from '../src/story/days';
import { HALFWAY_DAY, halfway } from '../src/story/demo';
import { Director } from '../src/story/director';
import { TALKS, talkFor, type Faction } from '../src/story/factions';
import { aftermathLines, bill, epilogue } from '../src/story/lines';
import { makePage } from '../src/story/paper';
import { TUTORIAL } from '../src/story/tutorial';

const finish = (d: Day) => {
  apply(d, { type: 'ring' });
  while (d.phase === 'market') step(d);
  apply(d, { type: 'goHome' });
  return d;
};

describe('the ten days', () => {
  it('can be played through with any mix of answers, staying late every night', () => {
    const answers: Answer[] = ['yes', 'collude', 'lie', 'no'];
    for (let seed = 1; seed <= 12; seed++) {
      const c = newCampaign(seed);
      let days = 0;
      do {
        const promises: Promise_[] = script(c).clients.map((id, i) => ({
          client: id,
          answer: answers[(seed + i + days) % 4],
          pitch: pitchFor(c, id),
          fee: 1,
        }));
        const d = finish(createDay(daySeed(c), setupFor(c, promises)));
        expect(d.board.length).toBeLessThanOrEqual(4);
        for (const j of d.jobs) if (j.target) expect(d.board).toContain(j.target);
        bankDay(c, d);
        for (const f of ['council', 'church', 'machine', 'deep'] as Faction[]) {
          const t = talkFor(f, c.favour[f], c.heard)!;
          let r = t.steps.start.replies[(seed + days) % t.steps.start.replies.length];
          say(c, t.id, r);
          while (r.to) say(c, t.id, (r = t.steps[r.to].replies[seed % t.steps[r.to].replies.length]));
        }
        expect(Number.isFinite(c.bank) && c.bank >= 0).toBe(true);
        days++;
      } while (nextDay(c));
      expect(days).toBe(10);
    }
  });

  it('gets more expensive every day, and shows every stand by the end', () => {
    const prices = DAYS.map((d) => d.setup.seatPrice);
    expect(prices).toEqual(prices.slice().sort((a, b) => a - b));
    expect(new Set(DAYS.flatMap((d) => d.setup.pool)).size).toBe(STANDS.length);
  });

  it('never ends the story early: after losing everything you still get a desk', () => {
    const c = { ...newCampaign(1), day: 5, bank: 0 };
    expect(deskCash(c)).toBe(PAWN);
  });

  it('starts the demo halfway, having met everyone from the first half, and plays to the end', () => {
    const c = halfway(3);
    expect(c.day).toBe(HALFWAY_DAY);
    expect(upgrade(JSON.parse(JSON.stringify(c)))).toEqual(c);
    const met = new Set(DAYS.slice(0, HALFWAY_DAY - 1).flatMap((d) => d.clients));
    expect(Object.keys(c.clients).sort()).toEqual([...met].sort());
    let days = 0;
    do {
      bankDay(c, finish(createDay(daySeed(c), setupFor(c))));
      days++;
    } while (nextDay(c));
    expect(days).toBe(DAYS.length - HALFWAY_DAY + 1);
  });

  it('loads saves from the first version of the game', () => {
    const c = upgrade({ version: 1, seed: 4, day: 3, bank: 5e6, memory: { ruins: 2 }, history: [] })!;
    expect(c).toMatchObject({ version: SAVE_VERSION, day: 3, bank: 5e6, favour: { church: 0 } });
    expect(upgrade(null)).toBeNull();
    expect(upgrade({ nonsense: true })).toBeNull();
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
    for (let i = 0; day.phase === 'market' && i < 3000; i++) {
      const u = director.blocked?.until;
      if (u) {
        asked.push(`${u.do} ${u.id}`);
        const c: Command = { type: u.do, id: u.id };
        expect(director.allows(c)).toBe(true);
        expect(apply(day, c)).toBe(true);
      } else step(day);
      director.feed(day, day.events.splice(0));
    }
    return { day, asked };
  };
  it('teaches buy, cash in, short, and never gets stuck', () => {
    const { day, asked } = obey();
    expect(asked).toEqual(['buy candle', 'close candle', 'short harbour']);
    expect(day.phase).toBe('lastcall');
  });
  it('makes you money if you just do as you are told', () => {
    expect(obey().day.cash).toBeGreaterThan(TUTORIAL.setup.cash * 1.1);
  });
});

describe('clients', () => {
  it('say something different depending on whether you kept your word', () => {
    for (const { id, visits } of CLIENTS) {
      expect(new Set(Object.values(visits).map((v) => v.hello)).size).toBe(3);
      const c = newCampaign(1);
      expect(pitchFor(c, id)).toBe(visits.first);
      c.clients[id] = { visits: 1, last: 'broken' };
      expect(pitchFor(c, id)).toBe(visits.broken);
    }
  });
  it('pay an advance when lied to, and warn you when colluding', () => {
    const p = (answer: Answer): Promise_ => ({ client: 'pellow', answer, pitch: CLIENTS[0].visits.first, fee: 1 });
    expect(agree([p('lie')], 1e6)).toMatchObject({ advance: 150_000, waves: [] });
    expect(agree([p('collude')], 1e6).waves[0]).toMatchObject({ id: 'harbour', dir: -1, at: 40 });
    expect(agree([p('no')], 1e6).jobs).toHaveLength(0);
  });
});

describe('after hours', () => {
  it('has a conversation for every faction in every mood, and every reply leads somewhere', () => {
    for (const f of ['council', 'church', 'machine', 'deep'] as Faction[])
      for (const n of [-4, 0, 4]) expect(talkFor(f, n, [])).toBeTruthy();
    for (const t of TALKS)
      for (const s of Object.values(t.steps))
        for (const r of s.replies) expect(r.to ? t.steps[r.to] : r.back, `${t.id}: ${r.say}`).toBeTruthy();
  });
  it('changes tomorrow: the paper, and the pit', () => {
    const c = newCampaign(1);
    const t = TALKS.find((x) => x.id === 'bricks')!;
    const before = setupFor({ ...c, day: 4 }).need[0];
    say(c, t.id, t.steps.start.replies[0]);
    nextDay(c);
    c.day = 4;
    expect(setupFor(c).need[0]).toBe(before + 1);
    expect(makePage(script(c).headline, script(c).clients, c.day, setupFor(c).need, c).yours[0].title).toContain(
      'four bricks',
    );
  });
});

describe('words', () => {
  it('has something to say after every kind of day, and never mourns anyone', () => {
    for (const ending of ['won', 'lost', 'took', 'home'] as const)
      for (const flooded of [true, false])
        for (const ruins of [0, 1, 2]) {
          const d = {
            ...createDay(1),
            ending,
            flooded,
            ruins,
            inconvenienced: 1200,
            side: flooded ? ('flood' as const) : ('hold' as const),
          };
          expect(aftermathLines(d).length).toBeGreaterThanOrEqual(2);
          expect(bill(d).length).toBeGreaterThanOrEqual(2);
        }
    for (let i = 0; i < 8; i++)
      expect(epilogue({ you: !!(i & 1), mags: !!(i & 2), oswin: !!(i & 4) }).title).toBeTruthy();
  });
  it('only approves things that exist', () => {
    const ids = [
      ...CLIENTS.map((c) => `client:${c.id}`),
      ...TALKS.map((t) => `talk:${t.id}`),
      ...STANDS.map((s) => `stand:${s.id}`),
      ...DAYS.map((_, i) => `day:${i + 1}`),
    ];
    for (const a of APPROVED) expect(ids).toContain(a);
  });
});
