import { $, esc } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play } from '../ui/audio';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { clearSave } from '../app/save';
import { session } from '../app/session';
import { hasTicket } from '../story/campaign';
import { aboard, voyage, type Passing } from '../story/endings';
import { epilogue } from '../story/lines';
import { menu } from './menu';

/** Long enough to read, and to look at. */
const EACH = 4.2;
/** The noise each of them makes as you go by. */
const HAIL: Record<string, string> = {
  pellow: 'meow',
  hoshino: 'moan',
  pip: 'ding',
  crumb: 'amen',
  thrupp: 'whistle',
  vane: 'flip',
};
let hurry = (): void => {};
const onKey = (e: KeyboardEvent): void => {
  if (![' ', 'Enter', 'ArrowRight'].includes(e.key) || (e.target as HTMLElement).closest('button')) return;
  e.preventDefault();
  hurry();
};

/** The last ship out. It goes past everybody you dealt with, then your own office, and then it's gone. */
export const ending: Scene = {
  name: 'ending',
  enter() {
    const c = session.campaign;
    const e = epilogue({ you: hasTicket(c, 'You'), mags: hasTicket(c, 'Mags'), oswin: hasTicket(c, 'Oswin') });
    const home: Passing = { kind: 'office', who: 'office', fate: 'plain', name: e.title, text: e.text };
    const stops = [...voyage(c), home];
    resetView();
    view.stage = 'fin';
    view.dark = 0;
    view.sailing = { ...aboard(c), now: null, was: null, since: clock.now };
    showTopBar(false);
    panel('');
    play('horn');
    addEventListener('keydown', onKey);
    let at = -1;
    const next = (): void => {
      const stop = stops[++at];
      const mine = at;
      const s = view.sailing!;
      if (!stop) return;
      s.was = s.now;
      s.now = stop;
      s.since = clock.now;
      const last = at === stops.length - 1;
      overlay(
        `<section id="passing" aria-live="polite"><h2>${esc(stop.name)}</h2><p>${esc(stop.text)}</p>${last ? '<button class="go" id="menu">Menu</button>' : '<button class="link" id="skip">Skip</button>'}</section>`,
        'cine',
      );
      if (HAIL[stop.who]) play(HAIL[stop.who]);
      if (last) {
        play('horn');
        if (!session.sample) clearSave();
        click('#menu', () => go(menu));
        return;
      }
      click('#skip', () => {
        at = stops.length - 2;
        next();
      });
      after(EACH, () => at === mine && next());
    };
    hurry = next;
    // Skip and Menu look after themselves.
    $('#over').onclick = (ev) => {
      if (!(ev.target as HTMLElement).closest('button')) next();
    };
    overlay('<section id="passing"></section>', 'cine');
    after(1.6, () => at < 0 && next());
  },
  exit() {
    removeEventListener('keydown', onKey);
    $('#over').onclick = null;
    hurry = () => {};
    view.sailing = null;
    overlay('');
  },
};
