/** A real trade or completed demand starts one receipt. First score the board,
 * then copy, ring and multiply exactly once. Printed chips never become trades. */
import { OFFERS, CONTRACTS, type Contract, type StandId, type Offer } from './content';
import type { Day, Job } from './types';

type Slots = Partial<Record<StandId, number>>;
export type Print = { card: Offer; gain: number; held: boolean };
export type Score = { id?: StandId; base: number; parts: Print[]; total: number; held: number };
export const press = () => ({
  buy: false,
  short: false,
  early: {} as Slots,
  wins: 0,
  line: 0,
  charge: 0,
  last: null as StandId | null,
  stamps: {} as Slots,
  street: [] as StandId[],
  tape: 0,
  route: 0,
  insurance: 0,
  trades: [] as StandId[],
  losses: [] as number[],
  candle: {} as Slots,
  ghost: {} as Slots,
  lastWin: {} as Slots,
  directions: {} as Slots,
  bells: 0,
  invoice: -1,
  memory: 0,
  cool: 0,
  fast: [] as { at: number; n: number }[],
  pattern: [] as number[],
  match: 0,
  hunger: 0,
  reservoir: 0,
  whale: 0,
  catch: 0,
  depth: 0,
  bounty: 0,
  doubles: 0,
  best: null as Score | null,
});
export const hasPress = (cards: Contract[]) => cards.some((k) => Object.hasOwn(OFFERS, k));
export const lit = (d: Day) => d.desk.press.buy && d.desk.press.short;

export function outstanding(d: Day) {
  return d.jobs.reduce((n, j) => n + (j.owed ?? 0), 0);
}
/** Collect only chips that actually arrived. Mags's emergency float is exempt. */
export function collect(d: Day, available: number) {
  for (const j of d.jobs) {
    if (available <= 0) break;
    if (!j.owed) continue;
    const n = Math.min(j.owed, available, d.hand);
    if (!n) break;
    j.owed -= n;
    j.costs += n;
    d.hand -= n;
    available -= n;
    d.events.push({ type: 'invoice', n, who: j.client });
  }
}
export function demand(d: Day, j: Job) {
  const p = d.desk.press;
  if (j.status === 'broken') {
    p.invoice = d.jobs.indexOf(j);
    p.bounty = 3;
  } else if (j.pays) score(d, j.pays);
}

export function score(d: Day, n: number, id?: StandId) {
  const b = d.desk,
    p = b.press,
    board = d.board;
  const cards = d.setup.contracts ?? [];
  // Only orders entered on a lit signal power the desk. Both sides need
  // one win. The second lights it, the next move earns the first bonus.
  if (id) {
    if (!hasPress(cards) || p.early[id]) return;
    if (!lit(d)) {
      if (n > 0) {
        if (d.pos[id]?.dir === 1) p.buy = true;
        if (d.pos[id]?.dir === -1) p.short = true;
        if (lit(d)) d.events.push({ type: 'lit' });
      }
      return;
    }
  }
  const win = n > 0;
  const receipt: Score = { id, base: n, total: n, held: 0, parts: [] };
  const copies = (card: Contract) => cards.filter((k) => k === card).length;
  function pay(card: Offer, unit: number) {
    const gain = Math.max(-d.hand, unit * copies(card));
    if (!gain) return;
    const by = CONTRACTS[card][0],
      held = by === 'bay' && gain > 0;
    if (held) {
      b.bonus += gain;
      receipt.held += gain;
    } else {
      d.effects[by] = (d.effects[by] ?? 0) + gain;
      d.hand += gain;
      receipt.total += gain;
    }
    receipt.parts.push({ card, gain, held });
  }
  let ring = false;
  if (id) {
    const sign = d.pos[id]?.dir ?? 0;
    if (!p.trades.includes(id)) {
      p.trades.push(id);
      if (win) pay('public', 2 * n);
    }
    if (id === board[p.whale]) {
      if (win) {
        p.catch = Math.min(24, p.catch + 4);
        pay('whale', p.catch);
        p.whale = (p.whale + 1) % board.length;
      } else p.catch = 0;
    }
    if (win) {
      p.wins++;
      p.line = p.last && p.last !== id ? Math.min(6, p.line + 1) : 0;
      p.last = id;
      if (n === 1) pay('loaves', 4);
      else pay('loaves', -1);
      p.stamps[id] ??= n;
      if (board.every((k) => p.stamps[k])) {
        pay(
          'set',
          board.reduce((s, k) => s + p.stamps[k]!, 0),
        );
        p.stamps = {};
      }
      if (id === board[(p.route + p.tape) % board.length] && ++p.tape === 3) {
        pay('tape', 18);
        p.route = (p.route + 3) % board.length;
        p.tape = 0;
      }
      if (!p.street.includes(id)) p.street.push(id);
      if (p.street.length >= 3) pay('street', 2);
      const before = d.hand;
      pay('cover', -1);
      p.insurance += before - d.hand;
      if (p.candle[id]) pay('confess', p.candle[id]! * 2);
      if (p.ghost[id] === -sign) pay('revive', p.lastWin[id] ?? 0);
      delete p.ghost[id];
      delete p.candle[id];
      p.lastWin[id] = n;
      const prior = p.directions[id] ?? 0;
      if (prior === -sign) {
        p.directions[id] = 2;
        if (++p.bells === 3) {
          ring = true;
          p.directions = {};
          p.bells = 0;
        }
      } else if (!prior) p.directions[id] = sign;
      p.memory = Math.max(p.memory, n);
      pay('belt', Math.min(12, p.line * 2));
      if (p.charge >= 6) {
        pay('scrap', 12);
        p.charge = 0;
      }
      if (d.t >= p.cool) {
        p.fast = p.fast.filter((v) => d.t - v.at <= 3 + 1e-8);
        p.fast.push({ at: d.t, n });
        if (p.fast.length === 3) {
          pay(
            'turbo',
            p.fast.reduce((s, v) => s + v.n, 0),
          );
          p.fast = [];
          p.cool = d.t + 5;
        }
      }
      if (p.pattern.length < 3) p.pattern.push(sign);
      else if (sign !== p.pattern[p.match]) p.match = 0;
      else if (++p.match === 3) {
        pay('punch', 24);
        p.match = 0;
      }
      if (sign < 0) {
        p.hunger = Math.min(12, p.hunger + 2);
        pay('hunger', p.hunger);
      }
      p.depth = sign < 0 ? Math.min(18, p.depth + 3) : 0;
      pay('depth', p.depth);
      if (d.t < d.setup.seconds - 30) p.reservoir++;
      else {
        const water = Math.min(4, p.reservoir);
        pay('tide', water);
        p.reservoir -= water;
      }
      if (p.bounty) {
        p.bounty--;
        pay('blood', 6);
      }
      pay('greed', 1);
      if (p.wins === 1) pay('sabbath', -n);
    } else {
      p.last = null;
      p.line = 0;
      p.charge -= n;
      p.losses.push(Math.min(-n, 6));
      if (p.losses.length > 3) p.losses.shift();
      p.tape = 0;
      p.bells = 0;
      p.directions = {};
      p.depth = 0;
      if (sign < 0) p.hunger = 0;
      p.street = p.street.filter((k) => k !== id);
      p.candle[id] = p.candle[id] ? 0 : Math.min(6, -n);
      p.ghost[id] = p.ghost[id] ? 0 : sign;
      // The fund already includes contributions for every policy.
      if (p.insurance) pay('cover', (p.insurance * 2) / copies('cover'));
      p.insurance = 0;
    }
  } else {
    pay('memory', p.memory);
    p.memory = 0;
    pay(
      'expenses',
      p.losses.reduce((s, v) => s + v, 0),
    );
    p.losses = [];
    const job = d.jobs[p.invoice];
    if (job && copies('pardon')) {
      pay('pardon', job.costs);
      job.owed = 0;
      p.invoice = -1;
    }
    pay('pardon', -2);
    pay('blood', -1);
  }
  if (win) {
    const first = receipt.parts.find((v) => v.gain > 0 && !v.held);
    if (first) pay('paper', first.gain + (first.card === 'loaves' ? 1 : 0));
    if (ring) pay('bells', receipt.total > n ? receipt.total - n : n);
    if (id && p.wins % 7 === 0) pay('sabbath', Math.max(0, receipt.total) * 6);
  }
  if (receipt.parts.length || !id) {
    d.events.push({ type: 'score', receipt });
    const value = receipt.total + receipt.held;
    if (value > 0 && receipt.parts.some((v) => v.gain > 0) && value > (p.best ? p.best.total + p.best.held : 0))
      p.best = receipt;
  }
}
