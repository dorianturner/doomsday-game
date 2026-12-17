import { $, esc } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { dealTerms } from '../ui/cards';
import { moodFace, ownerMark, stallIcon } from '../ui/drawings';
import { hushAll, say } from '../ui/talk';
import { kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { keep, openDay, session } from '../app/session';
import { DEALS, stand, type Power, type StandId } from '../sim/content';
import { frontPage, leave, nextDay, ownerOf, proposals, ring, termsFor, visitPower } from '../story/campaign';
import { shift } from '../story/mood';
import { ORDER, POWERS, isAllowed } from '../story/powers';
import { converse, stopTalking } from './converse';
import { night } from './night';

/**
 * After hours. Four doors. You can see who's behind each one, how they feel about you, and which two stalls they have their eye
 * on. Once you're in you can't try another, and whoever you see will want a moment of your time tomorrow.
 */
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
    if (c.with && !c.rung) return pages(c.with);
    doors();
  },
  exit() {
    stopTalking();
    view.visitor = null;
  },
};

function doors(): void {
  const c = session.campaign;
  view.visitor = null;
  const wants = proposals(c);
  const cards = ORDER.filter(isAllowed)
    .map((p) => {
      const P = POWERS[p];
      return `<button class="door" style="--own:var(--${p})" id="door-${p}" ${c.rung ? 'disabled' : ''}>
        <canvas data-who="${P.face}" data-tall="1" data-mood="${[-1, -0.5, 0.1, 0.8][c.powers[p]]}"></canvas>${moodFace(c.powers[p])}
        <strong>${esc(P.who)}</strong><span>${wants[p].map(stallIcon).join('')}</span></button>`;
    })
    .join('');
  panel(
    `<div class="doors">${cards}</div><div class="sure" id="sure"><button class="go ${c.rung ? '' : 'q'}" id="light">Go home</button></div>`,
    'office',
  );
  click('#light', sleep);
  if (!c.rung) for (const p of ORDER.filter(isAllowed)) click(`#door-${p}`, () => sure(p));
}

/** There's no coming back out, so it asks. */
function sure(p: Power): void {
  play('knock');
  document.querySelectorAll('.door').forEach((d) => d.classList.toggle('off', d.id !== `door-${p}`));
  $('#sure').innerHTML =
    `<b>Spend the evening with ${esc(POWERS[p].who.replace(/^The /, 'the '))}?</b><button class="go" id="enter">Go in</button><button class="go q" id="back">Not yet</button>`;
  click('#back', doors);
  click('#enter', () => {
    const c = session.campaign;
    visitPower(c, p);
    keep();
    const P = POWERS[p];
    const n = c.evenings[p];
    play('thud');
    view.visitor = P.face;
    const lines = n === 1 ? P.meet : P.chats[(n - 2) % P.chats.length];
    converse(
      lines.map((text) => ({ who: 'visitor' as const, text })),
      () => pages(p),
      { name: P.who, voice: P.face },
    );
  });
}

/** Tomorrow's front page, twice. The same deal, at one stall or the other, and exactly what will be true. */
function pages(p: Power): void {
  const c = session.campaign;
  const P = POWERS[p];
  view.visitor = P.face;
  const speak = (text: string, feeling: number): void => {
    view.visitorMood = feeling;
    say('visitor', text, 99, P.face);
  };
  const { days, gift } = termsFor(c, p);
  const page = (id: StandId): string => {
    const f = frontPage(p, id);
    const was = ownerOf(c, id);
    // What a yes does to how they feel, and to how whoever has it now feels.
    const feels = [p, was]
      .filter((o, i, a): o is Power => o !== 'pip' && a.indexOf(o) === i)
      .map(
        (o) =>
          `<span>${ownerMark(o)}${moodFace(c.powers[o])}<i>→</i>${moodFace(shift(c.powers[o], o === p ? 1 : -1))}</span>`,
      )
      .join('');
    return `<button class="front" id="pick-${id}"><div class="law">${stallIcon(id)}<b>${esc(stand(id).short)}</b><i>${days > 1 ? `${days} days` : 'Tomorrow'}</i></div>
      <h3>${esc(f.title)}</h3><p class="deal"><b>${DEALS[p].name}</b>${dealTerms(p)}${gift ? '<em>No catch tomorrow</em>' : ''}</p><div class="feels">${feels}</div></button>`;
  };
  const wants = proposals(c)[p];
  panel(
    `<div id="fronts">${wants.map(page).join('')}</div><div class="sure" id="sure"><button class="go q" id="nothing">Leave with nothing</button></div>`,
    'meeting',
  );
  const over = (): void => {
    $('#sure').innerHTML = '<button class="go" id="light">Go home</button>';
    click('#light', sleep);
    document.querySelectorAll<HTMLButtonElement>('.front').forEach((b) => (b.disabled = true));
  };
  for (const id of wants)
    click(`#pick-${id}`, () => {
      const story = ring(c, p, id);
      keep();
      speak(P.yes, 0.8);
      document.querySelectorAll('.front').forEach((b) => b.classList.toggle('off', b.id !== `pick-${id}`));
      $(`#pick-${id} h3`).textContent = story.title;
      $(`#pick-${id}`).insertAdjacentHTML('beforeend', '<i class="stamp">To print</i>');
      play('stamp');
      kick(10);
      over();
    });
  click('#nothing', () => {
    leave(c);
    keep();
    speak(P.no, -0.6);
    document.querySelectorAll('.front').forEach((b) => b.classList.add('off'));
    play('clunk');
    over();
  });
}

/** The lamp goes out, then everything does. */
function sleep(): void {
  const c = session.campaign;
  play('out');
  hushAll();
  view.lamp = 0;
  panel('');
  after(0.5, () => (view.veilT = 1));
  after(1.6, () => {
    if (!nextDay(c)) return;
    keep();
    openDay(c);
    go(night);
  });
}
