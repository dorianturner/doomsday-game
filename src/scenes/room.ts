import { $, esc, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { BELL, chipIcon, moodFace } from '../ui/drawings';
import { hushAll, say } from '../ui/talk';
import { kick, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { refresh, ringBell, session } from '../app/session';
import { COSTS, bailedOut, clash, helps, pays } from '../story/campaign';
import { client, visitOn, type ClientId, type Visit } from '../story/clients';
import { CROSS } from '../story/mood';
import { buyIn } from '../story/money';
import { inFull, told } from '../story/terms';
import { MORNINGS } from '../story/lines';
import { showContracts } from './contracts';
import { converse, stopTalking, type Said } from './converse';
import { pit } from './pit';
import { showPaper } from './paper';

const PITCH: Record<ClientId, number> = { pellow: 330, hoshino: 170, pip: 520, crumb: 260, thrupp: 130, vane: 210 };
let seeing: ClientId | null = null;

/** Your colleagues first, then everybody who's waiting, one at a time. Then there's a bell. */
export const room: Scene = {
  name: 'room',
  enter() {
    view.stage = 'morning';
    overlay('');
    showTopBar(true);
    $('#read').hidden = false;
    click('#read', () => showPaper(() => overlay(''), 'Put it down'));
    $('#deals').hidden = !session.promises.some((p) => p.taken);
    click('#deals', () => showContracts(() => overlay('')));
    // The three you share an office with get a word in before anybody's let through the door.
    converse(session.promises.length ? [] : MORNINGS[session.campaign.day - 1], waiting);
  },
  exit() {
    stopTalking();
    view.visitor = seeing = null;
    $('#read').hidden = $('#deals').hidden = true;
  },
};

const visit = (id: ClientId): Visit => visitOn(id, session.campaign.day)!;
const answer = (id: ClientId) => session.promises.find((p) => p.client === id);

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
          <canvas data-who="${id}" data-mood="${(r.mood - 1.6) / 1.6}"></canvas><strong>${esc(client(id).name)}</strong>${r.last ? moodFace(r.mood) : ''}</button>`;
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
    `<button id="bell" aria-label="Ring the bell">${BELL}</button>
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

const chips = (n: number): string => `${n} chip${n === 1 ? '' : 's'}`;

/** The first time, they tell you who they are. After that, it's what came of last time, and how they've been. */
function smallTalk(id: ClientId): Said[] {
  const { last } = session.campaign.clients[id];
  const v = visit(id);
  if (!last || !v.after) return client(id).meet.map((text) => ({ who: 'visitor', text }));
  return [
    { who: 'visitor', text: v.after[last], feeling: last === 'kept' ? 0.7 : last === 'broken' ? -0.8 : -0.3 },
    { who: 'visitor', text: v.life! },
  ];
}

function meet(id: ClientId): void {
  const c = client(id);
  hushAll();
  play('ring');
  view.visitor = seeing = id;
  converse(smallTalk(id), () => business(id), { name: c.name, about: c.about, pitch: PITCH[id] });
}

/** What they want. The contract is on the desk, and you take it or you don't. Then they say one more thing. */
function business(id: ClientId): void {
  const c = client(id);
  const v = visit(id);
  const camp = session.campaign;
  const { mood } = camp.clients[id];
  const speak = (text: string, feeling: number): void => {
    say('visitor', text, 99, PITCH[id]);
    view.visitorMood = feeling;
  };
  const info = helps(camp, id)
    ? told(v.info.text, v.info.plan.at, session.day.setup.seconds)
    : `${c.name} isn’t telling`;
  const against = session.promises.filter((p) => p.taken && clash(p.visit, v));
  const worst = against.some((p) => clash(p.visit, v) === 'never');
  // Only said when it's true: they were already cross, so a no today means trouble today.
  const threat = camp.day >= 3 && mood <= CROSS;
  panel(
    `<div id="deal"><div class="terms">
      <div class="box task"><span>Task</span><b>${esc(inFull(v.job))}</b></div>
      <div class="box"><span>Pays</span><b>${chips(pays(camp, id, v))}</b></div>
      <div class="box fail"><span>Failure</span><b>Lose ${chips(COSTS)}</b></div>
      <div class="box"><span>Info</span><b>${esc(info)}</b></div>
      ${against.length ? `<div class="box clash"><span>${worst ? 'You can’t do both' : 'Tricky with'}</span><b>${against.map((p) => `${esc(client(p.client).name)}: ${esc(inFull(p.visit.job))}`).join('. ')}</b></div>` : ''}
    </div><div class="stamps"><button class="go" id="take">Accept</button><button class="go q" id="refuse">Refuse${threat ? `<small>${esc(c.sabotage)}</small>` : ''}</button></div></div>`,
    'meeting',
  );
  speak(v.says, 0.2);

  const decide = (taken: boolean): void => {
    session.promises.push({ client: id, visit: v, taken });
    refresh();
    play('stamp');
    kick(9);
    $('.task').insertAdjacentHTML(
      'beforeend',
      `<i class="stamp ${taken ? '' : 'no'}">${taken ? 'Signed' : 'Refused'}</i>`,
    );
    speak(taken ? v.yes : v.no, taken ? 0.8 : -0.8);
    $('#deals').hidden = !session.promises.some((q) => q.taken);
    $('.stamps').innerHTML = '<button class="go q" id="next">Next</button>';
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
