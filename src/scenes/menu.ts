import { $ } from '../ui/dom';
import { click, overlay, panel, showTopBar, unpinAll } from '../ui/chrome';
import { startAudio } from '../ui/audio';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { load, save } from '../app/save';
import { openDay, session } from '../app/session';
import { newCampaign } from '../story/campaign';
import { opening } from './opening';
import { evening } from './evening';
import { paper } from './paper';

/** To add an item (settings, credits), add a button here and a scene for it to go to. */
export const menu: Scene = {
  name: 'menu',
  enter() {
    resetView();
    view.stage = 'title';
    showTopBar(false);
    panel('');
    unpinAll();
    $('#after').hidden = true;
    const saved = load();
    overlay(`<section id="title"><h1>Shorting<br>Doomsday</h1><div>
      <p>The world is ending. You run a tiny trading desk. Promise everyone everything, get filthy rich, and buy a way out for your three-person office.</p>
      <nav>
        ${saved ? `<button class="go" id="continue">Continue, day ${20 + saved.day}</button>` : ''}
        <button class="go ${saved ? 'q' : ''}" id="new">New story</button>
        <button class="go q" id="practice">One wild day</button>
      </nav>
      <small id="warn">${saved ? 'A new story replaces the one you have.' : 'Best with sound.'}</small></div></section>`);
    if (saved)
      click('#continue', () => {
        startAudio();
        openDay(saved);
        go(saved.evening ? evening : paper);
      });
    click('#new', () => {
      startAudio();
      const c = newCampaign(session.forcedSeed ?? (Math.random() * 1e9) | 0);
      save(c);
      openDay(c);
      go(opening);
    });
    click('#practice', () => {
      startAudio();
      openDay(null);
      go(paper);
    });
  },
};
