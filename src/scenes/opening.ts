import { esc } from '../ui/dom';
import { click, overlay } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { say } from '../ui/talk';
import { view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { OPENING } from '../story/opening';
import { paper } from './paper';

const skip = (): void => go(paper);
const onKey = (e: KeyboardEvent): void => {
  if (e.key === 'Escape') skip();
};

/** Plays the cards in story/opening.ts. Click to hurry one along, Skip or Escape to leave. */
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
      if (card.line) after(1.2, () => mine === turn && say(card.line!.who, card.line!.text, card.seconds - 1.4));
      const next = (): void => {
        if (mine === turn) show(i + 1);
      };
      click('#next', next);
      click('#skip', skip);
      after(card.seconds, next);
    };
    show(0);
  },
  exit() {
    removeEventListener('keydown', onKey);
  },
};
