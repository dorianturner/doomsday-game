import { esc } from '../ui/dom';
import { click, overlay } from '../ui/chrome';
import { play } from '../ui/audio';
import { view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import type { Night } from '../sim/day';
import { epilogue, type Aboard } from '../story/lines';
import { menu } from './menu';

export const ending = (aboard: Aboard, n: Night): Scene => ({
  name: 'ending',
  enter() {
    view.stage = 'fin';
    play('moan');
    const e = epilogue(aboard, n);
    overlay(
      `<section class="end"><h1>${esc(e.title)}</h1><p>${esc(e.text)}</p><div class="row"><button class="go" id="menu">Back to the menu</button></div></section>`,
    );
    click('#menu', () => go(menu));
  },
});
