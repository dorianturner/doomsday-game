import { $, esc } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { play } from '../ui/audio';
import { dealRow, deskRows } from '../ui/cards';
import { printBay } from '../ui/drawings';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import { stand } from '../sim/content';
import { makePage } from '../story/paper';
import { ticket } from './ticket';
import { room } from './room';

/** One headline, and the deals at today's stalls. Used first thing, and whenever you pick it back up in the morning. */
export function showPaper(done: () => void, button = 'Go in'): void {
  const c = session.campaign;
  const p = makePage(session.script.headline, session.day.setup);
  play('thud');
  overlay(`<article class="paper"><div class="mast"><b>The Grimble Argus</b><span>Day ${c.day}</span></div>
    <h1>${esc(p.headline)}</h1>${ticket(c)}${deskRows(c.contracts, true)}${c.contracts.length + p.deals.length < 3 ? `<div class="pic"><canvas aria-hidden="true"></canvas></div>` : ''}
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
    view.godT = 0.3 + (session.campaign.day - 1) * 0.02;
    panel('');
    showTopBar(true);
    showPaper(() => go(room));
    $('#down').focus({ preventScroll: true });
  },
};
