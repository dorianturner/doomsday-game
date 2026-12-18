/** The cards that say how a stall works, and what a deal does. The same ones wherever you read them. */
import { CONTRACTS, BAY_TERMS, type Contract, DEALS, stand, type DealId, type StandId } from '../sim/content';
import type { Day } from '../sim/day';
import { esc } from './dom';
import { ownerMark, stallIcon } from './drawings';

/** What a stall is, and everything it will ever show you before it does something. */
export function standCard(id: StandId): string {
  const s = stand(id);
  return `<article class="card">${stallIcon(id)}<h2>${esc(s.name)}</h2><p>${esc(s.how)}</p>
    <button class="demo" data-example="${id}" aria-label="Show another example of ${esc(s.name)}" aria-description="${esc(s.signs.map((g) => g.see + '. ' + g.means).join('. '))}"><canvas></canvas><span></span>
    <i class="sample-acts"><b>Buy</b><b>Out</b><b>Short</b></i></button>
    <div class="replay"><button aria-label="Previous example">‹</button><strong class="folio"></strong><button>Replay</button><button aria-label="Next example">›</button></div>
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

function current(card: Contract, d: Day) {
  const b = d.desk;
  switch (card) {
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
      const state = day ? current(card, day) : '';
      const label = esc(name) + (n > 1 ? ' ×' + n : '') + (state ? ' · ' + state : '');
      return compact
        ? `<span>${ownerMark(p)}${label}</span>`
        : `<p class="deal">${ownerMark(p)}<span><b>${label}</b><span class="good">${good}</span><span class="catch">${cost}</span></span></p>`;
    })
    .join('');
  if (compact) return `<div class="roll">${rows}</div>`;
  return `<div class="deals"><p>All stalls · First whole payout per move · Copies stack</p>${rows}${cards.some((k) => CONTRACTS[k][0] === 'bay') ? '<p>' + BAY_TERMS + '</p>' : ''}</div>`;
}
