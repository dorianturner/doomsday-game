import { describe, expect, it } from 'vitest';
import { apply, createDay, post, STANDARD_DAY, step, tell, type Day } from '../src/sim/day';
import { CONTRACT_IDS, type Contract, type StandId } from '../src/sim/content';
import { settleDesk } from '../src/sim/desk';
import { newCampaign, setupFor, targetChips, ticketFill } from '../src/story/campaign';
import { buyIn, chipWorth, TICKETS } from '../src/story/money';

function desk(...contracts: Contract[]) {
  const d = createDay(8, { ...STANDARD_DAY, contracts, chips: 100 });
  apply(d, { type: 'ring' });
  return d;
}
// Use the same signed whole-chip accounting as a live tick. A show can have multiple moves.
function move(d: Day, id: StandId, gain: number, short = false, key = id + ':1:' + d.t) {
  apply(d, { type: short ? 'short' : 'buy', id });
  d.moves = [{ id, key, base: short ? -gain : gain, disaster: false }];
  post(d, 1);
  d.t++;
}
describe('the desk', () => {
  it('takes a single receipt even across a gradual reversal, and never pays for its own bonus', () => {
    const d = desk('bread', 'bread', 'holiday', 'grant');
    for (const n of [1, -1, 1, 1]) move(d, 'harbour', n, false, 'harbour:1:tide');
    expect(d.desk.wins).toBe(1);
    expect(d.hand).toBe(112);
    expect(d.effects).toEqual({ church: 10, council: 0 });
    expect(d.events.filter((e) => e.type === 'combo')).toMatchObject([
      { gain: 10, chain: 1 },
      { gain: 1, chain: 2 },
      { gain: -1 },
    ]);
  });
  it('files only consecutive wins at different stalls within two seconds, and pays per circuit', () => {
    const d = desk('carbon', 'claim', 'grant', 'holiday');
    move(d, 'land', 3);
    d.t = 2;
    move(d, 'auction', 4);
    expect(d.effects.council).toBe(3 - 1 + 4 + 2);
    d.t = 4.1;
    move(d, 'lemon', 2);
    expect(d.effects.council).toBe(12);
    move(d, 'lemon', 2);
    expect(d.effects.council).toBe(12);
    move(d, 'candle', 1);
    move(d, 'harbour', 1);
    expect(d.desk.round).toEqual([]);
    expect(d.effects.council).toBe(33);
    settleDesk(d);
    expect(d.effects.council).toBe(28);
  });
  it('accounts for tithes, the smallest payout, capped recovery and an outstanding loss', () => {
    const d = desk('revival', 'tithe', 'bread', 'prayer');
    move(d, 'land', -10);
    for (let i = 0; i < 5; i++) move(d, 'auction', 3);
    expect(d.effects.church).toBe(12 + 15 - 5 - 5);
    move(d, 'lemon', 1);
    move(d, 'candle', -1);
    settleDesk(d);
    expect(d.effects.church).toBe(17 + 5 + 10 - 3 - 1);
  });
  it('stores losses, copies the last signed result and resets a completed three-win window', () => {
    const d = desk('print', 'clock', 'battery', 'line');
    move(d, 'auction', -2);
    move(d, 'land', -4);
    move(d, 'machine', 1);
    expect(d.effects.machine).toBe(14 - 4);
    move(d, 'candle', 2);
    d.t = 5;
    move(d, 'machine', 3);
    expect(d.effects.machine).toBe(10 + 1 + 2 + 2 + 6);
    expect(d.desk.recent).toHaveLength(0);
    move(d, 'machine', 1);
    expect(d.desk.line).toBe(0);
    settleDesk(d);
    expect(d.effects.machine).toBe(21 + 3 - 3 - 1);
  });
  it('awards both directions once per show, keeps the stake separate and takes the rest at the bell', () => {
    const d = desk('appetite', 'abyss', 'again', 'flood');
    move(d, 'land', 1);
    move(d, 'land', 2, true);
    expect(d.desk.bonus).toBe(1 + 2 + 12 + 4);
    expect(apply(d, { type: 'double' })).toBe(true);
    expect(apply(d, { type: 'double' })).toBe(false);
    expect(apply(d, { type: 'take' })).toBe(false);
    move(d, 'land', 1);
    expect(d.desk.bonus).toBe(38 + 3);
    expect(apply(d, { type: 'take' })).toBe(true);
    expect(d.hand).toBe(145);
    d.t = d.setup.seconds - 40;
    move(d, 'land', 1, true);
    expect(d.desk.bonus).toBe(4 + 4 + 4);
    settleDesk(d);
    expect(d.hand).toBe(155);
    expect(d.effects.bay).toBe(50);
  });
  it('loses only staked bonuses on top of printed losses and refunds an unresolved bet', () => {
    const d = desk('again', 'flood');
    move(d, 'land', 2, true);
    apply(d, { type: 'double' });
    move(d, 'land', -1, true);
    expect(d.hand).toBe(99);
    expect(d.desk).toMatchObject({ bonus: 0, stake: 0 });
    move(d, 'lemon', 1, true);
    apply(d, { type: 'double' });
    settleDesk(d);
    expect(d.hand).toBe(104);
    expect(d.desk).toMatchObject({ bonus: 0, stake: 0 });
  });
  it('never risks a bonus above the displayed limit', () => {
    const d = desk('again');
    for (let i = 0; i < 33; i++) move(d, 'land', 1, true);
    expect(d.desk.bonus).toBe(132);
    expect(apply(d, { type: 'double' })).toBe(false);
    expect(apply(d, { type: 'take' })).toBe(true);
    expect(d.hand).toBe(265);
  });
  it('expires resting orders at a new performance and accepts either side immediately', () => {
    const setup = setupFor({ ...newCampaign(2), day: 10 });
    for (const id of setup.board) {
      const d = createDay(3, setup);
      apply(d, { type: 'ring' });
      apply(d, { type: 'buy', id });
      while (d.phase === 'market' && !d.stands[id].rounds) step(d);
      expect(d.pos[id], id).toBeUndefined();
      for (const type of ['short', 'buy', 'cash'] as const) expect(apply(d, { type, id })).toBe(true);
    }
  });
  it('changes neither prices nor warnings and reconciles the whole count', () => {
    const setup = setupFor({ ...newCampaign(4), day: 10 });
    const plain = createDay(45, setup),
      loaded = createDay(45, { ...setup, contracts: CONTRACT_IDS });
    for (const d of [plain, loaded]) apply(d, { type: 'ring' });
    while (loaded.phase === 'market') {
      for (const id of loaded.board) {
        const cue = tell(plain, id);
        expect(tell(loaded, id)).toEqual(cue);
        if (cue.next) for (const d of [plain, loaded]) apply(d, { type: cue.next > 0 ? 'buy' : 'short', id });
      }
      step(plain);
      step(loaded);
    }
    expect(loaded.stands).toEqual(plain.stands);
    const sum = (items: Partial<Record<string, number>>) =>
      Object.values(items).reduce<number>((s, n) => s + (n ?? 0), 0);
    expect(loaded.hand).toBe(
      setup.chips + sum(loaded.net) - sum(loaded.adjusted) + sum(loaded.effects) + sum(loaded.gifts),
    );
  });
  it('uses saved cash after buy-in, rounds up chips and stops at three tickets', () => {
    const c = { ...newCampaign(1), day: 5, bank: TICKETS[0] - chipWorth(5) - 1 + buyIn(5) };
    expect(targetChips(c)).toBe(2);
    expect(ticketFill(c, 1)).toBeCloseTo(1 - 1 / TICKETS[0], 9);
    expect(ticketFill(c, 2)).toBe(1);
    c.tickets = ['You', 'Mags', 'Oswin'];
    expect(targetChips(c)).toBeNull();
    expect(ticketFill(c, 0)).toBe(1);
  });
});
