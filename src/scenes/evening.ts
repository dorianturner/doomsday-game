import { $, esc } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { moodFace, ownerMark } from '../ui/drawings';
import { hushAll, say } from '../ui/talk';
import { kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { keep, openDay, session } from '../app/session';
import { STANDS, stand, type Power, type StandId } from '../sim/content';
import { farFor, frontPage, isLastDay, known, nailedOn, nextDay, ownerOf, proposals, ring } from '../story/campaign';
import { shift } from '../story/mood';
import { ORDER, POWERS, isAllowed, type Far } from '../story/powers';
import { paper } from './paper';

const FAR: Record<Far, string> = { notice: 'Tomorrow only', law: 'For good', parade: 'For good, with a parade' };

/** Who you've turned down tonight. They don't ask twice. */
let refused = new Set<Power>();

/** After hours. Four powerful people each want to change one stall. Say yes to one, and it's true in the morning. */
export const evening: Scene = {
  name: 'evening',
  enter() {
    const c = session.campaign;
    resetView();
    view.stage = 'evening';
    view.god = view.godT = 0.45 + c.day * 0.02;
    view.dark = view.darkT = 0.42;
    overlay('');
    showTopBar(true);
    refused = new Set();
    if (c.day === 1 && !c.rung) after(0.6, () => say('mags', 'They all want something. Say yes to *one*.', 5));
    office();
  },
  exit: () => void (view.visitor = null),
};

/** Four people, how they feel about you, and the stall each of them wants. */
function office(): void {
  const c = session.campaign;
  view.visitor = null;
  const wants = proposals(c);
  const powers = ORDER.filter(isAllowed);
  const cards = powers
    .map((p) => {
      const id = wants[p];
      return `<button class="call power" style="--own:var(--${p})" id="talk-${p}" ${c.rung || !id || refused.has(p) ? 'disabled' : ''}>
        ${ownerMark(p)}<strong>${esc(POWERS[p].name)}</strong>${moodFace(c.powers[p])}${id ? `<b>${esc(stand(id).short)}</b>` : ''}</button>`;
    })
    .join('');
  const town = STANDS.filter((s) => known(c).includes(s.id))
    .map((s) => `<span>${ownerMark(ownerOf(c, s.id))}${esc(s.short)}</span>`)
    .join('');
  panel(
    `<div id="calls" class="four">${cards}</div><div class="foot"><div class="town">${town}</div><button class="go ${c.rung ? '' : 'q'}" id="light">Go home</button></div>`,
    'office',
  );
  if (!c.rung) for (const p of powers) if (wants[p]) click(`#talk-${p}`, () => talk(p, wants[p]!));
  click('#light', sleep);
}

/** The same shape as the waiting room: they talk, you say yes or no, and they say one more thing. */
function talk(p: Power, id: StandId): void {
  const c = session.campaign;
  const P = POWERS[p];
  const page = frontPage(p, id);
  const was = ownerOf(c, id);
  hushAll();
  play(p === 'bay' ? 'ring' : 'ding');
  // Mr Hoshino isn't staff, so he has to come in and sit down.
  if (P.through === 'hoshino') view.visitor = 'hoshino';
  const speak = (text: string, feeling: number): void => {
    view.visitorMood = feeling;
    say(P.through === 'hoshino' ? 'visitor' : P.through, text, 99, P.through === 'hoshino' ? 170 : undefined);
  };
  // What a yes does to how they feel, and to how whoever has it now feels.
  const feels = [p, was]
    .filter((o, i, a): o is Power => o !== 'pip' && a.indexOf(o) === i)
    .map(
      (o) =>
        `<span>${ownerMark(o)}${moodFace(c.powers[o])}<i>→</i>${moodFace(shift(c.powers[o], o === p ? 1 : -1))}</span>`,
    )
    .join('');
  panel(
    `<div id="deal"><article id="press"><div class="law">${ownerMark(p)}<b>${esc(stand(id).short)}</b><i>${nailedOn(c, id) ? 'Only loosens the old law' : FAR[farFor(c, p)]}</i></div>
      <h3>${esc(page.title)}</h3><p>${esc(page.law!.rule)}</p><div class="feels">${feels}</div></article>
    <div class="stamps"><button class="go" id="agree">Yes</button><button class="go q" id="no">No</button></div></div>`,
    'meeting',
  );
  speak(P.asks[c.calls[p] % P.asks.length], 0.1);

  click('#no', () => {
    refused.add(p);
    play('clunk');
    speak(P.no, -0.6);
    $('#press').classList.add('off');
    $('.stamps').innerHTML = '<button class="go q" id="done">Back</button>';
    click('#done', () => (hushAll(), office()));
  });
  click('#agree', () => {
    const story = ring(c, p, id);
    keep();
    speak(P.yes, 0.8);
    $('#press h3').textContent = story.title;
    $('#press').insertAdjacentHTML('beforeend', '<i class="stamp">To print</i>');
    play('stamp');
    kick(10);
    $('.stamps').innerHTML = '<button class="go" id="light">Go home</button>';
    click('#light', sleep);
  });
}

function sleep(): void {
  const c = session.campaign;
  play('out');
  hushAll();
  view.visitor = null;
  view.lamp = 0;
  view.darkT = 1;
  panel('');
  after(1.2, () => {
    if (isLastDay(c)) return;
    nextDay(c);
    keep();
    openDay(c);
    go(paper);
  });
}
