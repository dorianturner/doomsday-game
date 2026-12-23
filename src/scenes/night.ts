import { $, calm } from '../ui/dom';
import { overlay, panel, showTopBar } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import { paper } from './paper';

/** One day becomes the next: black, the number, the bell. A press gets you up sooner. What you did is in the paper. */
export const night: Scene = {
  name: 'night',
  enter() {
    resetView();
    view.stage = 'paper';
    view.dark = view.darkT = 1;
    view.veil = 1;
    view.veilT = 0;
    showTopBar(false);
    panel('');
    overlay(`<button id="dawn"><h1 id="newday">Day ${session.campaign.day}</h1></button>`, 'black');
    play('bell');
    let up = false;
    const wake = (): void => {
      if (up) return;
      up = true;
      go(paper);
    };
    after(calm ? 0.9 : 1.6, () => (view.veilT = 1));
    after(calm ? 1.1 : 2.2, wake);
    $('#over').onclick = wake;
    $('#dawn').focus({ preventScroll: true });
  },
  exit() {
    $('#over').onclick = null;
    overlay('');
  },
};
