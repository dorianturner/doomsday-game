import { $, esc, money } from '../ui/dom';
import { click, drawTopBar, overlay, panel, showTopBar, unpinAll } from '../ui/chrome';
import { play } from '../ui/audio';
import { PICTURES, THING } from '../ui/drawings';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { dayLabel, session } from '../app/session';
import { makePage } from '../story/paper';
import { room } from './room';

/** The page itself. Used first thing, and again whenever you pick it back up during the morning. */
export function showPaper(done: () => void, button = 'Go in'): void {
  const p = makePage(
    session.script.headline,
    session.script.clients,
    session.campaign?.day ?? 1,
    session.day.setup.need,
    session.campaign,
  );
  const item = (i: { title: string; text: string }, c = '') =>
    `<div class="it ${c}"><h3>${esc(i.title)}</h3><p>${esc(i.text)}</p></div>`;
  play('thud');
  overlay(`<article class="paper"><div class="mast"><b>The Grimble Argus</b><span>${dayLabel().join('. ')}</span><span>Seats on the ship: ${money(session.day.seatPrice)}</span></div>
    <div class="page">
      <div class="it lead"><h1 class="${p.headline.title.length > 14 ? 'long' : ''}">${esc(p.headline.title)}</h1><div class="pic">${THING}</div><p>${esc(p.headline.text)}</p></div>
      ${p.yours.map((y) => `<div class="it mine"><i class="thumb" title="You did this"></i><h3>${esc(y.title)}</h3><p>${esc(y.text)}</p></div>`).join('')}
      <div class="it sale"><div class="pic">${PICTURES[p.sale.picture]}</div><h3>${esc(p.sale.title)}</h3><p>${esc(p.sale.text)}</p><b>${esc(p.sale.price)}</b></div>
      ${item(p.personal)}${item(p.correction)}${item({ title: 'Weather', text: p.weather })}
    </div>
    <div class="row"><button class="go" id="down">${button}</button>${p.yours.length ? '<span class="key"><i class="thumb"></i> means it was you</span>' : ''}</div></article>`);
  click('#down', done);
}

export const paper: Scene = {
  name: 'paper',
  enter() {
    resetView();
    view.stage = 'paper';
    view.godT = 0.3 + ((session.campaign?.day ?? 4) - 1) * 0.012;
    $('#after').hidden = true;
    unpinAll();
    panel('');
    showTopBar(true);
    showPaper(() => go(room));
  },
  update: () => drawTopBar('6.59am'),
};
