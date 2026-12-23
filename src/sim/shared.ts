/** Move accounting. Neither changing position nor settling a stall touches the pot. */
import { DEALS, type Power, HIGH_TIDE, type StandId } from './content';
import { combine } from './desk';
import { friend, gift, matchWin } from './missions';
import { tell } from './stalls';
import type { Day, Ledger, Movement } from './types';

export const MULTIPLIERS = [1, 1, 2, 3, 5, 6, 7, 8, 10];
export function threat(d: Day, id: StandId) {
  const m = d.moment;
  if (m?.kind === 'foe' && m.who !== 'pellow' && m.targets.includes(id)) return m.dir;
  const pip = d.stands.lemon;
  return pip?.phase === 'gather' && pip.s.target === id ? -1 : 0;
}
export const exposed = (d: Day, id: StandId) => !!d.pos[id] && !!(tell(d, id).next || threat(d, id));
export const exposureCount = (d: Day) => d.board.filter((id) => exposed(d, id)).length;
export const multiplier = (d: Day) => MULTIPLIERS[exposureCount(d)];
export const highTide = (d: Day) => d.t >= d.setup.seconds - HIGH_TIDE;
export const deal = (d: Day, id: StandId) => ({ is: d.setup.deals[id], free: d.setup.gifts.includes(id) });
export const ledger = (d: Day, id: StandId): Ledger =>
  d.ledger[id] ?? { last: null, run: 0, extra: 0, saved: 0, claimed: false };

// A move is a tide, burn, group, line, train, intervention, or one phase of an act.
// Its first whole chip decides one-off terms. A deduction waits for chip two
// when necessary, so a gradual win has exactly the same catch as a jump.
function reckon(d: Day, { id, base, key }: Movement, count: number) {
  const { is, free } = deal(d, id);
  let raw = base * (d.pos[id]?.dir ?? 0) * MULTIPLIERS[count];
  if (!raw) return 0;
  if (is === 'deep') {
    if (raw > 0) {
      const extra = Math.min(raw, 4 - (d.deep[key] ?? 0));
      d.deep[key] = (d.deep[key] ?? 0) + extra;
      raw += extra;
    } else if (!free) raw *= 1.5;
  }
  if (is === 'rounded') raw *= raw > 0 ? 1.5 : free ? 1 : 1.25;
  if (is === 'matched' && raw > 0) raw *= 1.5;
  const sum = (d.carry[id] ?? 0) + raw;
  let n = Math.trunc(sum + Math.sign(sum) * 1e-9);
  d.carry[id] = Math.abs(sum - n) < 1e-9 ? 0 : sum - n;
  if (!n) return 0;
  const first = !d.results[key];
  const r = (d.results[key] ??= { gain: 0, withheld: 0, cover: 0, insured: false });
  const l = (d.ledger[id] ??= ledger(d, id));
  if (first) {
    if (n > 0) {
      const passed = d.blessed;
      let bonus = passed;
      d.blessed = 0;
      if (is === 'forgive') bonus += l.last === 'lost' ? 3 : l.last === 'won' && !free ? -1 : 0;
      if (is === 'blessing') d.blessed = 1;
      if (is === 'penance') {
        bonus += l.saved;
        l.saved = 0;
      }
      if (is === 'multi') bonus += Math.min(3, count - 1) || (free ? 0 : -1);
      if (is === 'tidy' && !free) bonus--;
      if (is === 'hungry') {
        const more = Math.min(3, l.run++);
        bonus += more;
        l.extra += more;
      }
      if (is === 'tide' && highTide(d)) bonus += 2;
      n += Math.max(0, bonus);
      r.withheld = Math.max(0, -bonus);
      // A one-chip win can defer a negative blessing to a later tick.
      if (passed < 0 && r.withheld) r.churchDue = true;
      else if (passed) effect(d, id, 'church', passed);
      l.last = 'won';
    } else {
      if (is === 'expenses') {
        if (!l.claimed) r.insured = l.claimed = true;
        else if (!free) n--;
      }
      if (is === 'blessing' && !free) d.blessed = -1;
      if (is === 'hungry') {
        if (!free) n -= l.extra + 1;
        l.extra = l.run = 0;
      }
      if (is === 'tide' && !highTide(d) && !free) n--;
      l.last = 'lost';
    }
  }
  if (n > 0 && r.withheld) {
    const take = Math.min(r.withheld, n - (first ? 1 : 0));
    n -= take;
    r.withheld -= take;
    if (take && r.churchDue && !r.withheld) {
      effect(d, id, 'church', -1);
      r.churchDue = false;
    }
  }
  if (n < 0 && r.insured) return 0;
  if (n < 0 && is === 'tidy') {
    const covered = Math.min(-n, 2 - r.cover);
    n += covered;
    r.cover += covered;
  }
  return n;
}

export function effect(d: Day, id: StandId, by: Power, delta: number) {
  if (!delta) return;
  d.adjusted[id] = (d.adjusted[id] ?? 0) + delta;
  d.effects[by] = (d.effects[by] ?? 0) + delta;
  d.events.push({ type: 'effect', id, by, delta });
}

/** The ship's horn has gone. Wins pay double until the bell, and losses don't. */
export const doubled = (d: Day): boolean => !!d.setup.acts?.some((a) => a.what === 'horn' && d.t >= a.at);

/** Use the last displayed exposure for the entire tick. Sort ties once, including
 * Blessing and attribution of losses when there isn't enough left to pay all. */
export function post(d: Day, count: number) {
  if (!d.moves.length) return;
  const awards = d.moves
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map((m) => {
      const twice = doubled(d) ? 2 : 1;
      // Compare the same signed order with its ordinary price. Carry fractions
      // independently so a bonus on a tide is counted once across all its ticks.
      const id = m.id;
      const raw = (d.ordinary[id] ?? 0) + m.base * (d.pos[id]?.dir ?? 0) * MULTIPLIERS[count];
      const whole = Math.trunc(raw + Math.sign(raw) * 1e-9);
      d.ordinary[id] = Math.abs(raw - whole) < 1e-9 ? 0 : raw - whole;
      const ordinary = whole > 0 ? whole * twice : whole;
      const prior = d.adjusted[id] ?? 0;
      const paid = reckon(d, m, count);
      const n = paid > 0 ? paid * twice : paid;
      const owner = d.setup.deals[id];
      return { ...m, n, ordinary, passed: (d.adjusted[id] ?? 0) - prior, owner };
    });
  let available = d.hand + awards.reduce((sum, a) => sum + Math.max(0, a.ordinary), 0);
  for (const a of awards) {
    if (a.ordinary < 0) {
      a.ordinary = -Math.min(-a.ordinary, available);
      available += a.ordinary;
    }
  }
  let funds = d.hand + awards.reduce((sum, a) => sum + Math.max(0, a.n), 0);
  for (const a of awards)
    if (a.n < 0) {
      a.n = -Math.min(-a.n, funds);
      funds += a.n;
    }
  d.hand = funds;
  for (const { id, key, n, disaster, owner, ordinary, passed } of awards) {
    const delta = n - ordinary;
    if (owner) effect(d, id, DEALS[owner].by, delta - passed);
    if (!n) continue;
    matchWin(d, id, n);
    d.net[id] = (d.net[id] ?? 0) + n;
    d.events.push({ type: 'trade', id, gain: n, multiplier: MULTIPLIERS[count] });
    const r = d.results[key];
    if (!r.combined && d.setup.contracts?.length) {
      r.combined = true;
      combine(d, id, key, n);
    }
    if (!r.gain) d.calls.n++;
    if (r.gain > 0) d.calls.won--;
    r.gain += n;
    if (!r.gain) d.calls.n--;
    if (r.gain > 0) d.calls.won++;
    if (n < 0) {
      if (disaster && friend(d, 'thrupp') && !d.spent.includes('thrupp')) {
        d.spent.push('thrupp');
        gift(d, 'thrupp', -n, id);
      } else {
        const back = friend(d, 'crumb') && !d.spent.includes('crumb') ? 1 : 0;
        if (back) {
          d.spent.push('crumb');
          gift(d, 'crumb', 1, id);
        }
        if (d.setup.deals[id] === 'penance') d.ledger[id]!.saved += -n - back;
      }
    }
  }
}
export function bestMove(d: Day) {
  for (const [key, { gain }] of Object.entries(d.results))
    if (gain > (d.calls.best?.gain ?? 0)) d.calls.best = { id: key.split(':')[0] as StandId, gain };
}
