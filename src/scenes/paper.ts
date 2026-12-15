import { $, esc, money } from '../ui/dom';
import { click, drawTopBar, overlay, panel, showTopBar, unpinAll } from '../ui/chrome';
import { play } from '../ui/audio';
import { THING } from '../ui/drawings';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { dayLabel, session } from '../app/session';
import { morning } from './morning';

/** The day starts with the front page. Its words come from story/days.ts. */
export const paper: Scene = {
  name: 'paper',
  enter() {
    resetView();
    view.stage = 'paper';
    view.godT = 0.3 + ((session.campaign?.day ?? 1) - 1) * 0.012;
    $('#after').hidden = true;
    unpinAll();
    panel('');
    showTopBar(true);
    play('thud');
    const p = session.script.paper;
    const long = p.headline.length > 14 ? 'long' : '';
    overlay(`<article class="paper"><div class="mast"><span>The Grimble Argus</span><span>${dayLabel().join('. ')}</span><span>Seats today: ${money(session.day.seatPrice)}</span></div>
      <h1 class="${long}">${esc(p.headline)}</h1>
      <div class="cols"><div>${THING}</div>
        <div><h3>${esc(p.lead.title)}</h3><p>${esc(p.lead.text)}</p></div>
        <div><h3>${esc(p.side.title)}</h3><p>${esc(p.side.text)}</p></div></div>
      <div class="row"><button class="go" id="down">Put the paper down</button></div></article>`);
    click('#down', () => go(morning));
  },
  update: () => drawTopBar(null),
};
