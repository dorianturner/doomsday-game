import { $ } from '../ui/dom';
import { overlay, panel, showTopBar, unpinAll } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { hushAll, say } from '../ui/talk';
import { view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import { aftermathLines } from '../story/lines';
import { night } from './night';

/** You look out of the window and see what you bet on. */
export const aftermath: Scene = {
  name: 'aftermath',
  enter() {
    const d = session.day;
    const lost = d.ending === 'lost';
    view.stage = 'after';
    view.ending = d.ending;
    view.darkT = lost ? 0.62 : 0.3;
    overlay('');
    panel('');
    showTopBar(false);
    unpinAll();
    if (lost) {
      view.lamp = 0;
      view.box = 1;
      for (let i = 0; i < 3; i++) after(0.8 + i * 0.9, () => play('out'));
    }
    after(0.6, () => play('moan'));
    if (d.flooded) {
      view.seaT = view.godT = 1;
      after(1.4, () => void (view.outT = 1));
      for (let i = 0; i < 7; i++) after(1.8 + i * 0.45, () => play('out'));
    } else {
      view.turnT = 1;
      view.godT = 0.1;
      after(2.6, () => void (view.far = 1));
    }
    const lines = aftermathLines(d);
    lines.forEach((l, i) =>
      after(4 + i * 3.1, () => {
        hushAll();
        say(l.who, l.text, 2.9);
      }),
    );
    const b = $('#after');
    b.textContent = 'Count the money';
    b.onclick = () => go(night);
    after(2.5, () => void (b.hidden = false));
    after(5 + lines.length * 3.1, () => go(night));
  },
  exit() {
    $('#after').hidden = true;
  },
};
