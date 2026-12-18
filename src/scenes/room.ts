import { $, esc, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { BELL, PHONE, chipIcon, moodFace } from '../ui/drawings';
import { hushAll, say } from '../ui/talk';
import { kick, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { refresh, ringBell, session } from '../app/session';
import { COSTS, bailedOut, pays, nextTicket, targetChips } from '../story/campaign';
import { client, visitOn, type ClientId, type Visit } from '../story/clients';
import { moodOf, shift } from '../story/mood';
import { buyIn } from '../story/money';
import { POWERS } from '../story/powers';
import { TASK, detail } from '../story/terms';
import { MORNINGS } from '../story/lines';
import { missionDemo, showContracts } from './contracts';
import { converse, stopTalking, type Said } from './converse';
import { pit } from './pit';
import { offer } from './moment';
import { showPaper } from './paper';

let seeing: ClientId | null = null;
/** You've put the phone down. */
let answered = false;

/** Your colleagues first, then everybody who's waiting, one at a time. Then there's a bell. */
export const room: Scene = {
  name: 'room',
  enter() {
    view.stage = 'morning';
    answered = false;
    overlay('');
    showTopBar(true);
    const c = session.campaign;
    const price = nextTicket(c);
    $('#cash').textContent = price === null ? 'All aboard' : money(c.bank) + ' / ' + money(price);
    $('#cash').classList.add('towards');
    $('#read').hidden = false;
    click('#read', () => showPaper(() => overlay(''), 'Put it down'));
    $('#deals').hidden = !session.campaign.contracts.length && !session.promises.some((p) => p.taken);
    click('#deals', () => showContracts(() => overlay('')));
    // The three you share an office with get a word in before anybody's let through the door.
    converse(session.promises.length ? [] : MORNINGS[session.campaign.day - 1], () => call(waiting));
  },
  exit() {
    $('#cash').classList.remove('towards');
    stopTalking();
    view.visitor = seeing = null;
    $('#read').hidden = $('#deals').hidden = true;
  },
};

const visit = (id: ClientId): Visit => visitOn(id, session.campaign.day)!;
const answer = (id: ClientId) => session.promises.find((p) => p.client === id);

/** You signed something last night, so the phone goes before anybody's let in. It isn't a question. */
function call(done: () => void): void {
  const c = session.campaign;
  if (!c.caller || session.promises.length || answered) return done();
  const P = POWERS[c.caller];
  play('ring');
  const again = (): void => after(2.4, () => $('#pickup') && (play('ring'), again()));
  again();
  panel(`<button id="pickup" aria-label="Pick up the phone">${PHONE}</button>`, 'waiting');
  click('#pickup', () => {
    play('clunk');
    const lines = P.calls[c.day - 2];
    converse(
      lines.map((text) => ({ who: 'phone' as const, text })),
      () => {
        panel(
          `<div id="deal"><div class="terms brief">
          <div class="training ${c.caller}" inert aria-hidden="true">${offer({ who: c.caller!, kind: 'offer', done: 0, pictures: ['harbour', 'candle', 'land', 'lemon'], answer: 1 }, 1)}<i></i></div>
          <div class="box task"><b>${esc(P.task)}</b><p>${esc(P.how)}</p></div>
          <div class="fees">${chipIcon('+2')}<span class="feels">${moodFace(c.powers[c.caller!])} → ${moodFace(shift(c.powers[c.caller!], 1))}</span></div></div>
          <div class="stamps"><button class="go" id="fine">Fine</button></div></div>`,
          'meeting',
        );
        say('phone', lines[lines.length - 1], 99, P.face);
        click('#fine', () => {
          answered = true;
          hushAll();
          play('clunk');
          done();
        });
      },
      { name: P.who, about: 'On the phone', voice: P.face },
    );
  });
}

/** Faces and names. What they want, you find out by asking. */
function waiting(): void {
  view.visitor = seeing = null;
  const ids = session.script.clients;
  if (ids.every(answer)) return bell();
  const c = session.campaign;
  panel(
    `<div id="calls">${ids
      .map((id) => {
        const done = answer(id);
        const r = c.clients[id];
        return `<button class="call ${done ? (done.taken ? 'yes' : 'no') : ''}" id="see-${id}" ${done ? 'disabled' : ''}>
          <canvas data-who="${id}" data-mood="${Math.max(-1, Math.min(1, r.bond / 2))}"></canvas><strong>${esc(client(id).name)}</strong>${r.last ? moodFace(moodOf(r.bond)) : ''}</button>`;
      })
      .join('')}</div>`,
    'waiting',
  );
  for (const id of ids) if (!answer(id)) click(`#see-${id}`, () => meet(id));
}

/** Everybody's been seen. Pounds go in here, and chips come out. */
function bell(): void {
  const c = session.campaign;
  hushAll();
  panel(
    `<strong class="bell-title">RING THE BELL</strong><button id="bell" aria-label="Ring the bell">${BELL}</button>
    ${targetChips(c) === null ? '' : `<div class="goal">${targetChips(c) ? 'Next ticket · Finish with ' + targetChips(c) + ' chips' : 'Fare covered'}</div>`}
    <div class="buyin"><b>${bailedOut(c) ? 'Mags pays' : money(buyIn(c.day))}</b><i>→</i>${chipIcon(session.day.setup.chips)}</div>`,
    'belfry',
  );
  click('#bell', () => {
    play('bell');
    $('#bell').classList.add('rung');
    $('#bell').onclick = null;
    after(0.45, () => {
      ringBell();
      go(pit);
    });
  });
}

/** The first time, they tell you who they are. After that, it's what came of last time, and how they've been. */
function smallTalk(id: ClientId): Said[] {
  const { last } = session.campaign.clients[id];
  const v = visit(id);
  if (!last || !v.after) return client(id).meet.map((text) => ({ who: 'visitor', text }));
  return [
    { who: 'visitor', text: v.after[last], feeling: last === 'kept' ? 0.7 : last === 'broken' ? -0.8 : 0 },
    { who: 'visitor', text: v.life! },
  ];
}

function meet(id: ClientId): void {
  const c = client(id);
  hushAll();
  play('ring');
  view.visitor = seeing = id;
  converse(smallTalk(id), () => business(id), { name: c.name, about: c.about, voice: id });
}

/** What they want. The contract is on the desk, and you take it or you don't. Then they say one more thing. */
function business(id: ClientId): void {
  const c = client(id);
  const v = visit(id);
  const camp = session.campaign;
  const already = session.promises.filter((p) => p.taken).length;
  const fee = pays(id, v.day, already);
  const speak = (text: string, feeling: number): void => {
    say('visitor', text, 99, id);
    view.visitorMood = feeling;
  };
  panel(
    `<div id="deal"><div class="terms brief">
      ${missionDemo(id, session.day.board.length)}
      <div class="box task"><b>${esc(TASK[id])}</b><p>${esc(detail(id, session.day.board.length))}</p></div>
      <div class="fees"><span>Kept ${chipIcon('+' + fee)}</span>${already ? '<small>Includes +' + (fee - pays(id, v.day, 0)) + '</small>' : ''}<span>Missed ${chipIcon('−' + COSTS)}</span></div>
    </div><div class="stamps"><button class="go" id="take">Accept</button><button class="go q" id="refuse">Refuse</button></div></div>`,
    'meeting',
  );
  speak(v.says, 0.2);

  const decide = (taken: boolean): void => {
    session.promises.push({ client: id, visit: v, taken });
    refresh();
    play('stamp');
    kick(9);
    speak(taken ? v.yes : v.no, taken ? 0.8 : -0.2);
    $('#deals').hidden = !session.campaign.contracts.length && !session.promises.some((q) => q.taken);
    $('.stamps').innerHTML = `<i class="stamp ${taken ? '' : 'no'}">${taken ? 'Signed' : 'Refused'}</i>
      <button class="go q" id="next">Next</button>`;
    click('#next', () => {
      hushAll();
      // Straight on to whoever's next, unless there's a choice of who that is.
      const left = session.script.clients.filter((q) => !answer(q));
      if (left.length === 1) meet(left[0]);
      else waiting();
    });
  };
  click('#take', () => decide(true));
  click('#refuse', () => decide(false));
}
