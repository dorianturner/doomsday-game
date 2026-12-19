import { $, esc } from '../ui/dom';
import { click, overlay } from '../ui/chrome';
import { play } from '../ui/audio';
import { dealRow, deskRows } from '../ui/cards';
import { clock } from '../ui/clock';
import { chipIcon } from '../ui/drawings';
import { session } from '../app/session';
import { stand, type ClientId } from '../sim/content';
import { client } from '../story/clients';
import { POWERS } from '../story/powers';
import { TASK, detail, progress } from '../story/terms';

/** What you signed and how it's going, who's on your side, and the deals at today's stalls. Nothing moves while you read. */
export function showContracts(done: () => void, deskOnly = false): void {
  if (deskOnly) {
    play('flip');
    overlay(
      `<section class="papers"><h1>Your deals</h1>${deskRows(session.campaign.contracts)}<button class="go" id="shut">Back</button></section>`,
    );
    click('#shut', done);
    $('#shut').focus({ preventScroll: true });
    return;
  }
  const d = session.day;
  const sheets = d.jobs
    .map((j) => {
      const end =
        j.status === 'open'
          ? `<b class="so">${progress(j)}</b>${chipIcon(`+${j.pays}`)}${chipIcon(`−${j.costs}`)}`
          : `<i class="stamp ${j.status === 'kept' ? '' : 'no'}">${j.status === 'kept' ? 'Paid' : j.owed ? 'Due ' + j.owed : 'Broken'}</i>`;
      return `<div class="sheet ${j.status}"><canvas data-who="${j.client}" data-mood="${j.status === 'broken' ? -1 : j.status === 'kept' ? 0.8 : 0.1}"></canvas>
        <div><b>${esc(TASK[j.client])}</b><p>${esc(detail(j.client, d.board.length))}</p></div>${end}</div>${j.status === 'open' ? `<details class="watch-job"><summary>Watch</summary>${missionDemo(j.client, d.board.length)}</details>` : ''}`;
    })
    .join('');
  const P = d.task && POWERS[d.task.who];
  const job = P
    ? `<div class="sheet ${d.task!.status}"><canvas data-who="${P.face}" data-mood="0.3"></canvas><div><b>${esc(P.task)}</b><p>${esc(P.how)}</p></div>
        ${d.task!.status === 'open' ? chipIcon('+2') : `<i class="stamp ${d.task!.status === 'kept' ? '' : 'no'}">${d.task!.status === 'kept' ? 'Done' : 'Too late'}</i>`}</div>`
    : '';
  const side = (ids: typeof d.setup.friends, good: boolean): string =>
    ids
      .map(
        (id) =>
          `<p class="side ${good ? '' : 'bad'}"><canvas data-who="${id}" data-mood="${good ? 0.8 : -1}"></canvas><span><b>${esc(client(id).name)}.</b> ${esc(good ? client(id).perk : client(id).foe)}</span></p>`,
      )
      .join('');
  const deals = d.board
    .filter((id) => d.setup.deals[id])
    .map((id) => dealRow(d.setup.deals[id]!, stand(id).short, d.setup.gifts.includes(id)))
    .join('');
  play('flip');
  overlay(`<section class="papers"><h1>Contracts</h1>${deskRows(d.setup.contracts ?? [], false, d)}${job}${sheets || (job || d.setup.contracts?.length ? '' : `<p>You haven’t signed any.</p>`)}
    ${side(d.setup.friends, true)}${side(d.setup.foes, false)}${deals ? `<div class="deals">${deals}</div>` : ''}
    <button class="go" id="shut">Back</button></section>`);
  click('#shut', done);
  $('#shut').focus({ preventScroll: true });
}

export function missionDemo(id: ClientId, stalls: number) {
  return `<canvas class="film" data-film="${id}" data-start="${clock.now}" width="460" height="144" role="img" aria-label="${esc(TASK[id] + ' · ' + detail(id, stalls))}"></canvas>`;
}
