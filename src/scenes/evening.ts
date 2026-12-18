import { $, esc } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { dealTerms } from '../ui/cards';
import { PHONE, chipIcon, moodFace, ownerMark, stallIcon } from '../ui/drawings';
import { hushAll, say } from '../ui/talk';
import { kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { keep, openDay, session } from '../app/session';
import { preview } from '../story/preview';
import { DEALS, stand, type Power } from '../sim/content';
import {
  frontPage,
  leave,
  nextDay,
  ownerOf,
  proposals,
  ring,
  termsFor,
  visitPower,
  type Offer,
} from '../story/campaign';
import { shift } from '../story/mood';
import { EXAMPLES, verdict, ORDER, POWERS, isAllowed } from '../story/powers';
import { converse, stopTalking } from './converse';
import { night } from './night';

/**
 * After hours. Four doors. You can see who's behind each one, how they feel about you, and which two stalls they have their eye
 * on. Once you're in you can't try another, and if you sign anything, they'll be on the phone in the morning.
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
        <strong>${esc(P.who)}</strong><span>${wants[p].map((o) => stallIcon(o.id)).join('')}</span></button>`;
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
      [...lines, ...c.history.slice(-1).map((last) => verdict(p, last))].map((text) => ({
        who: 'visitor' as const,
        text,
      })),
      () => pages(p),
      { name: P.who, voice: P.face },
    );
  });
}

/** Tomorrow's front page, twice. Two different deals, exactly what will be true, and what they'll want for it. */
function pages(p: Power): void {
  const c = session.campaign;
  const P = POWERS[p];
  view.visitor = P.face;
  const speak = (text: string, feeling: number): void => {
    view.visitorMood = feeling;
    say('visitor', text, 99, P.face);
  };
  const { days, gift } = termsFor(c, p);
  const page = (o: Offer): string => {
    const { id, deal } = o;
    const was = ownerOf(c, id);
    const demo = EXAMPLES[deal]
      .map((example, i) => {
        const { move, label } = example;
        const paid = preview(deal, example, gift);
        const signed = (n: number) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0');
        return `<span class="example ${i ? 'cost' : ''}"><small>${label}</small>${chipIcon(signed(move))} → ${chipIcon(signed(paid))}</span>`;
      })
      .join('');

    // Signing upsets whoever has it now. Doing the job is what makes a friend of this one.
    const feels = (o: Power, by: 1 | -1): string =>
      `<span>${ownerMark(o)}${moodFace(c.powers[o])}<i>→</i>${moodFace(shift(c.powers[o], by))}</span>`;
    return `<button class="front" id="pick-${id}"><div class="law">${stallIcon(id)}<b>${esc(stand(id).short)}</b>${was !== p && was !== 'pip' ? `<div class="feels">${feels(was, -1)}</div>` : ''}<i>${days > 1 ? `${days} days` : '1 day'}</i></div>
      <h3>${esc(frontPage(o).title)}</h3><p class="deal"><b>${DEALS[deal].name}</b>${dealTerms(deal, gift)}${gift ? '<em>No catch tomorrow</em>' : ''}</p>
      <div class="worked">${demo}</div><div class="morrow">${PHONE}<b>${esc(P.tomorrow)}</b>${chipIcon('+2')}<div class="feels">${feels(p, 1)}</div></div></button>`;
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
  for (const o of wants) {
    const { id } = o;
    click(`#pick-${id}`, () => {
      const story = ring(c, o);
      keep();
      speak(P.yes, 0.8);
      document.querySelectorAll('.front').forEach((b) => b.classList.toggle('off', b.id !== `pick-${id}`));
      $(`#pick-${id} h3`).textContent = story.title;
      const chosen = $(`#pick-${id}`);
      chosen.classList.add('signed', p);
      chosen.style.setProperty('--own', `var(--${p})`);
      const mark = { church: 'Blessed', machine: 'Filed', council: 'Approved', bay: 'Claimed' }[p];
      chosen.querySelector('.worked')!.innerHTML = `<i class="stamp">${ownerMark(p)}${mark}</i>`;
      play({ church: 'amen', machine: 'printer', council: 'stamp', bay: 'splash' }[p]);
      kick(10);
      over();
    });
  }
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
