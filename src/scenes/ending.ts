import { $ } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play } from '../ui/audio';
import { hushAll } from '../ui/talk';
import { kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import { hasTicket } from '../story/campaign';
import { ITSELF, translated, watching } from '../story/finale';
import { converse, stopTalking } from './converse';
import { edition } from './edition';

/** Something that takes as long as it takes, unless you press. */
function wait(seconds: number, title: string, about: string, done: () => void): void {
  let over = false;
  const next = (): void => {
    if (over) return;
    over = true;
    $('#c').onclick = null;
    done();
  };
  panel(
    `<div id="chat"><div><h2>${title}</h2><p>${about}</p><div id="dots"></div></div><button class="go" id="more">Next</button></div>`,
    'talking',
  );
  click('#more', next);
  $('#c').onclick = next;
  $('#more').focus({ preventScroll: true });
  after(seconds, next);
}

/** A long noise and a short translation. Then it gets out of the way. */
function thing(done: () => void): void {
  const c = session.campaign;
  const ashore = !hasTicket(c, 'You');
  const fin = view.fin!;
  const near = ashore ? watching(c).map((w) => w.face) : c.tickets.map((n) => n.toLowerCase());
  // On the wall you'd be stood with your own lot.
  const crew = near.filter((f) => ['you', 'mags', 'oswin'].includes(f));
  Object.assign(fin, { scene: 'thing', since: clock.now, near: crew, arm: null, itself: false });
  let quiet = false;
  for (const at of [0.5, 2.3, 4]) after(at, () => !quiet && (play('moan'), kick(9)));
  wait(5.8, 'The thing in the bay', 'It’s talking', () => {
    quiet = true;
    converse(
      translated(c).map((text) => ({ who: 'visitor' as const, text, feeling: 0 })),
      () => {
        fin.itself = true;
        converse(
          [{ who: 'visitor', text: ashore ? ITSELF.staying : ITSELF.leaving }],
          () => {
            fin.itself = false;
            fin.arm = clock.now;
            play('unwind');
            after(0.8, () => play('horn'));
            wait(2.6, 'The thing in the bay', 'Is getting out of the way', done);
          },
          { name: 'The thing in the bay', about: 'For itself', voice: 'thing' },
        );
      },
      { name: 'Mr Hoshino', about: 'Translating', voice: 'hoshino' },
    );
  });
}

/** Along the wall, one at a time. */
function wall(done: () => void): void {
  const row = watching(session.campaign);
  const fin = view.fin!;
  Object.assign(fin, { scene: 'wall', since: clock.now, row: row.map((w) => w.face), at: null, was: null, wave: null });
  play('tide');
  const turn = (at: number | null): void => {
    fin.was = fin.at;
    fin.at = at;
    fin.turned = clock.now;
  };
  const from = (i: number): void => {
    const w = row[i];
    if (!w) return (turn(null), done());
    if (!w.text) return from(i + 1);
    turn(i);
    converse([{ who: 'visitor', text: w.text, feeling: 0.35 }], () => from(i + 1), {
      name: w.name,
      about: 'On the harbour wall',
      voice: w.face === 'machine' ? 'penny' : w.face,
    });
    // One line each, so there's only the one thing to skip: all of them.
    click('#hurry', () => {
      stopTalking();
      hushAll();
      turn(null);
      done();
    });
  };
  wait(2.8, 'Grimble', 'What’s left of it', () => from(0));
}
/** It waves. So do they. */
function wave(): void {
  view.fin!.wave = clock.now;
  play('horn');
  after(1.6, () => play('moan'));
  wait(4.6, 'Grimble', 'Waving', () => go(edition));
}

/** You sail, it stops you, and you look back. Or you don't sail, and it comes over to say hello to whoever's left. */
export const ending: Scene = {
  name: 'ending',
  enter() {
    const c = session.campaign;
    resetView();
    view.stage = 'fin';
    view.dark = 0;
    view.fin = {
      scene: 'wall',
      since: clock.now,
      near: [],
      row: [],
      aboard: c.tickets.length,
      at: null,
      was: null,
      turned: -9,
      arm: null,
      itself: false,
      wave: null,
    };
    showTopBar(false);
    overlay('');
    if (hasTicket(c, 'You')) thing(() => wall(wave));
    else
      wall(() =>
        thing(() => {
          const row = watching(c);
          Object.assign(view.fin!, { scene: 'wall', since: clock.now - 30, row: row.map((w) => w.face), at: null });
          wave();
        }),
      );
  },
  exit() {
    stopTalking();
    view.fin = null;
    panel('');
  },
};
