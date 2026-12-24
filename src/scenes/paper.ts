import { $, esc } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { play } from '../ui/audio';
import { dealRow, deskRows } from '../ui/cards';
import { ownerMark, printBay } from '../ui/drawings';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import { stand, type Owner } from '../sim/content';
import type { Story } from '../story/campaign';
import { makePage } from '../story/paper';
import { ticket } from './ticket';
import { room } from './room';

const MARKS = ['council', 'church', 'machine', 'bay'];
/** Whoever the story's about. */
const picture = ({ face = '' }: Story, mood = 0.1): string =>
  MARKS.includes(face) ? ownerMark(face as Owner) : `<canvas data-who="${face}" data-mood="${mood}"></canvas>`;

/** You on the front page, the world underneath, and the deals at today's stalls. Used first thing, and whenever you pick it back up in the morning. */
export function showPaper(done: () => void, button = 'Go in'): void {
  const c = session.campaign;
  const p = makePage(session.script.headline, session.day.setup, c.news);
  play('thud');
  const front = p.lead
    ? `<div class="lead">${picture(p.lead, 0.5)}<h1>${esc(p.lead.title)}</h1></div><h2 class="also">${esc(p.headline)}</h2>`
    : `<h1>${esc(p.headline)}</h1>`;
  const roomy = c.contracts.length + p.deals.length + p.rest.length < 3;
  overlay(`<article class="paper"><div class="mast"><b>The Grimble Argus</b><span>Day ${c.day}</span></div>
    ${front}${roomy ? `<div class="pic"><canvas aria-hidden="true"></canvas></div>` : ''}
    ${p.rest.length ? `<div class="briefs">${p.rest.map((s) => `<p>${picture(s)}<b>${esc(s.title)}</b></p>`).join('')}</div>` : ''}
    ${ticket(c)}${deskRows(c.contracts, true)}
    ${
      p.deals.length
        ? `<div class="deals">${p.deals.map((l) => dealRow(l.deal, stand(l.id).short, l.gift)).join('')}</div>`
        : ''
    }
    <button class="go" id="down">${button}</button></article>`);
  const plate = $<HTMLCanvasElement>('.pic canvas');
  if (plate) printBay(plate);
  click('#down', done);
}

export const paper: Scene = {
  name: 'paper',
  enter() {
    resetView();
    view.stage = 'paper';
    // However it got dark, the morning comes up the same way.
    if (session.campaign.day > 1) view.veil = 1;
    view.dark = 0;
    panel('');
    showTopBar(true);
    showPaper(() => go(room));
    $('#down').focus({ preventScroll: true });
  },
};
