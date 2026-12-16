import { $, esc, money } from '../ui/dom';
import { click, drawTopBar, overlay, panel, showTopBar, unpinAll } from '../ui/chrome';
import { play } from '../ui/audio';
import { PICTURES, THING } from '../ui/drawings';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { dayLabel, session } from '../app/session';
import { ticketPrice, type Story } from '../story/campaign';
import { makePage } from '../story/paper';
import { POWERS } from '../story/powers';
import type { Owner } from '../sim/content';
import { room } from './room';

const WHOSE = (by: string): string => (by === 'pip' ? 'Pip' : POWERS[by as Exclude<Owner, 'pip'>].short);

/** The page itself. Used first thing, and again whenever you pick it back up during the morning. */
export function showPaper(done: () => void, button = 'Go in'): void {
  const c = session.campaign;
  const p = makePage(session.script.headline, session.script.clients, c.day, session.day.setup, c);
  const item = (i: { title: string; text: string }, k = '') =>
    `<div class="it ${k}"><h3>${esc(i.title)}</h3><p>${esc(i.text)}</p></div>`;
  const story = (s: Story) =>
    `<div class="it ${s.mine ? 'mine' : 'theirs'}">${s.mine ? '<i class="thumb" title="You did this"></i>' : ''}<h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`;
  const price = ticketPrice(c);
  play('thud');
  overlay(`<article class="paper"><div class="mast"><b>The Grimble Argus</b><span>${dayLabel().join('. ')}</span><span>${price ? `Tickets tonight: ${money(price)}` : c.tickets.length === 3 ? 'Tickets: you have them all' : 'Tickets: not on sale'}</span></div>
    <div class="page">
      <div class="it lead"><h1 class="${p.headline.title.length > 14 ? 'long' : ''}">${esc(p.headline.title)}</h1><div class="pic">${THING}</div><p>${esc(p.headline.text)}</p></div>
      ${p.notices.length ? `<div class="it notices"><h3>At the Exchange today</h3>${p.notices.map((n) => `<p class="law-${n.by}"><b>${esc(n.name)}</b> <i>${esc(WHOSE(n.by))}</i><br>${esc(n.rule)}</p>`).join('')}</div>` : ''}
      ${p.yours.map(story).join('')}${p.theirs.map(story).join('')}
      ${p.yours.length + p.theirs.length < 5 ? `<div class="it sale"><div class="pic">${PICTURES[p.sale.picture]}</div><h3>${esc(p.sale.title)}</h3><p>${esc(p.sale.text)}</p><b>${esc(p.sale.price)}</b></div>` : ''}
      ${item(p.personal)}${p.yours.length + p.theirs.length < 4 ? item(p.correction) : ''}${item({ title: 'Weather', text: p.weather })}
    </div>
    <div class="row"><button class="go" id="down">${button}</button>${p.yours.length ? '<span class="key"><i class="thumb"></i> means it was you</span>' : ''}</div></article>`);
  click('#down', done);
}

export const paper: Scene = {
  name: 'paper',
  enter() {
    resetView();
    view.stage = 'paper';
    view.godT = 0.3 + (session.campaign.day - 1) * 0.02;
    unpinAll();
    panel('');
    showTopBar(true);
    $('#clock').textContent = '';
    showPaper(() => go(room));
  },
  update: () => drawTopBar('6.59am'),
};
