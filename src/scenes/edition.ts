import { $, esc, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { hushAll, say } from '../ui/talk';
import { drawKeepsakes } from '../ui/keepsakes';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { clearSave, finished } from '../app/save';
import { session } from '../app/session';
import { hasTicket, whoRunsGrimble } from '../story/campaign';
import { CLIENTS } from '../story/clients';
import { FATES, fateOf } from '../story/endings';
import { OPEN, became, keepsake, madeInAll, splash, watching } from '../story/finale';
import { GRIMBLE, epilogue } from '../story/lines';
import { WORLD } from '../story/world';
import { begin, menu } from './menu';

/** The last front page: your whole week on one sheet. It's the last thing you see, so it's all about you. */
export const edition: Scene = {
  name: 'edition',
  enter() {
    const c = session.campaign;
    const made = madeInAll(c);
    const lead = epilogue({ you: hasTicket(c, 'You'), mags: hasTicket(c, 'Mags'), oswin: hasTicket(c, 'Oswin') });
    const town = GRIMBLE[whoRunsGrimble(c) ?? 'nobody'];
    resetView();
    view.stage = 'paper';
    view.alone = true;
    view.indoor = 0.4;
    view.dark = 0;
    view.veil = 1;
    showTopBar(false);
    panel('');
    const crew = c.tickets.length ? c.tickets.map((n) => n.toLowerCase()) : ['you', 'mags', 'oswin'];
    overlay(`<article class="paper last"><div class="mast"><b>The Grimble Argus</b><span>Last edition</span></div>
      <h1>${esc(splash(c))}</h1><p class="stand">${esc(lead.title)}. ${esc(lead.text)}</p>
      <div class="week"><div class="sum"><small>Made in a week</small><b>${money(made)}</b></div>
        <div><small>${c.tickets.length ? 'Sailed' : 'Stayed put'}</small><span class="faces">${crew.map((f) => `<canvas data-who="${f}" data-mood="0.7"></canvas>`).join('')}</span></div></div>
      <div class="luggage">${c.took
        .map(keepsake)
        .map(
          (k) => `<div><canvas data-thing="${k.id}"></canvas><p><b>${esc(k.name)}</b> ${esc(became(c, k))}</p></div>`,
        )
        .join('')}</div>
      <h2 class="also">${esc(town.title)}</h2><p class="stand">${esc(town.text)}</p>
      <div class="fates">${CLIENTS.map((p) => {
        const fate = fateOf(c, p.id);
        return `<div class="${fate}"><canvas data-who="${p.id}" data-mood="${fate === 'bad' ? -0.8 : 0.7}"></canvas><p>${esc(FATES[p.id][fate])}</p></div>`;
      }).join('')}</div>
      <div class="replay"><button class="go" id="again">Play again</button><button class="go q" id="menu">Menu</button></div></article>`);
    drawKeepsakes();
    play('thud');
    if (!session.sample) {
      clearSave();
      const stayed = watching(c).map((w) => w.face);
      finished({ made, seats: c.tickets.length, thing: c.took[0] ? keepsake(c.took[0]).name : '' }, stayed);
    }
    click('#again', begin);
    click('#menu', () => go(shop));
    $('#menu').focus({ preventScroll: true });
  },
  exit() {
    overlay('');
  },
};

/** Some time later. The phone rings. */
export const shop: Scene = {
  name: 'shop',
  enter() {
    resetView();
    view.world = WORLD[WORLD.length - 1];
    view.stage = 'office';
    view.alone = true;
    view.indoor = 1.5;
    view.dark = view.darkT = 0.1;
    view.veil = 1;
    showTopBar(false);
    panel('');
    overlay('<button class="link" id="dawn">Skip</button>', 'cine overnight');
    let left = false;
    const out = (): void => {
      if (left) return;
      left = true;
      go(menu);
    };
    // Not the click that brought you here.
    after(0.5, () => ($('#over').onclick = out));
    $('#dawn').focus({ preventScroll: true });
    after(0.9, () => play('ring'));
    after(2.6, () => play('pickup'));
    after(3, () => say('penny', OPEN, 9));
    after(6, () => {
      hushAll();
      play('hangup');
      view.veilT = 1;
    });
    after(6.8, out);
  },
  exit() {
    $('#over').onclick = null;
    overlay('');
  },
};
