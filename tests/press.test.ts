import { describe, it, expect } from 'vitest';
import { apply, createDay, post, step, STANDARD_DAY, type Day } from '../src/sim/day';
import { CONTRACTS, CONTRACT_IDS, pairing, type Contract, type StandId } from '../src/sim/content';
import { proposals, newCampaign, ring } from '../src/story/campaign';
import { demand, outstanding } from '../src/sim/press';
import { settleDesk } from '../src/sim/desk';

function desk(...contracts: Contract[]) {
  const d = createDay(8, { ...STANDARD_DAY, contracts, chips: 100, board: ['harbour', 'land', 'lemon'] });
  apply(d, { type: 'ring' });
  // Most fixtures begin with a lit desk. Exercise both halves of the opening below.
  d.desk.press.buy = d.desk.press.short = true;
  return d;
}
function move(d: Day, id: StandId, n: number, short = false) {
  // The next order is placed during a real warning.
  const s = d.stands[id];
  if (id === 'harbour') s.n.still = d.t + 1;
  else if (id === 'land') {
    s.phase = 'gather';
    s.n.next = d.t + 2;
    s.n.train = 0;
    s.s.trains = '+-';
  } else {
    s.phase = 'gather';
    s.s.prop = 'suit';
  }
  apply(d, { type: short ? 'short' : 'buy', id });
  d.moves = [{ id, key: id + ':move:' + d.t, base: short ? -n : n, disaster: false }];
  post(d, 1);
  d.t++;
}
function done(d: Day) {
  const job = createDay(8, { ...STANDARD_DAY, jobs: [{ kind: 'grace', client: 'crumb', costs: 20, pays: 30 }] })
    .jobs[0];
  job.status = 'kept';
  d.hand += job.pays;
  d.jobs.push(job);
  demand(d, job);
}
describe('permanent terms', () => {
  it('offers one from each faction, visits the entire deck before repeats and allows a single signature', () => {
    const c = newCampaign(64);
    const seen = new Set<Contract>();
    for (let day = 1; day <= 7; day++) {
      Object.assign(c, { day, evening: true, rung: false });
      const row = proposals(c);
      expect(row.map((k) => CONTRACTS[k][0])).toEqual(['council', 'church', 'machine', 'bay']);
      if (day === 1 || day === 7) expect(row).toEqual(['set', 'confess', 'belt', 'hunger']);
      if (day <= 6)
        for (const k of row) {
          expect(seen.has(k)).toBe(false);
          seen.add(k);
        }
      expect(ring(c, row[0])).toBe(true);
      expect(ring(c, row[1])).toBe(false);
    }
    expect(seen).toEqual(new Set(CONTRACT_IDS));
    expect(seen.size).toBe(24);
    expect(c.contracts).toHaveLength(7);
  });
  it('lights once on two winning sides and pays from the next move', () => {
    const d = desk('loaves');
    d.desk.press.buy = d.desk.press.short = false;
    move(d, 'land', 1);
    move(d, 'land', 1);
    move(d, 'land', -1, true);
    expect(d.desk.press).toMatchObject({ buy: true, short: false, wins: 0 });
    move(d, 'lemon', 1, true);
    expect(d.hand).toBe(102);
    move(d, 'land', 1);
    expect(d.hand).toBe(107);
    expect(d.events.filter((e) => e.type === 'lit')).toHaveLength(1);
  });
  it('keeps an early order immediately tradable without printing a bonus', () => {
    const d = desk('public', 'loaves');
    apply(d, { type: 'buy', id: 'land' });
    move(d, 'land', 1);
    expect(d.hand).toBe(101);
    expect(d.desk.press.wins).toBe(0);
    expect(apply(d, { type: 'cash', id: 'land' })).toBe(true);
    move(d, 'land', 1);
    expect(d.hand).toBe(108);
  });
  it('shows exactly how one chip became seventy, with no recursive copies', () => {
    const d = desk('sabbath', 'paper', 'loaves');
    for (let i = 0; i < 7; i++) move(d, 'land', 1);
    const best = d.desk.press.best!;
    expect(best).toMatchObject({
      id: 'land',
      base: 1,
      total: 70,
      parts: [
        { card: 'loaves', gain: 4 },
        { card: 'paper', gain: 5 },
        { card: 'sabbath', gain: 60 },
      ],
    });
    expect(pairing(best.parts.map((p) => p.card))).toBe('Vatican Printing Press');
    expect(d.hand).toBe(229);
    settleDesk(d);
    expect(d.hand).toBe(228);
  });
  it('separates the first win at each stall from the first trade, and resets the route on loss', () => {
    const d = desk('set', 'tape', 'public', 'street');
    move(d, 'harbour', 1);
    move(d, 'land', -1);
    expect(d.desk.press.tape).toBe(0);
    move(d, 'harbour', 5);
    move(d, 'land', 2);
    move(d, 'lemon', 3);
    expect(d.effects.council).toBe(2 + 6 + 6 + 18 + 2);
    expect(d.desk.press.stamps).toEqual({});
    move(d, 'lemon', -1);
    move(d, 'land', 3);
    expect(d.desk.press.street).toEqual(['harbour', 'land']);
    expect(d.effects.council).toBe(34);
  });
  it('makes a loss insure, charge and prime the reverse trade at that stall', () => {
    const d = desk('cover', 'cover', 'revive', 'confess', 'scrap');
    move(d, 'land', 3);
    move(d, 'land', -7);
    expect(d.effects.council).toBe(2);
    move(d, 'lemon', 1);
    expect(d.effects.machine).toBe(12);
    move(d, 'land', 4, true);
    expect(d.effects.church).toBe(15);
    move(d, 'land', -2);
    move(d, 'land', -1);
    move(d, 'land', 3, true);
    expect(d.effects.church).toBe(15);
  });
  it('records the direction pattern and rings only after 3 different reversals', () => {
    const d = desk('punch', 'bells');
    for (const id of d.board) move(d, id, 2);
    for (const id of d.board) move(d, id, 2);
    expect(d.effects.machine).toBe(24);
    for (const id of d.board) move(d, id, 2, true);
    expect(d.effects.church).toBe(2);
  });
  it('gives switches the full six steps, with one timed replay and a cooldown', () => {
    const d = desk('belt', 'turbo');
    for (let i = 0; i < 7; i++) move(d, d.board[i % 3], 1);
    expect(d.effects.machine).toBe(2 + 4 + 6 + 8 + 10 + 12 + 3);
    move(d, 'harbour', 2);
    expect(d.desk.line).toBe(0);
    expect(d.desk.press.line).toBe(0);
  });
  it('keeps a Bay receipt separate through a double and does not copy the stake', () => {
    const d = desk('whale', 'hunger', 'depth', 'greed', 'tide', 'paper');
    move(d, 'harbour', 2, true);
    expect(d.desk.bonus).toBe(4 + 2 + 3 + 1);
    apply(d, { type: 'double' });
    expect(d.desk.stake).toBe(10);
    d.t = d.setup.seconds - 30;
    move(d, 'land', 1, true);
    expect(d.desk.bonus).toBe(22 + 8 + 4 + 6 + 1 + 1);
    expect(d.hand).toBe(103);
    apply(d, { type: 'take' });
    expect(d.hand).toBe(145);
    expect(d.desk.press.doubles).toBe(0);
  });
  it('prints one job receipt, clearing stored losses, the best win and the last invoice', () => {
    const d = desk('memory', 'expenses', 'pardon', 'blood', 'paper');
    move(d, 'land', 4);
    move(d, 'land', -7);
    move(d, 'lemon', -2);
    const j = createDay(8, { ...STANDARD_DAY, jobs: [{ kind: 'says', client: 'pip', pays: 30, costs: 20 }] }).jobs[0];
    Object.assign(j, { status: 'broken', costs: 7, owed: 13 });
    d.jobs.push(j);
    d.hand -= 7;
    demand(d, j);
    move(d, 'land', 2);
    expect(d.desk.bonus).toBe(6);
    done(d);
    expect(outstanding(d)).toBe(0);
    expect(d.desk.press.best).toMatchObject({ base: 30, total: 30 + 4 + 8 + 7 - 2 - 1 + 4 });
    done(d);
    expect(d.effects).toEqual({ machine: 8, council: 8, church: 3, bay: -2 });
  });
  it('collects unpaid invoices from the Bay, leaves the emergency float and writes off the rest at close', () => {
    const d = createDay(1, {
      ...STANDARD_DAY,
      seconds: 4,
      chips: 5,
      jobs: [{ kind: 'grace', client: 'crumb', pays: 30, costs: 20 }],
    });
    apply(d, { type: 'ring' });
    Object.assign(d.jobs[0], { status: 'broken', costs: 5, owed: 15 });
    d.queue = [];
    d.hand = 0;
    step(d);
    expect(d.hand).toBe(5);
    expect(outstanding(d)).toBe(15);
    d.desk.bonus = 7;
    expect(apply(d, { type: 'take' })).toBe(true);
    expect(d.hand).toBe(5);
    expect(outstanding(d)).toBe(8);
    expect(d.events).toContainEqual({ type: 'invoice', who: 'crumb', n: 7 });
    while (d.phase === 'market') step(d);
    expect(d.jobs[0].costs).toBe(12);
    expect(outstanding(d)).toBe(0);
    expect(d.hand).toBe(5);
  });
});
