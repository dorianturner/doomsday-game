import { $, esc, money } from '../ui/dom';
import { click, drawTopBar, overlay, panel, pin } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play } from '../ui/audio';
import { hushAll, mumble, say } from '../ui/talk';
import { view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { refresh, ringBell, session } from '../app/session';
import { ADVANCE, FORFEIT, pitchFor, type Promise_ } from '../story/campaign';
import { client, type Answer, type ClientId } from '../story/clients';
import { stand } from '../sim/content';
import { pit } from './pit';
import { showPaper } from './paper';

const PITCH: Record<ClientId, number> = { pellow: 330, hoshino: 170, pip: 520, crumb: 260, thrupp: 130, vane: 210 };
const SAID: Record<Answer, string> = { yes: 'Promised', collude: 'In it together', lie: 'Lied to', no: 'Sent away' };

/** 7am to 9am. See as many people as you like. The clock moves when you talk, and never shuts anyone out. */
export const room: Scene = {
  name: 'room',
  enter() {
    view.stage = 'morning';
    overlay('');
    $('#read').hidden = false;
    click('#read', () => {
      const back = () => {
        overlay('');
        click('#read', () => room.enter());
        room.enter();
      };
      hushAll();
      showPaper(back, 'Put it down');
    });
    if (!session.promises.length) {
      let at = 0.3;
      for (const l of session.script.morning) {
        after(at, () => !view.visitor && say(l.who, l.text, l.seconds ?? 4.5));
        at += (l.seconds ?? 4.5) - 0.8;
      }
    }
    waiting();
  },
  update() {
    const n = session.script.clients.length;
    const mins = Math.round((120 * session.promises.length) / Math.max(1, n));
    drawTopBar(`${7 + Math.floor(mins / 60)}.${String(mins % 60).padStart(2, '0')}am`);
  },
  exit() {
    view.visitor = null;
    $('#read').hidden = true;
  },
};

function waiting(): void {
  view.visitor = null;
  const left = session.script.clients.filter((id) => !session.promises.some((p) => p.client === id));
  const cards = session.script.clients
    .map((id) => {
      const done = session.promises.find((p) => p.client === id);
      const c = client(id);
      return `<button class="call" id="see-${id}" ${done ? 'disabled' : ''}><strong>${esc(c.name)}</strong>${done ? esc(SAID[done.answer]) : esc(c.about)}</button>`;
    })
    .join('');
  panel(`<div id="say"><h2>${left.length ? 'Waiting to see you' : 'That’s everyone'}</h2><div id="calls" style="--n:${session.script.clients.length}">${cards}</div>
    <div class="row"><button class="go ${left.length ? 'q' : ''}" id="bell">Ring the bell</button><span>${left.length ? 'See them all, or don’t.' : 'It’s nine o’clock.'}</span></div></div>`);
  for (const id of left) click(`#see-${id}`, () => meet(id));
  click('#bell', () => {
    ringBell();
    go(pit);
  });
}

function meet(id: ClientId): void {
  const c = client(id);
  const pitch = pitchFor(session.campaign, id);
  const asked = new Set<number>();
  let fee = 1;
  hushAll();
  play('ring');
  view.visitor = id;
  view.visitorMood = 0.15;
  const speak = (text: string, mood = 0.1): void => {
    $('#words').innerHTML = esc(text).replace(/\*(.+?)\*/g, '<em>$1</em>');
    view.visitorTalk = clock.now + Math.min(3, text.length * 0.045);
    view.visitorMood = mood;
    mumble(PITCH[id], text);
  };
  const cash = session.campaign ? session.day.setup.cash : 1_000_000;
  const pay = (share: number) => money(Math.round((cash * share) / 1000) * 1000);

  const options = (): void => {
    const asks = pitch.asks
      .map((a, i) => (asked.has(i) ? '' : `<button class="ask" id="ask-${i}">${esc(a.say)}</button>`))
      .join('');
    const full = pitch.job.reward * fee;
    $('#choices').innerHTML = `${asks ? `<div class="asks">${asks}</div>` : ''}<div class="deal">
      <button class="go" id="yes">I’ll do it<span>${esc(goal(id))}. Pays ${pay(full)}. Let them down, lose ${pay(full * FORFEIT)}</span></button>
      ${pitch.collude ? `<button class="go q" id="collude">What if we worked together?<span>You’ll know when it happens. Pays ${pay(full * 0.6)}</span></button>` : ''}
      <button class="go q" id="lie">Yes (you’re lying)<span>Take ${pay(ADVANCE)} now. Don’t bother doing it</span></button>
      <button class="go q" id="no">No</button></div>`;
    pitch.asks.forEach((a, i) => {
      if (!asked.has(i))
        click(`#ask-${i}`, () => {
          asked.add(i);
          if (a.pays) {
            fee *= a.pays;
            play('cash');
          }
          speak(a.back, a.pays ? 0.7 : i % 2 ? 0.3 : -0.1);
          options();
        });
    });
    const decide = (answer: Answer): void => {
      const p: Promise_ = { client: id, answer, pitch, fee };
      session.promises.push(p);
      refresh();
      play(answer === 'no' ? 'bad' : answer === 'lie' ? 'cash' : 'clunk');
      if (answer !== 'no' && answer !== 'lie') pin(goal(id));
      speak(answer === 'collude' ? `${pitch.collude!.offer}` : c.replies[answer], answer === 'no' ? -0.8 : 0.8);
      if (answer === 'collude') pin(pitch.collude!.note);
      $('#choices').innerHTML =
        `<div class="deal"><button class="go" id="next">${answer === 'no' ? 'Next' : answer === 'lie' ? 'Show them out' : 'Shake on it'}</button></div>`;
      click('#next', () => {
        if (answer === 'collude' && $('#next').textContent !== 'Next') {
          speak(c.replies.collude, 0.9);
          $('#next').textContent = 'Next';
          return;
        }
        waiting();
      });
    };
    click('#yes', () => decide('yes'));
    if (pitch.collude) click('#collude', () => decide('collude'));
    click('#lie', () => decide('lie'));
    click('#no', () => decide('no'));
  };

  panel(`<div id="say" class="meet"><h2>${esc(c.name)}</h2><p id="words"></p><div id="choices"></div></div>`);
  speak(pitch.hello);
  options();
}

/** What they want, as plainly as possible. */
function goal(id: ClientId): string {
  const { job } = pitchFor(session.campaign, id);
  const name = job.target ? stand(job.target).short : '';
  const cash = session.campaign ? session.day.setup.cash : 1_000_000;
  switch (job.kind) {
    case 'below':
      return `${name} under ${job.goal}p at the bell`;
    case 'above':
      return `${name} at ${job.goal}p or more at the bell`;
    case 'cashIn':
      return `Make ${money(job.goal * cash)} on ${name} in one go`;
    case 'avoid':
      return `Never touch ${name}`;
    case 'inBurst':
      return `Be holding ${name} when it bursts`;
    case 'lose':
      return `Lose ${money(job.goal * cash)} in one go`;
  }
}
