import { esc } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { play } from '../ui/audio';
import { view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { clearSave } from '../app/save';
import { session } from '../app/session';
import { hasTicket, whoRunsGrimble } from '../story/campaign';
import { GRIMBLE, epilogue } from '../story/lines';
import { menu } from './menu';

/** Who sailed, and who was left holding the town. */
export const ending: Scene = {
  name: 'ending',
  enter() {
    const c = session.campaign;
    view.stage = 'fin';
    view.godT = 0.95;
    showTopBar(false);
    panel('');
    play('horn');
    const e = epilogue({ you: hasTicket(c, 'You'), mags: hasTicket(c, 'Mags'), oswin: hasTicket(c, 'Oswin') });
    const g = GRIMBLE[whoRunsGrimble(c) ?? 'nobody'];
    overlay(`<section class="end"><h1>${esc(e.title)}</h1><p>${esc(e.text)}</p>
      <h2>${esc(g.title)}</h2><p>${esc(g.text)}</p>
      <button class="go" id="menu">Menu</button></section>`);
    if (!session.sample) clearSave();
    click('#menu', () => go(menu));
  },
};
