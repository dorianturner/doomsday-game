import { $, esc } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { play } from '../ui/audio';
import { THING, ownerMark } from '../ui/drawings';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import { makePage } from '../story/paper';
import { room } from './room';

/** One headline, what you did, and what the law is today. Used first thing, and whenever you pick it back up in the morning. */
export function showPaper(done: () => void, button = 'Go in'): void {
  const c = session.campaign;
  const p = makePage(session.script.headline, session.day.setup, c);
  play('thud');
  overlay(`<article class="paper"><div class="mast"><b>The Grimble Argus</b><span>Day ${c.day}</span></div>
    <h1>${esc(p.headline)}</h1>${p.laws.length < 4 ? `<div class="pic">${THING}</div>` : ''}
    ${
      p.news.length
        ? `<div class="news">${p.news.map((s) => `<h3>${s.mine ? '<i class="thumb" title="You did this"></i>' : ''}${esc(s.title)}</h3>`).join('')}</div>`
        : ''
    }
    ${
      p.laws.length
        ? `<div class="laws">${p.laws.map((l) => `<p>${ownerMark(l.by)}<span><b>${esc(l.name)}.</b> ${esc(l.rule)}</span></p>`).join('')}</div>`
        : ''
    }
    <button class="go" id="down">${button}</button></article>`);
  click('#down', done);
}

export const paper: Scene = {
  name: 'paper',
  enter() {
    resetView();
    view.stage = 'paper';
    view.godT = 0.3 + (session.campaign.day - 1) * 0.02;
    panel('');
    showTopBar(true);
    showPaper(() => go(room));
    $('#down').focus({ preventScroll: true });
  },
};
