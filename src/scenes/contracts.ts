import { $, esc } from '../ui/dom';
import { click, overlay } from '../ui/chrome';
import { play } from '../ui/audio';
import { chipIcon, ownerMark } from '../ui/drawings';
import { session } from '../app/session';
import { ruleFor } from '../sim/day';
import { stand } from '../sim/content';
import { helps } from '../story/campaign';
import { client } from '../story/clients';
import { inFull, onTheClock, told } from '../story/terms';

/** What you signed, how it's going, and what the marks on the stalls mean. Nothing moves while you read. */
export function showContracts(done: () => void): void {
  const d = session.day;
  const sheets = session.promises
    .filter((p) => p.taken)
    .map((p) => {
      const j = d.jobs.find((x) => x.client === p.client)!;
      const info = helps(session.campaign, p.client)
        ? told(p.visit.info.text, p.visit.info.plan.at, d.setup.seconds)
        : '';
      return `<div class="sheet ${j.status}"><canvas data-who="${p.client}" data-mood="${j.status === 'broken' ? -1 : j.status === 'kept' ? 0.8 : 0.1}"></canvas>
        <div><b>${esc(inFull(j))}</b>${info && j.status === 'open' ? `<p>${esc(info)}</p>` : ''}</div>
        ${j.status === 'open' ? chipIcon(`+${j.pays}`) : `<i class="stamp ${j.status === 'kept' ? '' : 'no'}">${j.status === 'kept' ? 'Done' : 'Broken'}</i>`}</div>`;
    })
    .join('');
  const coming = d.sabotage
    .filter((s) => s.stage === 'waiting' || s.stage === 'warning')
    .map((s) => `<p class="soon">${esc(client(s.who).sabotage)}, ${onTheClock(d.setup.seconds - s.at)}</p>`)
    .join('');
  const laws = d.board
    .filter((id) => d.setup.laws[id])
    .map(
      (id) =>
        `<p>${ownerMark(d.setup.laws[id]!)}<span><b>${esc(stand(id).short)}.</b> ${esc(ruleFor(d, id))}</span></p>`,
    )
    .join('');
  play('flip');
  overlay(`<section class="papers"><h1>Contracts</h1>${sheets || `<p>You haven’t signed any.</p>`}
    ${coming}${laws ? `<div class="laws">${laws}</div>` : ''}
    <button class="go" id="shut">Back</button></section>`);
  click('#shut', done);
  $('#shut').focus({ preventScroll: true });
}
