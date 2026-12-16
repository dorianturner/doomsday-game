import { esc } from '../ui/dom';
import { click, overlay, panel, showTopBar, unpinAll } from '../ui/chrome';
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
    unpinAll();
    play('horn');
    const a = { you: hasTicket(c, 'You'), mags: hasTicket(c, 'Mags'), oswin: hasTicket(c, 'Oswin') };
    const e = epilogue(a);
    const g = GRIMBLE[whoRunsGrimble(c) ?? 'nobody'];
    const n = (c.memory.inconvenienced ?? 0).toLocaleString('en-GB');
    overlay(`<section class="end"><h1>${esc(e.title)}</h1><p>${esc(e.text)}</p>
      <h2>${esc(g.title)}</h2><p>${esc(g.text)}</p>
      <div class="led"><span>Persons inconvenienced, all told</span><b>${n}</b></div>
      <div class="row"><button class="go" id="menu">Back to the menu</button></div></section>`);
    clearSave();
    click('#menu', () => go(menu));
  },
};
