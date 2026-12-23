import { $, esc, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { startAudio } from '../ui/audio';
import { ownerMark } from '../ui/drawings';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { load, past, save } from '../app/save';
import { openDay, session } from '../app/session';
import { CONTRACTS } from '../sim/content';
import { newCampaign, type Campaign } from '../story/campaign';
import { DAYS } from '../story/days';
import { sampleDay } from '../story/sample';
import { opening } from './opening';
import { count } from './count';
import { office } from './office';
import { paper } from './paper';

const seed = () => session.forcedSeed ?? (Math.random() * 1e9) | 0;

/** Story mode starts from the beginning. Day select has every day, and your own story is marked on the day it's got to. */
export const menu: Scene = {
  name: 'menu',
  enter() {
    resetView();
    view.stage = 'title';
    view.finished = past()?.stayed ?? null;
    showTopBar(false);
    panel('');
    front();
  },
};

function front(): void {
  const saved = load();
  const best = past()?.best;
  const record = best
    ? `<p id="best">Best week ${[money(best.made), ['no seats', 'one seat', 'two seats', 'three seats'][best.seats], esc(best.thing.toLowerCase())].filter(Boolean).join(' · ')}</p>`
    : '';
  overlay(`<section id="title"><h1><span>Shorting</span><br>Doomsday</h1>
    <nav>${record}<button class="go" id="new">Story mode</button><button class="go q" id="pick">Day select</button></nav></section>`);
  click('#pick', days);
  click('#new', () => {
    if (!saved || (saved.day === 1 && !saved.evening)) return begin();
    $('#title nav').innerHTML =
      `<p>You’re on day ${saved.day}.</p><button class="go" id="carry">Carry on</button><button class="go q" id="again">Start again</button>`;
    click('#carry', () => resume(saved));
    click('#again', begin);
  });
}
export function begin(): void {
  startAudio();
  const c = newCampaign(seed());
  save(c);
  openDay(c, false);
  go(opening);
}
function resume(c: Campaign): void {
  startAudio();
  openDay(c, false);
  go(!c.evening ? paper : c.atOffice || c.rung ? office : count);
}

/** Seven days. A new stall is new every time you play it, so any of them can be played again. */
function days(): void {
  const saved = load();
  const tiles = DAYS.map((_, i) => {
    const n = i + 1;
    if (saved?.day === n)
      return `<button class="tile mine" data-day="${n}"><b>${n}</b><span>Your story</span><i>${money(saved.bank)}</i></button>`;
    const c = sampleDay(n, 7);
    const marks = [...new Set(c.contracts.map((k) => CONTRACTS[k][0]))].map((p) => ownerMark(p)).join('');
    const boats = c.tickets.length ? `${c.tickets.length} ticket${c.tickets.length > 1 ? 's' : ''}` : '';
    return `<button class="tile" data-day="${n}"><b>${n}</b><span>${esc(boats)}</span><i>${money(c.bank)}</i><em>${marks}</em></button>`;
  }).join('');
  overlay(
    `<section id="days"><h1>Pick a day</h1><div class="tiles">${tiles}</div><button class="go q" id="back">Back</button></section>`,
  );
  click('#back', front);
  document.querySelectorAll<HTMLElement>('[data-day]').forEach((b) => {
    b.onclick = () => {
      const n = Number(b.dataset.day);
      if (saved?.day === n) return resume(saved);
      startAudio();
      openDay(sampleDay(n, seed()), true);
      go(paper);
    };
  });
}
