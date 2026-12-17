import { $, esc, calm } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { ownerMark, stallIcon } from '../ui/drawings';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import type { Owner } from '../sim/content';
import type { Story } from '../story/campaign';
import { paper } from './paper';

const MARKS = ['council', 'church', 'machine', 'bay'];

/** One cutting: whose picture, what it says, and which stall it changed. */
function cutting(s: Story, i: number): string {
  const who = s.face ?? '';
  const pic = MARKS.includes(who) ? ownerMark(who as Owner) : `<canvas data-who="${who}" data-mood="0.1"></canvas>`;
  return `<article class="cutting ${s.mine ? 'mine' : 'theirs'}" style="--tilt:${((i * 37) % 5) - 2}deg" hidden>${pic}<h3>${esc(s.title)}</h3>${s.stall ? `<span>${stallIcon(s.stall)}</span>` : ''}</article>`;
}

/** While you were asleep. Everything you did yesterday, and what somebody did about it, one cutting at a time. Then it's morning. */
export const night: Scene = {
  name: 'night',
  enter() {
    const { news, day } = session.campaign;
    resetView();
    view.stage = 'paper';
    view.dark = view.darkT = 1;
    view.veil = 1;
    view.veilT = 0;
    showTopBar(false);
    panel('');
    overlay(
      `<section id="night"><div class="moon"></div><h1>Overnight</h1><div class="cuttings">${news.map(cutting).join('')}</div><button class="go" id="dawn">Skip</button></section>`,
      'black',
    );
    play('hold');
    const all = [...document.querySelectorAll<HTMLElement>('.cutting')];
    let shown = 0;
    let leaving = false;
    const land = (): void => {
      const c = all[shown++];
      if (!c) return;
      c.hidden = false;
      c.scrollIntoView({ block: 'nearest' });
      play(c.classList.contains('mine') ? 'page' : 'knock');
      if (shown === all.length) after(0.4, ready);
    };
    const ready = (): void => void ($('#dawn') && ($('#dawn').textContent = `Day ${day}`));
    const dawn = (): void => {
      if (leaving) return;
      // The first press lays out whatever's left. The second one gets you up.
      if (shown < all.length) {
        shown = all.length;
        all.forEach((c) => (c.hidden = false));
        play('page');
        return ready();
      }
      leaving = true;
      view.veilT = 1;
      after(calm ? 0.2 : 0.9, () => {
        overlay(`<h1 id="newday">Day ${day}</h1>`, 'black');
        view.veilT = 0;
        play('bell');
        after(calm ? 0.8 : 1.7, () => (view.veilT = 1));
        after(calm ? 1 : 2.5, () => go(paper));
      });
    };
    all.forEach((_, i) => after(1.3 + i * 0.75, () => shown === i && land()));
    if (!all.length) ready();
    click('#dawn', dawn);
    $('#dawn').focus({ preventScroll: true });
  },
  exit: () => overlay(''),
};
