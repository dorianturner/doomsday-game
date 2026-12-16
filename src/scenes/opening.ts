import { $, esc } from '../ui/dom';
import { click, overlay } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { say } from '../ui/talk';
import { view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { OPENING } from '../story/opening';
import { paper } from './paper';

const skip = (): void => go(paper);
let hurry = (): void => {};
const onKey = (e: KeyboardEvent): void => {
  if (e.key === 'Escape') skip();
  // A focused button already turns Space and Enter into a click.
  else if (
    (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') &&
    !(e.target as HTMLElement).closest('button')
  ) {
    e.preventDefault();
    hurry();
  }
};

/** Plays the cards in story/opening.ts. Click anywhere (or Space) to hurry one along, Skip or Escape to leave. */
export const opening: Scene = {
  name: 'opening',
  enter() {
    view.stage = 'paper';
    view.god = OPENING[0].look.god;
    view.dark = 1;
    addEventListener('keydown', onKey);
    let turn = 0;
    const show = (i: number): void => {
      const card = OPENING[i];
      if (!card) return skip();
      const mine = ++turn;
      view.godT = card.look.god;
      view.darkT = card.look.dark;
      overlay(
        `<section id="card"><button id="next" aria-label="Next">${esc(card.text)}</button><button id="skip">Skip</button></section>`,
        'cine',
      );
      if (card.sound) play(card.sound);
      if (card.line) after(0.5, () => mine === turn && say(card.line!.who, card.line!.text, card.seconds - 0.6));
      const next = (): void => {
        if (mine === turn) show(i + 1);
      };
      hurry = next;
      // Only clicks on the card itself: the menu click that started the opening must not skip its first card.
      $('#over').onclick = (e) => {
        const t = e.target as HTMLElement;
        if ($('#over').contains(t) && !t.closest('#skip')) next();
      };
      click('#skip', skip);
      after(card.seconds, next);
    };
    show(0);
  },
  exit() {
    removeEventListener('keydown', onKey);
    $('#over').onclick = null;
    hurry = () => {};
  },
};
