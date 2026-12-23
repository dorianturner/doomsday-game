import { CONTRACTS, HIGH_TIDE, type Contract, type StandId } from './content';
import type { Day } from './types';

import { press, score } from './press';
type Receipt = { id: StandId; gain: number; at: number };
export const newDesk = () => ({
  press: press(),
  last: null as Receipt | null,
  recent: [] as Receipt[],
  run: 0,
  line: 0,
  wins: 0,
  seen: [] as StandId[],
  round: [] as StandId[],
  directions: {} as Record<string, number>,
  low: 0,
  charge: 0,
  tithes: 0,
  rescue: 0,
  bonus: 0,
  stake: 0,
});
export type Desk = ReturnType<typeof newDesk>;

// Account at the faction, separate from the trade that triggered it. Bonuses
// never qualify as new moves. All copies see the same unmodified receipt.
function post(d: Day, id: StandId, card: Contract, amount: number, chain = 1) {
  const by = CONTRACTS[card][0];
  const gain = Math.max(-d.hand, amount);
  if (!gain) return;
  const held = by === 'bay' && gain > 0;
  if (held) d.desk.bonus += gain;
  else {
    d.hand += gain;
    d.effects[by] = (d.effects[by] ?? 0) + gain;
  }
  d.events.push({ type: 'combo', card, id, gain, held, chain });
}

export function bankBonus(d: Day, action: 'take' | 'double') {
  const b = d.desk;
  if (d.phase !== 'market' || !b.bonus || b.stake || (action === 'double' && b.bonus > 128)) return false;
  const n = b.bonus;
  b.bonus = 0;
  if (action === 'double') b.stake = n;
  else {
    b.press.doubles = 0;
    d.hand += n;
    d.effects.bay = (d.effects.bay ?? 0) + n;
  }
  d.events.push({ type: 'bank', n, outcome: action === 'double' ? 'stake' : 'taken' });
  return true;
}
export function combine(d: Day, id: StandId, key: string, n: number) {
  const b = d.desk;
  const win = n > 0;
  const last = b.last;
  const receipt = { id, gain: n, at: d.t };
  const first = !b.seen.includes(id);
  const sign = d.pos[id]?.dir ?? 0;
  const show = key.split(':', 2).join(':');
  const reverse = b.directions[show] === -sign;
  if (b.stake) {
    const stake = b.stake;
    b.stake = 0;
    const presses = d.setup.contracts?.filter((k) => k === 'greed').length ?? 0;
    b.press.doubles = win ? Math.min(6, b.press.doubles + 1) : 0;
    const won = 2 * stake + 2 * b.press.doubles * presses;
    if (win) b.bonus += won;
    d.events.push({ type: 'bank', outcome: win ? 'won' : 'lost', n: win ? won : stake });
  }
  if (win) {
    b.wins++;
    b.run++;
    b.line = last && last.gain > 0 && last.id !== id ? Math.min(6, b.line + 1) : 0;
    if (first) b.seen.push(id);
    if (!b.round.includes(id)) b.round.push(id);
    if (n >= 2) b.tithes++;
    b.low = Math.min(b.low || n, n);
    b.recent = b.recent.filter((r) => d.t - r.at <= 3 + 1e-8);
    b.recent.push(receipt);
    if (reverse) b.directions[show] = 0;
    else b.directions[show] ??= sign;
  } else {
    b.line = b.run = 0;
    b.charge -= n;
    b.rescue = Math.min(12, -n * 2);
  }
  let chain = 0;
  const amounts = new Map<Contract, number>();
  for (const card of d.setup.contracts ?? []) {
    let v = 0;
    switch (card) {
      case 'grant':
        if (win) v = b.wins % 3 === 0 ? n : b.wins === 1 ? -1 : 0;
        break;
      case 'claim':
        if (b.round.length === 5) v = 18;
        break;
      case 'carbon':
        if (win && last && last.gain > 0 && last.id !== id && d.t - last.at <= 2 + 1e-8) v = Math.min(n, last.gain) - 1;
        break;
      case 'holiday':
        if (win && first) v = n;
        break;
      case 'revival':
        if (win) v = b.rescue;
        break;
      case 'tithe':
        if (n >= 2) v = b.tithes % 5 === 0 ? 14 : -1;
        break;
      case 'bread':
        if (win) v = n === 1 ? 5 : -1;
        break;
      case 'prayer':
        break;
      case 'line':
        v = Math.min(5, b.line);
        break;
      case 'print':
        if (win && id === 'machine') v = last?.gain ?? 0;
        break;
      case 'clock':
        if (b.recent.length === 3) v = b.recent.reduce((s, r) => s + r.gain, 0);
        break;
      case 'battery':
        if (win && b.charge >= 6) v = 14;
        break;
      case 'appetite':
        v = win ? Math.min(5, b.run) : -1;
        break;
      case 'abyss':
        if (win && reverse) v = 12;
        break;
      case 'flood':
        v = d.t >= d.setup.seconds - HIGH_TIDE ? (win ? 4 : 0) : win ? 0 : -1;
        break;
      case 'again':
        if (sign === -1) v = win ? 4 : -1;
        break;
    }
    if (v) amounts.set(card, (amounts.get(card) ?? 0) + v);
  }
  for (const [card, v] of amounts) post(d, id, card, v, v > 0 ? ++chain : 0);
  score(d, n, id);
  if (win) {
    b.rescue = 0;
    if (b.charge >= 6) b.charge = 0;
    if (b.recent.length === 3) b.recent = [];
    if (b.round.length === 5) b.round = [];
  }
  b.last = receipt;
}
export function settleDesk(d: Day) {
  const b = d.desk;
  b.bonus += b.stake;
  b.stake = 0;
  bankBonus(d, 'take');
  const bill: Partial<Record<Contract, number>> = {
    paper: -1,
    expenses: -2,
    claim: -2,
    holiday: -3,
    prayer: b.low * 10 - 3,
    clock: -3,
    battery: -1,
    abyss: -3,
    revival: b.rescue ? -1 : 0,
  };
  for (const card of d.setup.contracts ?? []) post(d, b.last?.id ?? d.board[0], card, bill[card] ?? 0);
}
