import { $, esc } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { play } from '../ui/audio';
import { hushAll, say } from '../ui/talk';
import { drawKeepsakes } from '../ui/keepsakes';
import { kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { keep, session } from '../app/session';
import { ARMFUL, KEEPSAKES, keepsake, type Keepsake } from '../story/finale';
import { pier } from './pier';

/** The sea's in the office. You can carry three things, and it comes up a bit with each one. There's no hurry. */
export const pack: Scene = {
  name: 'pack',
  enter() {
    session.campaign.took = [];
    resetView();
    view.stage = 'office';
    view.dark = view.darkT = 0.2;
    overlay('');
    showTopBar(false);
    play('tide');
    panel(
      `<section id="pack"><h2>Three things. That’s all you can carry.</h2><div class="things">${KEEPSAKES.map(
        (k) =>
          `<button data-take="${k.id}" aria-pressed="false"><canvas data-thing="${k.id}"></canvas><b>${esc(k.name)}</b></button>`,
      ).join('')}</div><button class="go" id="lock" disabled>Lock up</button></section>`,
      'packing',
    );
    drawKeepsakes();
    document
      .querySelectorAll<HTMLButtonElement>('[data-take]')
      .forEach((b) => (b.onclick = () => take(b.dataset.take as Keepsake)));
    click('#lock', () => {
      hushAll();
      play('clunk');
      keep();
      go(pier);
    });
  },
  update(dt) {
    const want = 0.16 + session.campaign.took.length * 0.13;
    view.indoor += (want - view.indoor) * Math.min(1, dt * 1.6);
  },
  exit() {
    panel('');
  },
};
/** Picking it up again puts it back. */
function take(id: Keepsake): void {
  const c = session.campaign;
  const had = c.took.includes(id);
  if (!had && c.took.length >= ARMFUL) return;
  c.took = had ? c.took.filter((k) => k !== id) : [...c.took, id];
  const b = $(`[data-take="${id}"]`);
  b.setAttribute('aria-pressed', String(!had));
  const full = c.took.length >= ARMFUL;
  $('#pack').classList.toggle('full', full);
  $<HTMLButtonElement>('#lock').disabled = !full;
  hushAll();
  if (had) return play('out');
  play('stamp');
  kick(3);
  play('tide');
  const k = keepsake(id);
  say(k.who, k.line, 4);
}
