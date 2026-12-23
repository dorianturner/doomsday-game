import { $, calm, esc } from '../ui/dom';
import { overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play } from '../ui/audio';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import { WINDOW, overnight } from '../story/nights';
import { paper } from './paper';

/**
 * One day becomes the next: what happened out there, then whoever's window you go past, then the number and the bell.
 * A press skips the film, and another gets you up. What you did is in the paper.
 */
export const night: Scene = {
  name: 'night',
  enter() {
    const c = session.campaign;
    const film = overnight(c);
    const { glimpse } = film;
    resetView();
    view.dark = view.darkT = 0;
    view.veil = 1;
    view.veilT = 0;
    showTopBar(false);
    panel('');
    let part: 'film' | 'day' | 'up' = 'film';
    const during =
      (run: () => void): (() => void) =>
      () =>
        void (part === 'film' && run());
    const caption = (text: string): void => {
      $('#caption').innerHTML = `<span>${esc(text).replace(/\*(.+?)\*/g, '<em>$1</em>')}</span>`;
    };
    const wake = (): void => {
      if (part === 'up') return;
      part = 'up';
      go(paper);
    };
    const title = (): void => {
      if (part !== 'film') return;
      part = 'day';
      view.stage = 'paper';
      view.film = null;
      view.dark = view.darkT = 1;
      view.veil = 1;
      view.veilT = 0;
      overlay(`<button id="dawn"><h1 id="newday">Day ${c.day}</h1></button>`, 'black');
      play('bell');
      after(calm ? 0.9 : 1.6, () => (view.veilT = 1));
      after(calm ? 1.1 : 2.2, wake);
      $('#over').onclick = wake;
      $('#dawn').focus({ preventScroll: true });
    };
    view.stage = 'film';
    view.film = { night: film.night, since: clock.now, cutAt: null, glimpse };
    overlay('<p id="caption" aria-live="polite"></p><button class="link" id="dawn">Skip</button>', 'cine overnight');
    $('#over').onclick = title;
    $('#dawn').focus({ preventScroll: true });
    for (const s of film.shots) {
      if (s.text)
        after(
          s.at,
          during(() => caption(s.text!)),
        );
      if (s.sound)
        after(
          s.at,
          during(() => play(s.sound!)),
        );
    }
    if (glimpse) {
      after(
        film.seconds,
        during(() => {
          view.film!.cutAt = clock.now;
          caption(glimpse.text);
          play(glimpse.fate === 'good' ? 'ding' : 'thud');
        }),
      );
    }
    after(film.seconds + (glimpse ? WINDOW : 0), title);
  },
  exit() {
    $('#over').onclick = null;
    overlay('');
  },
};
