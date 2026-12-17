/** The cards that say how a stall works, and what a deal does. The same ones wherever you read them. */
import { DEALS, stand, type Power, type StandId } from '../sim/content';
import { esc } from './dom';
import { ownerMark, stallIcon } from './drawings';

const way = (d: number): string =>
  `<b class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '▲' : d < 0 ? '▼' : '✕'}</b>`;

/** What a stall is, and everything it will ever show you before it does something. */
export function standCard(id: StandId): string {
  const s = stand(id);
  return `<article class="card">${stallIcon(id)}<h2>${esc(s.name)}</h2><p>${esc(s.how)}</p>
    <ul>${s.signs.map((g) => `<li>${way(g.dir)}<span><b>${esc(g.see)}.</b> ${esc(g.means)}.</span></li>`).join('')}</ul></article>`;
}
/** Something good, and what it costs you. On a gift, the catch is crossed out. */
export function dealTerms(by: Power, gift = false): string {
  const d = DEALS[by];
  return `<span class="good">${esc(d.good)}</span><span class="catch ${gift ? 'off' : ''}">${esc(d.catch)}</span>`;
}
export const dealRow = (by: Power, name: string, gift = false): string =>
  `<p class="deal">${ownerMark(by)}<span><b>${esc(name)}</b>${dealTerms(by, gift)}</span></p>`;
