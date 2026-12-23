/** The cards that say how a stall works, and what a deal does. The same ones wherever you read them. */
import { hasPress, lit } from '../sim/press';
import {
  DESK_RULE,
  pairing,
  CONTRACTS,
  BAY_TERMS,
  type Contract,
  DEALS,
  stand,
  type DealId,
  type StandId,
} from '../sim/content';
import type { Day } from '../sim/day';
import { esc } from './dom';
import { ownerMark, stallIcon } from './drawings';

/** What a stall is, and everything it will ever show you before it does something. */
export function standCard(id: StandId): string {
  const s = stand(id);
  return `<article class="card">${stallIcon(id)}<h2>${esc(s.name)}</h2><p>${esc(s.how)}</p>
    <button class="demo" data-example="${id}" aria-label="Show another example of ${esc(s.name)}" aria-description="${esc(s.signs.map((g) => g.see + '. ' + g.means).join('. '))}"><canvas></canvas><span></span>
    <i class="sample-acts"><b>Buy</b><b>Out</b><b>Short</b></i></button>
    <div class="replay"><button aria-label="Previous example">‹</button><strong class="folio"></strong><button>Replay</button><button aria-label="Next example">›</button></div><div class="frames"></div>
</article>`;
}
/** Something good, and what it costs you. On a gift, the catch is crossed out. */
export function dealTerms(id: DealId, gift = false): string {
  const d = DEALS[id];
  return `<span class="good">${esc(d.good)}</span><span class="catch ${gift ? 'off' : ''}">${esc(d.catch)}</span>`;
}
/** One deal on a line of its own. `where` is the stall it's on, if it's on one. */
export const dealRow = (id: DealId, where = '', gift = false): string =>
  `<p class="deal">${ownerMark(DEALS[id].by)}<span><b>${esc(where ? `${where}: ${DEALS[id].name.toLowerCase()}` : DEALS[id].name)}</b>${dealTerms(id, gift)}</span></p>`;

export function current(card: Contract, d: Day) {
  const b = d.desk;
  const p = b.press;
  switch (card) {
    case 'set':
      return Object.keys(p.stamps).length + '/' + d.board.length + ' seals';
    case 'tape':
      return p.tape + 1 + '/3 · ' + stand(d.board[(p.route + p.tape) % d.board.length]).short;
    case 'street':
      return p.street.length + ' houses';
    case 'cover':
      return 'Fund ' + p.insurance;
    case 'public':
      return d.board.length - p.trades.length + ' left';
    case 'expenses':
      return 'Refund ' + p.losses.reduce((a, b) => a + b, 0);
    case 'pardon':
      return p.invoice < 0 ? '' : 'Refund ' + d.jobs[p.invoice].costs;
    case 'confess':
    case 'revive':
      return d.board
        .filter((id) => (card === 'confess' ? p.candle[id] : p.ghost[id]))
        .map((id) => stand(id).short)
        .join(', ');
    case 'sabbath':
      return (p.wins % 7) + '/7 wins';
    case 'bells':
      return p.bells + '/3 bells';
    case 'belt':
      return '+' + Math.min(12, 2 * (p.line + 1)) + ' next switch';
    case 'memory':
      return 'Best ' + p.memory;
    case 'scrap':
      return Math.min(6, p.charge) + '/6 cogs';
    case 'turbo':
      return p.cool > d.t ? 'Cooling' : p.fast.filter((v) => d.t - v.at <= 3).length + '/3 wins';
    case 'punch':
      return p.pattern.map((n) => (n > 0 ? '▲' : '▼')).join('') + ' · ' + p.match + '/3';
    case 'hunger':
      return '▼ +' + Math.min(12, p.hunger + 2);
    case 'depth':
      return '▼ +' + Math.min(18, p.depth + 3);
    case 'tide':
      return p.reservoir + ' stored';
    case 'whale':
      return stand(d.board[p.whale]).short + ' +' + Math.min(24, p.catch + 4);
    case 'blood':
      return p.bounty + ' left';
    case 'greed':
      return p.doubles + ' doubles';
    case 'claim':
      return b.round.length + ' / 5 stalls';
    case 'grant':
      return (b.wins % 3) + ' / 3 wins';
    case 'holiday':
      return b.seen.length + ' / ' + d.board.length + ' stalls';
    case 'tithe':
      return (b.tithes % 5) + ' / 5 donations';
    case 'line':
      return b.line + ' / 5 links';
    case 'clock':
      return b.recent.filter((r) => d.t - r.at <= 3 + 1e-8).length + ' / 3 wins';
    case 'battery':
      return Math.min(6, b.charge) + ' / 6 charged';
    case 'revival':
      return b.rescue + ' to recover';
    case 'prayer':
      return 'Smallest win · ' + b.low;
    case 'appetite':
      return b.run + ' in a row';
    default:
      return '';
  }
}
export function deskRows(cards: Contract[], compact = false, day?: Day) {
  if (!cards.length) return '';
  const rows = [...new Set(cards)]
    .map((card) => {
      const [p, name, good, cost] = CONTRACTS[card];
      const n = cards.filter((k) => k === card).length;
      const state = day && (!hasPress([card]) || lit(day)) ? current(card, day) : '';
      const label = esc(name) + (n > 1 ? ' ×' + n : '') + (state ? ' · ' + state : '');
      return compact
        ? `<span>${ownerMark(p)}${label}</span>`
        : `<p class="deal">${ownerMark(p)}<span><b>${label}</b><span class="good">${good}</span><span class="catch">${cost}</span></span></p>`;
    })
    .join('');
  if (compact) return `<div class="roll">${rows}</div>`;
  return `<div class="deals">${hasPress(cards) ? '<p>' + DESK_RULE + ' Each morning. First whole chip per lit move. Jobs pay straight away.</p>' : ''}<p>All stalls · Copies stack</p>${pairing(cards) ? '<strong>' + pairing(cards) + '</strong>' : ''}${rows}${cards.some((k) => CONTRACTS[k][0] === 'bay') ? '<p>' + BAY_TERMS + '</p>' : ''}</div>`;
}
