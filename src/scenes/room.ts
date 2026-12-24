import { $, esc, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { drawToy } from '../ui/handshake-art';
import { play } from '../ui/audio';
import { BELL, PHONE, chipIcon, moodFace } from '../ui/drawings';
import { hushAll, say } from '../ui/talk';
import { kick, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { refresh, ringBell, session } from '../app/session';
import { terms } from '../sim/content';
import { pressToy, releaseToy, stepToy, toy, wanted, KEYS, type Told, type Toy } from '../sim/handshake';
import type { Power } from '../sim/types';
import { bailedOut, nextTicket, pickUp, targetChips } from '../story/campaign';
import { ACKNOWLEDGE, AGAIN, client, visitOn, type ClientId, type Visit } from '../story/clients';
import { moodOf, shift } from '../story/mood';
import { buyIn } from '../story/money';
import { POWERS, ringing, visitFrom } from '../story/powers';
import { TASK, detail, toAgree } from '../story/terms';
import { MORNINGS } from '../story/lines';
import { showContracts } from './contracts';
import { converse, stopTalking, type Said } from './converse';
import { pit } from './pit';
import { offer } from './moment';
import { showPaper } from './paper';

let seeing: ClientId | null = null;
/** You've dealt with whoever rang. */
let answered = false;
/** The job in front of you, done once by hand. */
let shaking: { toy: Toy; tell: (told: Told) => void } | null = null;
let purred = 0;
const letGo = (): void => shaking?.tell(releaseToy(shaking.toy));

/** Your colleagues first, then everybody who's waiting, one at a time. Then there's a bell. */
export const room: Scene = {
  name: 'room',
  enter() {
    view.stage = 'morning';
    answered = false;
    shaking = null;
    addEventListener('pointerup', letGo);
    addEventListener('pointercancel', letGo);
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
  update(dt) {
    const cv = $<HTMLCanvasElement>('canvas[data-toy]');
    if (!shaking || !cv || !$('#over').hidden) return;
    // Small steps, so a slow frame can't skip the moment it matters.
    for (let left = Math.min(dt, 0.25); left > 0; left -= 0.05)
      shaking.tell(stepToy(shaking.toy, Math.min(left, 0.05)));
    if (!shaking) return;
    showHow(cv, shaking.toy);
    if (shaking.toy.held && !shaking.toy.done && clock.now - purred > 0.27) {
      purred = clock.now;
      play('purr', shaking.toy.have * 2);
    }
    drawToy(cv, shaking.toy, clock.now);
  },
  exit() {
    shaking = null;
    removeEventListener('pointerup', letGo);
    removeEventListener('pointercancel', letGo);
    $('#cash').classList.remove('towards');
    stopTalking();
    view.visitor = seeing = null;
    $('#read').hidden = $('#deals').hidden = true;
  },
};

/** Says what to do, and lights the button that does it. */
function showHow(cv: HTMLCanvasElement, g: Toy): void {
  const want = String(wanted(g) ?? '');
  cv.dataset.want = want;
  const how = $('.agree b');
  const text = toAgree(g);
  if (how.textContent !== text) how.textContent = text;
  document.querySelectorAll<HTMLElement>('.keys .key').forEach((b, n) => {
    // Any of the Colonel's three will do, in any order.
    b.classList.toggle('lit', want !== '' && (g.who === 'thrupp' ? !g.out[n] : want === String(n)));
    b.classList.toggle('held', g.held);
    b.classList.toggle('idle', want === '' && !g.held);
  });
}

const visit = (id: ClientId): Visit => visitOn(id, session.campaign.day)!;
const answer = (id: ClientId) => session.promises.find((p) => p.client === id);

/** Two of the four ring at once, before anybody's let in, and you can only pick one up. Whoever you don't rings off. */
function call(done: () => void): void {
  const c = session.campaign;
  if (session.promises.length || answered) return done();
  c.caller = null;
  refresh();
  const lines = ringing(c.day);
  if (!lines.length) return done();
  const over = (): void => {
    answered = true;
    hushAll();
    done();
  };
  play('ring');
  const again = (): void => after(3.4, () => $('#lines') && (play('ring'), again()));
  again();
  panel(
    `<div id="lines">${lines
      .map((p) => {
        const P = POWERS[p];
        return `<button class="call line ${p}" id="pickup-${p}" aria-label="Pick up to ${esc(P.who)}. ${esc(P.task)}">${PHONE}
          <canvas data-who="${P.face}" data-mood="${(c.powers[p] - 2) / 2}"></canvas>
          <span><strong>${esc(P.who)}</strong><small>${esc(P.task)}</small></span></button>`;
      })
      .join('')}</div><button class="link" id="ignore">Let them ring</button>`,
    'waiting',
  );
  for (const p of lines) click(`#pickup-${p}`, () => (play('pickup'), pickUp(c, p), refresh(), onThePhone(p, over)));
  click('#ignore', () => (play('hangup'), over()));
}
/** They ring from downstairs. Then they're in front of you, like anybody else. */
function onThePhone(p: Power, over: () => void): void {
  const c = session.campaign;
  const P = POWERS[p];
  const text = P.rings[Math.min(c.signed[p], P.rings.length - 1)];
  converse([{ who: 'phone', text }], () => (play('hangup'), inPerson(p, over)), {
    name: P.who,
    about: 'On the phone',
    voice: P.face,
  });
}
function inPerson(p: Power, over: () => void): void {
  const c = session.campaign;
  const P = POWERS[p];
  const { chat, ask } = visitFrom(p, c.day, c.signed[p]);
  play('counter');
  view.visitor = P.face;
  const feeling = Math.max(-1, Math.min(1, (c.powers[p] - 2) / 2));
  converse(
    [...chat, ...ask].map((text) => ({ who: 'visitor' as const, text, feeling })),
    () => {
      panel(
        `<div id="deal"><div class="terms brief">
          <div class="training ${p}" inert aria-hidden="true">${offer({ who: p, kind: 'offer', done: 0, pictures: ['harbour', 'candle', 'land', 'lemon'], answer: 1 }, 1)}<i></i></div>
          <div class="box task"><b>${esc(P.task)}</b><p>${esc(P.how)}</p></div>
          <div class="fees">${chipIcon('+2')}<span class="feels">${moodFace(c.powers[p])} → ${moodFace(shift(c.powers[p], 1))}</span></div></div>
          <div class="stamps"><button class="go" id="fine">Fine</button></div></div>`,
        'meeting',
      );
      say('visitor', ask[ask.length - 1], 99, P.face);
      view.visitorMood = Math.max(feeling, 0.4);
      click('#fine', () => {
        view.visitor = null;
        over();
      });
    },
    { name: P.who, about: P.name === P.who ? '' : P.name, voice: P.face },
  );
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
  play('counter');
  view.visitor = seeing = id;
  converse(smallTalk(id), () => business(id), { name: c.name, about: c.about, voice: id });
}

/** What they want, what it's worth, and the thing itself on the desk in front of you. Doing it once is how you say yes. */
function business(id: ClientId): void {
  const v = visit(id);
  const { pays, costs } = terms(v.day);
  const stalls = session.day.board.length;
  const speak = (text: string, feeling: number): void => {
    say('visitor', text, 99, id);
    view.visitorMood = feeling;
  };
  panel(
    `<div id="deal" class="shake"><div class="terms brief">
      <div class="box task"><b>${esc(TASK[id])}</b><p>${esc(detail(id, stalls))}</p></div>
      <div class="fees"><span>Paid ${chipIcon('+' + pays)}</span><span>Missed ${chipIcon('−' + costs)}</span></div>
    </div><div class="toy"><p class="agree" aria-live="polite">To agree: <b></b></p><canvas data-toy="${id}" width="460" height="144" role="img" aria-label="${esc(TASK[id])}"></canvas>
      <div class="keys">${KEYS[id].map((k, n) => `<button class="key ${k.split(' ')[0].toLowerCase()}" id="toy-${n}">${k}</button>`).join('')}</div></div></div>`,
    'meeting',
  );
  speak(v.says, 0.2);
  const g = toy(id);
  shaking = { toy: g, tell };
  let pressed = -9;
  const press = (n: number): void => {
    pressed = clock.now;
    tell(pressToy(g, n), n);
  };
  KEYS[id].forEach((_, n) => {
    const b = $(`#toy-${n}`);
    b.onpointerdown = () => press(n);
    // The keyboard, and anything else that can only click.
    b.onclick = (e) => void (e.detail === 0 && clock.now - pressed > 0.25 && press(n));
  });
  const cv = $('canvas[data-toy]');
  // Touching the thing itself works too, unless there's more than one button it could mean.
  if (KEYS[id].length === 1 || id === 'hoshino') cv.onpointerdown = () => press(0);
  $('#toy-0').focus({ preventScroll: true });

  function tell(told: Told, n = -1): void {
    if (told === 'cue')
      play({ thrupp: 'whistle', hoshino: 'lid', crumb: 'knock', vane: 'out' }[id as string] ?? 'tick');
    else if (told === 'good') {
      if (id !== 'pellow') play('whole', g.have * 2);
      if (id === 'thrupp') $<HTMLButtonElement>(`#toy-${n}`).disabled = true;
    } else if (told === 'again') {
      play('bad');
      speak(AGAIN[id], -0.7);
      document.querySelectorAll<HTMLButtonElement>('.keys button').forEach((b) => (b.disabled = false));
    } else if (told === 'done') settle();
  }
  function settle(): void {
    session.promises.push({ client: id, visit: v, taken: true });
    refresh();
    play('seal');
    if (id === 'pellow') play('meow');
    kick(9);
    speak(v.yes, 0.9);
    $('#deals').hidden = false;
    $('.toy').insertAdjacentHTML('beforeend', '<i class="stamp">Agreed</i>');
    $('.agree').style.visibility = 'hidden';
    $('.keys').innerHTML = `<button class="go" id="next">${esc(ACKNOWLEDGE[id])}</button>`;
    // A breath, so a finger still going doesn't send them away.
    const next = $<HTMLButtonElement>('#next');
    next.disabled = true;
    after(0.35, () => {
      if (!next.isConnected) return;
      next.disabled = false;
      next.focus({ preventScroll: true });
    });
    click('#next', () => {
      hushAll();
      shaking = null;
      // Straight on to whoever's next, unless there's a choice of who that is.
      const left = session.script.clients.filter((q) => !answer(q));
      if (left.length === 1) meet(left[0]);
      else waiting();
    });
  }
}
