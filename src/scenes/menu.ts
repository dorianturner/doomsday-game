import { $ } from '../ui/dom';
import { click, overlay, panel, showTopBar, unpinAll } from '../ui/chrome';
import { startAudio } from '../ui/audio';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { load, save } from '../app/save';
import { openDay, session } from '../app/session';
import { newCampaign } from '../story/campaign';
import { HALFWAY_DAY, halfway } from '../story/demo';
import { opening } from './opening';
import { evening } from './evening';
import { paper } from './paper';

/** Story mode from the start, or Continue: your save, or halfway through if there isn't one. To add an item, add a button and a scene. */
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
        <button class="go" id="new">Story mode</button>
        <button class="go q" id="continue">Continue</button>
      </nav>
      <small id="warn">${saved ? `Continue picks up on day ${20 + saved.day}. Story mode starts again.` : `Continue starts halfway, on day ${20 + HALFWAY_DAY}.`} Best with sound.</small></div></section>`);
    const seed = () => session.forcedSeed ?? (Math.random() * 1e9) | 0;
    click('#continue', () => {
      startAudio();
      const c = saved ?? halfway(seed());
      if (!saved) save(c);
      openDay(c);
      go(c.evening ? evening : paper);
    });
    click('#new', () => {
      startAudio();
      const c = newCampaign(seed());
      save(c);
      openDay(c);
      go(opening);
    });
  },
};
