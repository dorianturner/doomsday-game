/** The cards that say how a stall works, and what a deal does. The same ones wherever you read them. */
import { hasPress, lit } from '../sim/press';
import {
  DESK_RULE,
  type Offer,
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

// One little cut on each contract, engraved on the signatory's plate.
const cuts: Record<Offer, string> = {
  set: 'M2 22V11L8 6L14 11V22ZM14 22V7L20 2L26 7V22ZM6 22v-6h4v6m8 0V11h4v11',
  tape: 'M5 5H22V11H5A3 3 0 0 1 5 5ZM22 11L6 18H23V24H6V18',
  street: 'M1 15L13 4L26 15M5 12V24H22V12M11 24V16H16V24',
  cover: 'M2 14Q13 -7 25 14H2ZM14 3V22Q14 28 9 22',
  public: 'M4 24V4L22 2V24H4M16 14h3M1 24H26',
  expenses: 'M4 3L8 5L13 3L18 5L23 3V24L18 22L13 24L8 22L4 24ZM8 9H19M8 14H19M8 19H13',
  confess: 'M13 1Q7 9 13 11Q19 10 13 1ZM9 14H18V24H9ZM5 24H23',
  loaves: 'M3 19Q1 5 15 6Q26 5 25 19Q23 24 3 19ZM8 7L11 13M14 6L17 12M20 7L22 12',
  sabbath: 'M5 6L21 4L10 24M8 15H20M13 1V4M1 11L5 10M20 19L24 22',
  pardon: 'M7 13V8A7 7 0 0 1 21 8M4 13H22V24H4ZM13 17v4',
  bells: 'M4 19Q9 15 8 10A6 6 0 0 1 20 10L23 19ZM12 23h4M14 1v3M2 5l3 2M23 7l3 -2',
  revive: 'M4 24H24M7 24V16A7 7 0 0 1 21 16V24M14 20V2L9 7M14 2L19 7',
  belt: 'M6 15H21A5 5 0 0 1 21 25H6A5 5 0 0 1 6 15ZM5 20h2m6 0h2m5 0h2M9 12V3H18V12Z',
  paper: 'M3 6H17V24H3ZM8 6V2H23V20H17M7 11H13M7 16H13',
  memory: 'M2 5H25V22H2ZM7 6V11H18V6M7 22V16H20V22',
  scrap: 'M2 17L9 5L16 17ZM12 22L20 9L26 22ZM3 22H7',
  turbo: 'M3 20A11 11 0 1 1 24 20ZM13 18L21 8M6 14H8M13 6V9',
  punch: 'M2 6H20L25 11V22H2ZM7 10V13M13 10V13M19 15V18M13 15V18',
  hunger: 'M2 6L13 10L25 6Q23 25 13 24Q4 24 2 6ZM6 8L9 15L13 10L18 15L21 8',
  tide: 'M2 10Q9 -1 14 10T26 10M2 16Q9 5 14 16T26 16M2 22Q9 11 14 22T26 22',
  whale: 'M2 15Q4 4 15 11Q22 17 22 8L18 4L22 5L26 2L24 10Q24 23 11 22Q2 21 2 15ZM7 14h2M10 6L7 2M12 5L14 1',
  depth: 'M13 4V24M8 18L13 24L18 18M2 3Q6 8 11 3T24 3M3 12H8M19 12H24',
  blood: 'M14 2Q12 7 6 14A9 9 0 1 0 22 14ZM9 16Q9 20 13 21',
  greed: 'M2 12L8 18L2 24M12 12L18 18L12 24M11 8Q11 1 19 3Q27 5 23 12Q20 14 16 11',
};
export function engraving(card: Offer) {
  return `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="${cuts[card]}" fill="none" stroke="var(--own)" stroke-width="2.3" stroke-linejoin="round"/></svg>`;
}
