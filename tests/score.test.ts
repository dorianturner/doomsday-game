import type { ClientId } from '../src/sim/types';
import { describe, it, expect } from 'vitest';
import { apply, createDay, step, asks, tell, openStalls, type Day, type StandId } from '../src/sim/day';
import { newCampaign, setupFor, visitsToday } from '../src/story/campaign';
import { DAYS } from '../src/story/days';

// Follow all the instructions, even at zero. Keep the board fully occupied
// between requests to exercise the drill and Vane's fallback.
function oblige(d: Day) {
  const m = d.moment;
  if (m?.kind === 'grace') apply(d, { type: 'answer', n: 0 });
  if (!m) for (const id of d.board) apply(d, { id, type: 'buy' });
  if (!m || d.t < m.from + 1) return;
  const id = m.targets[0];
  if (m.kind === 'dare' && tell(d, id).next) apply(d, { id, type: tell(d, id).next === 1 ? 'buy' : 'short' });
  if (m.kind === 'slide' && d.t >= m.at) apply(d, { type: 'answer', n: 0 });
  if (m.kind === 'drill') for (const id of d.board) apply(d, { id, type: 'cash' });
  if (m.kind === 'offer') apply(d, { type: 'answer', n: m.answer });
}

describe('the score as played', () => {
  it('introduces eight stalls, keeping seats stable and giving each new stall a separate first cue', () => {
    const seen = new Set<StandId>();
    for (const [i, day] of DAYS.entries()) {
      expect(day.board).toEqual(
        ['harbour', 'candle', 'lemon', 'land', 'miracle', 'lifeboat', 'machine', 'auction'].slice(
          0,
          [3, 5, 6, 7, 8, 8, 8][i],
        ),
      );
      const starts = day.setup.plans.slice().sort((a, b) => a.at - b.at);
      for (const p of starts) {
        if (seen.has(p.id)) continue;
        expect(
          starts
            .filter((q) => q.at === p.at)
            .map((q) => q.id)
            .sort(),
        ).toEqual(p.id === 'machine' ? ['land', 'machine'] : [p.id]);
        seen.add(p.id);
      }
      expect([...seen].sort()).toEqual([...day.board].sort());
    }
    expect(seen.size).toBe(8);
  });
  it.each(DAYS.map((_, i) => i + 1))('day %i plays every round through, with two quiet intervals', (day) => {
    const variants = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
      const c = { ...newCampaign(seed), day, caller: day === 1 ? null : ('machine' as const) };
      const setup = setupFor(
        c,
        visitsToday(c).map(([client, visit]) => ({ client, visit, taken: true })),
      );
      if (day >= 3) setup.foes = ['crumb', 'vane'];
      const d = createDay(seed, setup);
      apply(d, { type: 'ring' });
      expect(openStalls(d)).toEqual(DAYS[day - 1].board);
      const starts: string[] = [],
        ends: StandId[] = [],
        contents: string[] = [];
      const quiet = [0, 0],
        waves = [0, 0, 0];
      const times: Record<string, number> = {};
      let tide = -1;
      const directions: Record<string, number> = {};
      const asksMade: Record<string, number> = {};
      let shortest = Infinity;
      while (d.phase === 'market') {
        oblige(d);
        for (const id of d.board) {
          const dir = tell(d, id).next;
          if (dir !== directions[id]) {
            directions[id] = dir;
            times[id] = d.t;
          }
        }
        const foe = d.moment?.kind === 'foe' ? d.moment : null;
        const lawyer = d.stands.lemon;
        const target = lawyer?.phase === 'gather' ? lawyer.s.target : '';
        const raised = lawyer?.since;
        step(d);
        const n = d.board.filter((id) => asks(d, id)).length;
        const lull = setup.lulls.findIndex(([a, b]) => d.t >= a && d.t < b);
        const active = d.board.filter((id) => tell(d, id).next).length;
        if (!active && d.phase === 'market') throw Error('empty at ' + d.t);
        if (lull >= 0 && d.resting && active === 1) quiet[lull]++;
        const wave = setup.lulls.filter(([, b]) => b <= d.t).length;
        waves[wave] = Math.max(waves[wave], n);
        for (const m of d.moves) {
          if (m.key.includes(':sued')) {
            expect(m.id).toBe(target);
            expect(m.base).toBe(-2);
            shortest = Math.min(shortest, d.t - raised);
            continue;
          }
          if (/:(crumb|vane)/.test(m.key)) {
            expect(foe?.targets).toContain(m.id);
            expect(Math.sign(m.base)).toBe(foe?.dir);
            shortest = Math.min(shortest, d.t - foe!.from);
            continue;
          }
          if (Math.sign(m.base) !== directions[m.id]) throw Error(m.key + ' wrong at ' + d.t);
          shortest = Math.min(shortest, d.t - times[m.id]);
          if (m.id === 'harbour') {
            expect(m.key.endsWith(':tide')).toBe(true);
            if (!d.stands.harbour.n.len) ends.push('harbour');
          }
        }
        for (const e of d.events.splice(0)) {
          if (e.type === 'start' || (e.type === 'beat' && e.what === 'stops')) starts.push(e.id + ' ' + d.t);
          if (e.type === 'settle' && (e.id !== 'candle' || e.why === 'good')) ends.push(e.id);
          if (e.type === 'moment') asksMade[e.m.kind] = (asksMade[e.m.kind] ?? 0) + 1;
          if (e.type === 'beat' && e.id === 'harbour' && e.what === 'tide') {
            tide = -tide;
            expect(e.dir).toBe(tide);
          }
          if (e.type === 'beat') contents.push(e.what + e.dir);
        }
      }
      variants.add(contents.join());
      expect(shortest).toBeGreaterThanOrEqual(2.5);
      expect(starts.sort()).toEqual(setup.plans.map((p) => p.id + ' ' + p.at).sort());
      expect(ends.sort()).toEqual(setup.plans.map((p) => p.id).sort());
      expect(d.board.every((id) => !tell(d, id).next)).toBe(true);
      expect(quiet).toEqual(setup.lulls.map(([a, b]) => Math.round((b - a) * 10)));
      expect(Math.min(...quiet)).toBeGreaterThanOrEqual(50);
      expect(Math.min(...waves)).toBeGreaterThan(0);
      if (day >= 8) expect(waves[2]).toBeGreaterThanOrEqual(4);
      for (const j of d.jobs) {
        if (j.kind !== 'cat') expect(asksMade[j.kind], j.kind + ' seed ' + seed).toBeGreaterThanOrEqual(j.need);
        expect(j.status).toBe('kept');
      }
      if (day > 1) expect(d.task?.status).toBe('kept');
    }
    if (day > 1) expect(variants.size).toBeGreaterThan(1);
  });
  it('finishes the copy alongside its source and omits rounds that would be cut off', () => {
    const d = createDay(1, {
      ...setupFor({ ...newCampaign(1), day: 7 }),
      seconds: 22,
      plans: [
        { id: 'machine', at: 1, s: { copy: 'harbour' } },
        { id: 'harbour', at: 1 },
        { id: 'machine', at: 16, s: { copy: 'harbour' } },
        { id: 'land', at: 7 },
        { id: 'harbour', at: 16 },
        { id: 'miracle', at: 17.5 },
        { id: 'lemon', at: 18.1 },
        { id: 'lifeboat', at: 12 },
        { id: 'candle', at: 2, n: { leanAt: 4 } },
      ],
    });
    apply(d, { type: 'ring' });
    while (d.phase === 'market') step(d);
    expect(d.events.filter((e) => e.type === 'start')).toHaveLength(1);
    expect(d.events.filter((e) => e.type === 'beat').map((e) => e.what)).toEqual(['stops', 'tide', 'print']);
    expect(d.board.every((id) => !tell(d, id).next)).toBe(true);
  });
});

describe('the last day', () => {
  const last = (friends: ClientId[] = []) => {
    const setup = { ...setupFor({ ...newCampaign(1), day: 7 }), friends };
    const d = createDay(1, setup);
    apply(d, { type: 'ring' });
    return d;
  };
  it('has everybody run past in the first third, and friends throw you chips', () => {
    const d = last(['thrupp', 'crumb']);
    const ran: [string, number][] = [];
    while (d.t < d.setup.lulls[0][0])
      (step(d), d.events.splice(0).forEach((e) => e.type === 'leaver' && ran.push([e.who, e.n])));
    expect(ran.map(([who]) => who)).toEqual(['pellow', 'hoshino', 'pip', 'thrupp', 'crumb', 'vane']);
    expect(ran.filter(([, n]) => n).map(([who]) => who)).toEqual(['thrupp', 'crumb']);
    expect(d.gifts).toMatchObject({ thrupp: 2, crumb: 2 });
  });
  it('sends all eight at once when the horn goes, having said so', () => {
    const horn = DAYS[6].setup.acts!.find((a) => a.what === 'horn')!.at;
    const warned = DAYS[6].beats.find((b) => b.lines.some((l) => /double/.test(l.text)))!;
    expect('time' in warned.when && warned.when.time).toBeLessThanOrEqual(horn - 2.6);
    const d = last();
    let most = 0;
    while (d.phase === 'market') {
      step(d);
      if (d.t >= horn) most = Math.max(most, d.board.filter((id) => tell(d, id).next).length);
    }
    expect(most).toBe(8);
  });
  it('pays double for wins after the horn, and never for losses', () => {
    const plain = DAYS[6].setup.acts!.filter((a) => a.what !== 'horn');
    for (const type of ['buy', 'short'] as const) {
      const gains = [DAYS[6].setup.acts!, plain].map((acts) => {
        const d = createDay(1, { ...setupFor({ ...newCampaign(1), day: 7 }), acts, chips: 500 });
        apply(d, { type: 'ring' });
        const got: { t: number; id: string; gain: number }[] = [];
        while (d.phase === 'market') {
          for (const id of d.board) if (!d.pos[id]) apply(d, { type, id });
          step(d);
          for (const e of d.events.splice(0)) if (e.type === 'trade') got.push({ t: d.t, id: e.id, gain: e.gain });
        }
        return got;
      });
      expect(gains[0].map(({ t, id }) => [t, id])).toEqual(gains[1].map(({ t, id }) => [t, id]));
      gains[1].forEach((g, i) => expect(gains[0][i].gain).toBe(g.t >= 90 && g.gain > 0 ? g.gain * 2 : g.gain));
      expect(gains[1].some((g) => g.t >= 90 && g.gain > 0)).toBe(true);
    }
  });
});
