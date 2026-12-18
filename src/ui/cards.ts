/** The cards that say how a stall works, and what a deal does. The same ones wherever you read them. */
import { DEALS, stand, type DealId, type StandId } from '../sim/content';
import { esc } from './dom';
import { ownerMark, stallIcon } from './drawings';

const way = (d: number): string =>
  `<b class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '▲' : d < 0 ? '▼' : '↕'}</b>`;

/** What a stall is, and everything it will ever show you before it does something. */
export function standCard(id: StandId): string {
  const s = stand(id);
  return `<article class="card">${stallIcon(id)}<h2>${esc(s.name)}</h2><p>${esc(s.how)}</p>
    <button class="demo" data-example="${id}" aria-label="Show another example of ${esc(s.name)}"><canvas></canvas><span></span></button>
    <ul>${s.signs.map((g) => `<li>${way(g.dir)}<span><b>${esc(g.see)}.</b> ${esc(g.means)}.</span></li>`).join('')}</ul></article>`;
}
/** Something good, and what it costs you. On a gift, the catch is crossed out. */
export function dealTerms(id: DealId, gift = false): string {
  const d = DEALS[id];
  return `<span class="good">${esc(d.good)}</span><span class="catch ${gift ? 'off' : ''}">${esc(d.catch)}</span>`;
}
/** One deal on a line of its own. `where` is the stall it's on, if it's on one. */
export const dealRow = (id: DealId, where = '', gift = false): string =>
  `<p class="deal">${ownerMark(DEALS[id].by)}<span><b>${esc(where ? `${where}: ${DEALS[id].name.toLowerCase()}` : DEALS[id].name)}</b>${dealTerms(id, gift)}</span></p>`;
