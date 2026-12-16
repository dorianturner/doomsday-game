import { $, esc, money } from '../ui/dom';
import { click, overlay } from '../ui/chrome';
import { play } from '../ui/audio';
import { session } from '../app/session';
import { ruleFor } from '../sim/day';
import { stand } from '../sim/content';
import { client } from '../story/clients';
import { inFull } from '../story/terms';

/** What you signed, word for word, and how it's going. Opens over any screen, and nothing moves while you read. */
export function showContracts(done: () => void): void {
  const d = session.day;
  const sheets = session.promises
    .filter((p) => p.taken)
    .map((p) => {
      const j = d.jobs.find((x) => x.client === p.client)!;
      const note = p.deal === 'scheme' ? p.visit.scheme.note : p.deal === 'listen' ? p.visit.listen.note : '';
      const state = j.status === 'kept' ? 'Done' : j.status === 'broken' ? 'Broken' : 'To do';
      const far =
        j.status === 'open' && j.kind === 'park'
          ? ` ${Math.floor(j.have)} of ${j.secs} seconds so far.`
          : j.status === 'open' && j.kind === 'bursts'
            ? ` ${d.bursts} so far.`
            : '';
      return `<div class="sheet ${j.status}"><h3>${esc(client(p.client).name)} <i class="state ${j.status}">${state}</i></h3>
        <p class="must">${esc(inFull(j))}${esc(far)}</p>
        <p><b class="gain">${money(j.reward - j.advance)}</b> more if you do it. <b class="loss">${money(j.advance + j.forfeit)}</b> lost if you don’t.</p>
        ${note ? `<p class="tipoff">${esc(note)}</p>` : ''}</div>`;
    })
    .join('');
  const refused = session.promises.filter((p) => !p.taken).map((p) => client(p.client).name);
  const coming = d.sabotage
    .filter((s) => s.stage !== 'over')
    .map((s) => `<p class="soon">${esc(client(s.who).sabotage)}, at about ${Math.round(s.at / 5) * 5}s.</p>`);
  const laws = d.board
    .filter((id) => d.setup.laws[id])
    .map((id) => `<p class="law-${d.setup.laws[id]}"><b>${esc(stand(id).short)}.</b> ${esc(ruleFor(d, id))}</p>`);
  play('flip');
  overlay(`<section class="papers"><h1>Your contracts</h1>
    <div class="sheets">${sheets || '<p>You haven’t signed anything.</p>'}</div>
    ${refused.length ? `<p>Refused: ${esc(refused.join(', '))}.</p>` : ''}
    ${coming.length ? `<h2>Coming for you</h2>${coming.join('')}` : ''}
    ${laws.length ? `<h2>The law today</h2>${laws.join('')}` : ''}
    <div class="row"><button class="go" id="shut">Back</button><span>Nothing moves while you read.</span></div></section>`);
  click('#shut', done);
  $('#shut').focus({ preventScroll: true });
}
